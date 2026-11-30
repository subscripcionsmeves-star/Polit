const { contextBridge, ipcRenderer } = require('electron');

const inv = (ch) => (...a) => ipcRenderer.invoke(ch, ...a);
const EVENTS = new Set(['junk:progress', 'junk:cleanProgress', 'large:progress']);

contextBridge.exposeInMainWorld('polit', {
  junkScan: inv('junk:scan'),
  junkClean: inv('junk:clean'),
  largeScan: inv('large:scan'),
  largeCancel: inv('large:cancel'),
  trash: inv('files:trash'),
  reveal: inv('files:reveal'),
  appsList: inv('apps:list'),
  appIcon: inv('apps:icon'),
  uninstall: inv('apps:uninstall'),
  startupList: inv('startup:list'),
  startupIcon: inv('startup:icon'),
  startupToggle: inv('startup:toggle'),
  stats: inv('sys:stats'),
  info: inv('sys:info'),
  processes: inv('sys:processes'),
  maint: inv('maint:run'),
  on(channel, fn) {
    if (!EVENTS.has(channel)) return () => { };
    const l = (e, d) => fn(d);
    ipcRenderer.on(channel, l);
    return () => ipcRenderer.removeListener(channel, l);
  },
});
