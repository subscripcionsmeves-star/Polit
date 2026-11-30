// Polit — neteja i optimització per a Windows (procés principal d'Electron)
const { app, BrowserWindow, ipcMain, shell, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const os = require('os');
const { spawn, execFile } = require('child_process');

const env = process.env;
const HOME = os.homedir();
const LOCAL = env.LOCALAPPDATA || path.join(HOME, 'AppData', 'Local');
const ROAMING = env.APPDATA || path.join(HOME, 'AppData', 'Roaming');
const WINDIR = env.WINDIR || 'C:\\Windows';
const PROGDATA = env.ProgramData || 'C:\\ProgramData';

// Registre dels gestors IPC (també per a l'autocomprovació)
const HANDLERS = {};
const _handle = ipcMain.handle.bind(ipcMain);
ipcMain.handle = (ch, fn) => { HANDLERS[ch] = fn; return _handle(ch, fn); };

/* ------------------------------------------------------------------ */
/* Utilitats                                                           */
/* ------------------------------------------------------------------ */

function runPS(script) {
  const full = '[Console]::OutputEncoding=[Text.Encoding]::UTF8;$ProgressPreference="SilentlyContinue";' + script;
  const enc = Buffer.from(full, 'utf16le').toString('base64');
  return new Promise((resolve, reject) => {
    execFile('powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', enc],
      { maxBuffer: 64 * 1024 * 1024, windowsHide: true },
      (err, stdout) => (err && !stdout ? reject(err) : resolve(String(stdout).trim())));
  });
}

function execP(cmd, args) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { windowsHide: true }, (err, stdout, stderr) =>
      err ? reject(new Error((stderr || stdout || err.message).toString().trim())) : resolve(String(stdout)));
  });
}

function parseJSONArray(txt) {
  if (!txt) return [];
  try { const v = JSON.parse(txt); return Array.isArray(v) ? v : [v]; } catch { return []; }
}

// Recorre un directori sense seguir enllaços ni unions (junctions)
async function walk(dir, onFile, opts = {}, state = { denied: false }) {
  let entries;
  try { entries = await fsp.readdir(dir, { withFileTypes: true }); }
  catch (e) { if (e.code === 'EPERM' || e.code === 'EACCES') state.denied = true; return state; }
  const files = [], dirs = [];
  for (const ent of entries) {
    if (ent.isSymbolicLink()) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) { if (!(opts.skipDir && opts.skipDir(ent.name, full))) dirs.push(full); }
    else if (ent.isFile()) files.push(full);
  }
  // stat en paral·lel per lots: molt més ràpid en carpetes amb milers de fitxers
  for (let i = 0; i < files.length; i += 64) {
    if (opts.cancelled && opts.cancelled()) return state;
    const batch = files.slice(i, i + 64);
    const stats = await Promise.all(batch.map(f => fsp.stat(f).catch(() => null)));
    for (let j = 0; j < batch.length; j++) if (stats[j]) await onFile(batch[j], stats[j]);
  }
  for (const d of dirs) {
    if (opts.cancelled && opts.cancelled()) return state;
    await walk(d, onFile, opts, state);
  }
  return state;
}

// Expandeix patrons simples amb * (p. ex. "User Data\*\Cache")
async function expand(pattern) {
  const parts = pattern.split(/[\\/]+/).filter(Boolean);
  let bases = [parts[0] + '\\'];
  for (let i = 1; i < parts.length; i++) {
    const p = parts[i];
    const next = [];
    for (const b of bases) {
      if (p.includes('*')) {
        const re = new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$', 'i');
        try { for (const n of await fsp.readdir(b)) if (re.test(n)) next.push(path.join(b, n)); } catch { }
      } else next.push(path.join(b, p));
    }
    bases = next;
  }
  return bases.filter(p => fs.existsSync(p));
}

/* ------------------------------------------------------------------ */
/* Brossa del sistema                                                  */
/* ------------------------------------------------------------------ */

const chromium = (base) => ['Cache', 'Code Cache', 'GPUCache', 'Service Worker\\CacheStorage']
  .map(c => `${base}\\User Data\\*\\${c}`);

const JUNK = [
  { id: 'usertemp', name: 'Fitxers temporals', desc: 'Fitxers que les aplicacions deixen a la carpeta temporal de l\'usuari', icon: 'clock', on: true,
    targets: [os.tmpdir()] },
  { id: 'wintemp', name: 'Temporals de Windows', desc: 'Carpeta temporal del sistema', icon: 'windows', on: true, admin: true,
    targets: [WINDIR + '\\Temp'] },
  { id: 'browser', name: 'Memòria cau dels navegadors', desc: 'Chrome, Edge, Brave, Vivaldi, Firefox i Zen. Tanca\'ls per a una neteja completa', icon: 'globe', on: true,
    targets: [
      ...chromium(LOCAL + '\\Google\\Chrome'),
      ...chromium(LOCAL + '\\Microsoft\\Edge'),
      ...chromium(LOCAL + '\\BraveSoftware\\Brave-Browser'),
      ...chromium(LOCAL + '\\Vivaldi'),
      LOCAL + '\\Mozilla\\Firefox\\Profiles\\*\\cache2',
      LOCAL + '\\zen\\Profiles\\*\\cache2',
    ] },
  { id: 'appcache', name: 'Memòria cau d\'aplicacions', desc: 'Discord, Teams, Slack, VS Code…', icon: 'layers', on: true,
    targets: [
      ROAMING + '\\discord\\Cache', ROAMING + '\\discord\\Code Cache', ROAMING + '\\discord\\GPUCache',
      ROAMING + '\\Microsoft\\Teams\\Cache', ROAMING + '\\Microsoft\\Teams\\Service Worker\\CacheStorage',
      LOCAL + '\\Packages\\MSTeams_*\\LocalCache\\Microsoft\\MSTeams\\EBWebView\\Default\\Cache',
      ROAMING + '\\Slack\\Cache', ROAMING + '\\Slack\\Code Cache',
      ROAMING + '\\Code\\Cache', ROAMING + '\\Code\\CachedData', ROAMING + '\\Code\\Code Cache',
    ] },
  { id: 'thumbs', name: 'Miniatures i icones', desc: 'Memòria cau de miniatures de l\'Explorador (es regenera sola)', icon: 'image', on: true,
    targets: [LOCAL + '\\Microsoft\\Windows\\Explorer\\thumbcache_*.db', LOCAL + '\\Microsoft\\Windows\\Explorer\\iconcache_*.db'] },
  { id: 'shaders', name: 'Memòria cau de gràfics', desc: 'Shaders de DirectX, NVIDIA i AMD', icon: 'cpu', on: true,
    targets: [LOCAL + '\\D3DSCache', LOCAL + '\\NVIDIA\\DXCache', LOCAL + '\\NVIDIA\\GLCache', LOCAL + '\\AMD\\DxCache', LOCAL + '\\AMD\\GLCache'] },
  { id: 'crash', name: 'Informes d\'errors', desc: 'Bolcats de memòria i informes d\'errors de Windows', icon: 'alert', on: true,
    targets: [LOCAL + '\\CrashDumps', LOCAL + '\\Microsoft\\Windows\\WER', PROGDATA + '\\Microsoft\\Windows\\WER\\ReportArchive', PROGDATA + '\\Microsoft\\Windows\\WER\\ReportQueue'] },
  { id: 'wupdate', name: 'Memòria cau de Windows Update', desc: 'Actualitzacions ja instal·lades que es van descarregar', icon: 'download', on: false, admin: true,
    targets: [WINDIR + '\\SoftwareDistribution\\Download'] },
  { id: 'recycle', name: 'Paperera de reciclatge', desc: 'Els fitxers s\'eliminaran definitivament', icon: 'trash', on: false, special: 'recycle' },
];

// Què passa si s'esborra cada tipus. level: none = cap efecte visible, low = efecte lleu i temporal, warn = cal pensar-s'ho
const IMPACT = {
  usertemp: { level: 'low', keeps: 'Sessions i documents intactes',
    text: 'No afecta les teves sessions ni els teus documents. Si un instal·lador o un programa està treballant ara mateix, els fitxers que fa servir es deixen on són. Si tenies un document obert sense desar en algun programa, desa\'l abans per si de cas.' },
  wintemp: { level: 'low', keeps: 'Sessions i documents intactes',
    text: 'Fitxers interns de Windows i d\'instal·ladors. Els que estan en ús no s\'esborren. Millor no fer-ho mentre s\'instal·la una actualització.' },
  browser: { level: 'low', keeps: 'Les sessions es mantenen',
    text: 'No es tanca cap sessió: no es toquen les galetes, les contrasenyes, l\'historial, els preferits ni les extensions. Les webs trigaran una mica més a carregar la primera vegada. Algunes webs que funcionen sense connexió hauran de tornar a baixar les seves dades.' },
  appcache: { level: 'low', keeps: 'Les sessions es mantenen',
    text: 'Continuaràs amb la sessió iniciada a Discord, Teams, Slack i VS Code, i no es perden missatges ni configuració. Imatges i avatars es tornaran a baixar, i la primera obertura serà una mica més lenta. Tanca aquestes aplicacions per netejar-ho del tot.' },
  thumbs: { level: 'none', keeps: 'Sense efectes importants',
    text: 'Les miniatures de fotos i vídeos es tornaran a crear quan obris les carpetes, que al principi poden anar una mica lentes. Algunes icones es poden veure en blanc fins que reiniciïs.' },
  shaders: { level: 'low', keeps: 'Partides i configuració intactes',
    text: 'Els jocs tornaran a preparar els gràfics. La primera partida pot carregar més lenta o anar a estrebades uns minuts. No afecta les partides desades.' },
  crash: { level: 'none', keeps: 'Sense efectes importants',
    text: 'Només s\'esborren informes d\'errors antics que serveixen per diagnosticar problemes. Si ara mateix estàs resolent una avaria amb el servei tècnic, potser els voldràs conservar.' },
  wupdate: { level: 'warn', keeps: 'No ho facis amb una actualització a mitges',
    text: 'Són actualitzacions ja descarregades. Si ja estan instal·lades, no passa res. Si n\'hi ha una pendent de reiniciar o a mitges, Windows l\'haurà de tornar a baixar.' },
  recycle: { level: 'warn', keeps: 'No es pot desfer',
    text: 'Els fitxers de la paperera s\'esborren per sempre i no es podran recuperar. Revisa-la abans si no recordes què hi ha.' },
};

async function recycleInfo() {
  try {
    const out = await runPS('$s=0;$c=0;(New-Object -ComObject Shell.Application).NameSpace(10).Items()|%{$s+=$_.Size;$c++};@{size=$s;count=$c}|ConvertTo-Json -Compress');
    const v = JSON.parse(out); return { size: Number(v.size) || 0, count: Number(v.count) || 0 };
  } catch { return { size: 0, count: 0 }; }
}

async function scanCategory(cat) {
  if (cat.special === 'recycle') return { ...await recycleInfo(), denied: false };
  let size = 0, count = 0; const state = { denied: false };
  for (const pat of cat.targets) {
    for (const t of await expand(pat)) {
      let st; try { st = await fsp.lstat(t); } catch { continue; }
      if (st.isFile()) { size += st.size; count++; }
      else if (st.isDirectory()) await walk(t, (f, s) => { size += s.size; count++; }, {}, state);
    }
  }
  return { size, count, denied: state.denied };
}

async function purge(dir, isRoot) {
  let freed = 0, entries;
  try { entries = await fsp.readdir(dir, { withFileTypes: true }); } catch { return 0; }
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isSymbolicLink()) continue;
    if (ent.isDirectory()) freed += await purge(full, false);
    else {
      try { const st = await fsp.stat(full); await fsp.unlink(full); freed += st.size; } catch { /* en ús */ }
    }
  }
  if (!isRoot) { try { await fsp.rmdir(dir); } catch { } }
  return freed;
}

async function cleanCategory(cat) {
  if (cat.special === 'recycle') {
    const before = await recycleInfo();
    await runPS('Clear-RecycleBin -Force -ErrorAction SilentlyContinue').catch(() => { });
    const after = await recycleInfo();
    return Math.max(0, before.size - after.size);
  }
  let freed = 0;
  for (const pat of cat.targets) {
    for (const t of await expand(pat)) {
      let st; try { st = await fsp.lstat(t); } catch { continue; }
      if (st.isFile()) { try { await fsp.unlink(t); freed += st.size; } catch { } }
      else if (st.isDirectory()) freed += await purge(t, true);
    }
  }
  return freed;
}

ipcMain.handle('junk:scan', async (e) => {
  const out = [];
  for (let i = 0; i < JUNK.length; i++) {
    const c = JUNK[i];
    e.sender.send('junk:progress', { id: c.id, name: c.name, index: i, total: JUNK.length });
    const r = await scanCategory(c);
    out.push({ id: c.id, name: c.name, desc: c.desc, icon: c.icon, on: c.on, admin: !!c.admin, impact: IMPACT[c.id], ...r });
  }
  e.sender.send('junk:progress', { index: JUNK.length, total: JUNK.length });
  return out;
});

ipcMain.handle('junk:clean', async (e, ids) => {
  let freed = 0;
  const cats = JUNK.filter(c => Array.isArray(ids) && ids.includes(c.id));
  for (let i = 0; i < cats.length; i++) {
    e.sender.send('junk:cleanProgress', { name: cats[i].name, index: i, total: cats.length });
    freed += await cleanCategory(cats[i]);
  }
  return { freed };
});

/* ------------------------------------------------------------------ */
/* Fitxers grans                                                       */
/* ------------------------------------------------------------------ */

let largeCancel = false;
const SKIP_DIRS = new Set(['appdata', 'node_modules', '$recycle.bin', 'system volume information']);

ipcMain.handle('large:scan', async (e, minMB) => {
  largeCancel = false;
  const min = Math.max(1, Number(minMB) || 100) * 1024 * 1024;
  const files = []; let scanned = 0;
  await walk(HOME, async (full, st) => {
    scanned++;
    if (scanned % 300 === 0) e.sender.send('large:progress', { scanned, found: files.length, current: path.dirname(full) });
    if (st.size >= min) files.push({ path: full, name: path.basename(full), dir: path.dirname(full), size: st.size, mtime: st.mtimeMs, atime: st.atimeMs });
  }, { skipDir: (n) => SKIP_DIRS.has(n.toLowerCase()) || n.startsWith('.'), cancelled: () => largeCancel });
  files.sort((a, b) => b.size - a.size);
  return { scanned, files: files.slice(0, 400), cancelled: largeCancel };
});
ipcMain.handle('large:cancel', () => { largeCancel = true; });

ipcMain.handle('files:trash', async (e, paths) => {
  const ok = [], failed = [];
  for (const p of paths || []) {
    try { await shell.trashItem(p); ok.push(p); } catch { failed.push(p); }
  }
  return { ok, failed };
});
ipcMain.handle('files:reveal', (e, p) => { shell.showItemInFolder(p); });

/* ------------------------------------------------------------------ */
/* Aplicacions instal·lades                                            */
/* ------------------------------------------------------------------ */

let appsCache = [];

function cleanIconPath(p) {
  if (!p) return null;
  let s = String(p).trim();
  s = s.replace(/,\s*-?\d+$/, '').replace(/^"+|"+$/g, '').trim();
  s = s.replace(/%([^%]+)%/g, (m, v) => env[v] || m);
  return s && fs.existsSync(s) ? s : null;
}

function exeFromCommand(cmd) {
  if (!cmd) return null;
  const s = String(cmd).trim();
  let p = null;
  if (s.startsWith('"')) p = s.slice(1, s.indexOf('"', 1));
  else { const m = s.match(/^(.+?\.(exe|bat|cmd|lnk))\b/i); p = m ? m[1] : s.split(' ')[0]; }
  p = (p || '').replace(/%([^%]+)%/g, (mm, v) => env[v] || mm);
  return p && fs.existsSync(p) ? p : null;
}

ipcMain.handle('apps:list', async () => {
  const ps = `$p='HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*';
$r=Get-ItemProperty $p -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -and $_.UninstallString -and -not $_.SystemComponent -and -not $_.ParentKeyName -and -not $_.ReleaseType } | Select-Object DisplayName,Publisher,DisplayVersion,EstimatedSize,InstallDate,UninstallString,DisplayIcon,InstallLocation,PSChildName;
ConvertTo-Json -InputObject @($r) -Compress -Depth 2`;
  const raw = parseJSONArray(await runPS(ps).catch(() => ''));
  const seen = new Map();
  for (const a of raw) {
    const key = (a.DisplayName + '|' + (a.DisplayVersion || '')).toLowerCase();
    if (seen.has(key)) continue;
    let date = null;
    if (/^\d{8}$/.test(a.InstallDate || '')) date = `${a.InstallDate.slice(0, 4)}-${a.InstallDate.slice(4, 6)}-${a.InstallDate.slice(6, 8)}`;
    seen.set(key, {
      id: String(seen.size),
      name: String(a.DisplayName).trim(),
      publisher: a.Publisher || '',
      version: a.DisplayVersion || '',
      size: (Number(a.EstimatedSize) || 0) * 1024,
      date,
      uninstall: a.UninstallString,
      icon: cleanIconPath(a.DisplayIcon) || exeFromCommand(a.UninstallString),
    });
  }
  appsCache = [...seen.values()].sort((x, y) => x.name.localeCompare(y.name, 'ca'));
  return appsCache.map(({ uninstall, icon, ...rest }) => ({ ...rest, hasIcon: !!icon }));
});

const iconCache = new Map();
async function iconFor(p) {
  if (!p) return null;
  if (iconCache.has(p)) return iconCache.get(p);
  let url = null;
  try {
    if (/\.ico$/i.test(p)) { const img = nativeImage.createFromPath(p); if (!img.isEmpty()) url = img.resize({ width: 64 }).toDataURL(); }
    if (!url) { const img = await app.getFileIcon(p, { size: 'large' }); if (!img.isEmpty()) url = img.toDataURL(); }
  } catch { }
  iconCache.set(p, url);
  return url;
}

ipcMain.handle('apps:icon', async (e, id) => {
  const a = appsCache.find(x => x.id === id);
  return a ? iconFor(a.icon) : null;
});

ipcMain.handle('apps:uninstall', async (e, id) => {
  const a = appsCache.find(x => x.id === id);
  if (!a) throw new Error('Aplicació no trobada');
  spawn(a.uninstall, { shell: true, detached: true, stdio: 'ignore' }).unref();
  return true;
});

/* ------------------------------------------------------------------ */
/* Elements d'inici                                                    */
/* ------------------------------------------------------------------ */

const APPROVED = 'Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved';
const APPROVED_SUB = { Run: 'Run', Run32: 'Run32', Folder: 'StartupFolder' };
let startupCache = [];

ipcMain.handle('startup:list', async () => {
  const ps = `$base='${APPROVED}';
function St($h,$sub,$n){ try{ $v=(Get-ItemProperty -Path ($h+'\\'+$base+'\\'+$sub) -Name $n -ErrorAction Stop).$n; if($v -and ($v[0] % 2) -eq 1){return $false} }catch{}; return $true }
$o=@();
$keys=@(@('HKCU:','Software\\Microsoft\\Windows\\CurrentVersion\\Run','Run'),@('HKLM:','Software\\Microsoft\\Windows\\CurrentVersion\\Run','Run'),@('HKLM:','Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Run','Run32'));
foreach($k in $keys){ $path=$k[0]+'\\'+$k[1]; if(Test-Path $path){ $p=Get-ItemProperty $path; foreach($pr in $p.PSObject.Properties){ if($pr.Name -like 'PS*'){continue}; $o+=[pscustomobject]@{name=$pr.Name;command=[string]$pr.Value;hive=$k[0].TrimEnd(':');kind=$k[2];enabled=(St $k[0] $k[2] $pr.Name)} } } }
foreach($f in @(@('HKCU:',[Environment]::GetFolderPath('Startup')),@('HKLM:',[Environment]::GetFolderPath('CommonStartup')))){ if($f[1] -and (Test-Path $f[1])){ Get-ChildItem $f[1] -File | ?{ $_.Name -ne 'desktop.ini' } | %{ $o+=[pscustomobject]@{name=$_.Name;command=$_.FullName;hive=$f[0].TrimEnd(':');kind='Folder';enabled=(St $f[0] 'StartupFolder' $_.Name)} } } }
ConvertTo-Json -InputObject @($o) -Compress`;
  const raw = parseJSONArray(await runPS(ps).catch(() => ''));
  startupCache = raw.map((s, i) => ({
    id: String(i), name: s.name, command: s.command, hive: s.hive, kind: s.kind, enabled: !!s.enabled,
    exe: s.kind === 'Folder' ? (fs.existsSync(s.command) ? s.command : null) : exeFromCommand(s.command),
  }));
  return startupCache.map(({ exe, ...r }) => ({ ...r, display: r.kind === 'Folder' ? r.name.replace(/\.lnk$/i, '') : r.name }));
});

ipcMain.handle('startup:icon', async (e, id) => {
  const s = startupCache.find(x => x.id === id);
  return s ? iconFor(s.exe) : null;
});

ipcMain.handle('startup:toggle', async (e, id, enabled) => {
  const s = startupCache.find(x => x.id === id);
  if (!s) return { ok: false, error: 'Element no trobat' };
  const key = `${s.hive}\\${APPROVED}\\${APPROVED_SUB[s.kind]}`;
  const value = (enabled ? '02' : '03') + '0000000000000000000000';
  try {
    await execP('reg', ['add', key, '/v', s.name, '/t', 'REG_BINARY', '/d', value, '/f']);
    s.enabled = !!enabled;
    return { ok: true };
  } catch (err) {
    return { ok: false, error: s.hive === 'HKLM' ? 'Cal obrir Polit com a administrador per canviar aquest element.' : err.message };
  }
});

/* ------------------------------------------------------------------ */
/* Monitor del sistema                                                 */
/* ------------------------------------------------------------------ */

let prevCpu = null;
function cpuPercent() {
  let idle = 0, total = 0;
  for (const c of os.cpus()) { for (const t in c.times) total += c.times[t]; idle += c.times.idle; }
  let pct = 0;
  if (prevCpu) { const dt = total - prevCpu.total, di = idle - prevCpu.idle; pct = dt > 0 ? (1 - di / dt) * 100 : 0; }
  prevCpu = { idle, total };
  return Math.max(0, Math.min(100, pct));
}

function drives() {
  const out = [];
  for (const L of 'CDEFGHIJKLMNOPQRSTUVWXYZ') {
    const root = L + ':\\';
    try {
      const s = fs.statfsSync(root);
      const total = s.blocks * s.bsize, free = s.bavail * s.bsize;
      if (total > 0) out.push({ letter: L, total, free });
    } catch { }
  }
  return out;
}

ipcMain.handle('sys:stats', () => ({
  cpu: cpuPercent(),
  memTotal: os.totalmem(), memFree: os.freemem(),
  drives: drives(),
  uptime: os.uptime(),
}));

ipcMain.handle('sys:info', () => {
  const c = os.cpus();
  return { cpu: (c[0] && c[0].model || '').trim(), cores: c.length, host: os.hostname(), release: os.release(), arch: os.arch(), memTotal: os.totalmem() };
});

// Processos agrupats per nom, amb memòria i % de CPU (calculat entre dues lectures)
let prevProc = null;
ipcMain.handle('sys:processes', async () => {
  try {
    const out = await runPS('Get-Process | Select-Object Name,Id,CPU,WorkingSet64,MainWindowTitle | ConvertTo-Json -Compress');
    const now = Date.now(), cores = os.cpus().length;
    const list = parseJSONArray(out);
    const cpuNow = new Map();
    const agg = new Map();
    for (const p of list) {
      if (!p || !p.Name || p.Name === 'Idle') continue;
      const cpu = Number(p.CPU) || 0;
      cpuNow.set(p.Id, cpu);
      let pct = 0;
      if (prevProc && prevProc.cpu.has(p.Id)) {
        const dt = (now - prevProc.t) / 1000;
        if (dt > 0) pct = Math.max(0, (cpu - prevProc.cpu.get(p.Id)) / dt / cores * 100);
      }
      const cur = agg.get(p.Name) || { name: p.Name, mem: 0, cpu: 0, count: 0, windowed: false };
      cur.mem += Number(p.WorkingSet64) || 0; cur.cpu += pct; cur.count++;
      if (p.MainWindowTitle) cur.windowed = true;
      agg.set(p.Name, cur);
    }
    const ready = !!prevProc;
    prevProc = { t: now, cpu: cpuNow };
    const all = [...agg.values()];
    return {
      byMem: [...all].sort((a, b) => b.mem - a.mem).slice(0, 8),
      byCpu: ready ? [...all].sort((a, b) => b.cpu - a.cpu).slice(0, 5) : [],
      total: list.length,
    };
  } catch { return { byMem: [], byCpu: [], total: 0 }; }
});

/* ------------------------------------------------------------------ */
/* Manteniment                                                         */
/* ------------------------------------------------------------------ */

ipcMain.handle('maint:run', async (e, id) => {
  switch (id) {
    case 'dns': await execP('ipconfig', ['/flushdns']); return 'S\'ha buidat la memòria cau DNS.';
    case 'cleanmgr': spawn('cleanmgr.exe', [], { detached: true, stdio: 'ignore' }).unref(); return 'S\'ha obert el Liberador d\'espai de Windows.';
    case 'storage': await shell.openExternal('ms-settings:storagesense'); return 'S\'ha obert l\'Assistent d\'emmagatzematge.';
    case 'explorer':
      await execP('taskkill', ['/f', '/im', 'explorer.exe']).catch(() => { });
      spawn(path.join(WINDIR, 'explorer.exe'), [], { detached: true, stdio: 'ignore' }).unref();
      return 'S\'ha reiniciat l\'Explorador de Windows.';
    case 'recyclebin': await shell.openExternal('shell:RecycleBinFolder').catch(() => spawn('explorer.exe', ['shell:RecycleBinFolder'], { detached: true }).unref()); return 'S\'ha obert la paperera.';
    case 'apps': await shell.openExternal('ms-settings:appsfeatures'); return 'S\'ha obert la configuració d\'aplicacions.';
    case 'taskmgr': spawn('taskmgr.exe', [], { detached: true, stdio: 'ignore' }).unref(); return 'S\'ha obert el Gestor de tasques.';
    case 'restart-menu': await shell.openExternal('ms-settings:windowsupdate'); return 'S\'ha obert Windows Update.';
    default: throw new Error('Tasca desconeguda');
  }
});

/* ------------------------------------------------------------------ */
/* Finestra                                                            */
/* ------------------------------------------------------------------ */

function createWindow() {
  const win = new BrowserWindow({
    width: 1200, height: 780, minWidth: 1000, minHeight: 660,
    backgroundColor: '#160a2a',
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#00000000', symbolColor: '#ffffff', height: 40 },
    title: 'Polit',
    show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  win.setMenu(null);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  return win;
}

// Mode de captures (per a desenvolupament): electron . --shots=<carpeta>
async function shots(dir) {
  const win = createWindow();
  const wc = win.webContents;
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  wc.on('console-message', (e, level, msg) => { if (level >= 2) console.log('RENDERER', msg); });
  await new Promise(r => wc.once('did-finish-load', r));
  fs.mkdirSync(dir, { recursive: true });
  wc.setBackgroundThrottling(false);
  const snap = async (name) => { win.setAlwaysOnTop(true); win.focus(); wc.invalidate(); await wait(400); const img = await wc.capturePage(); win.setAlwaysOnTop(false); fs.writeFileSync(path.join(dir, name + '.png'), img.toPNG()); };
  const steps = [
    ['01-smart', 'go("smart")', 1200],
    ['02-smart-results', 'smart.scan($("#view .view"))', 14000],
    ['03-junk-results', 'go("junk")', 1200],
    ['04-large', 'go("large"); large.min=500; large.scan($("#view .view"))', 1500],
    ['05-apps', 'go("apps")', 6000],
    ['06-startup', 'go("startup")', 2000],
    ['07-monitor', 'go("monitor")', 13000],
    ['07b-monitor-tips', 'document.querySelector("#tips").scrollIntoView({block:"start"})', 800],
    ['08-maint', 'go("maint")', 1200],
    ['09-junk-impact', 'go("junk"); setTimeout(()=>{document.querySelector("[data-more=browser]").click();document.querySelector("[data-more=appcache]").click();},200)', 1200],
    ['10-modal', 'cache.junk.find(c=>c.id==="recycle").on=true; go("junk"); setTimeout(()=>document.querySelector("#cta").click(),300)', 1500],
    ['11-smart-modal', 'go("smart"); setTimeout(()=>document.querySelector("#cta").click(),300)', 1500],
  ];
  const t0 = Date.now();
  for (const [name, js, ms] of steps) {
    await wc.executeJavaScript(js + ';0').catch(e => console.log('ERR', name, e.message));
    await wait(ms); await snap(name);
    console.log(name, ((Date.now() - t0) / 1000).toFixed(1) + 's', await wc.executeJavaScript('current + " / smart=" + smart.state + " / junk=" + junkView.state'));
  }
  console.log('SHOTS DONE');
  app.quit();
}

// Mode d'autocomprovació: node_modules\.bin\electron . --selftest
async function selftest() {
  const fakeE = { sender: { send() { } } };
  const call = (ch, ...a) => HANDLERS[ch](fakeE, ...a);
  const r = {};
  try {
    const t0 = Date.now();
    r.junk = (await call('junk:scan')).map(c => `${c.id}:${(c.size / 1048576).toFixed(1)}MB/${c.count}${c.denied ? ' (denied)' : ''}`);
    r.junkMs = Date.now() - t0;
    const apps = await call('apps:list'); r.apps = apps.length; r.appSample = apps.slice(0, 3).map(a => a.name);
    r.icon = !!(await call('apps:icon', apps.find(a => a.hasIcon)?.id));
    const st = await call('startup:list'); r.startup = st.map(s => `${s.display} [${s.hive}/${s.kind}] ${s.enabled ? 'on' : 'off'}`);
    r.stats = await call('sys:stats'); await call('sys:processes'); await new Promise(z => setTimeout(z, 2000));
    const pr = await call('sys:processes'); r.procs = { mem: pr.byMem.slice(0, 3), cpu: pr.byCpu.slice(0, 3), total: pr.total };
  } catch (err) { r.error = String(err && err.stack || err); }
  console.log('SELFTEST ' + JSON.stringify(r, null, 1));
  app.quit();
}

app.whenReady().then(() => {
  if (process.argv.includes('--selftest')) return selftest();
  const sh = process.argv.find(a => a.startsWith('--shots='));
  if (sh) return shots(sh.slice(8));
  createWindow();
});
app.on('window-all-closed', () => app.quit());
