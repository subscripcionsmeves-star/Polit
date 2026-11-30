# Polit

Neteja i optimitza el teu PC amb Windows. App d'escriptori feta amb Electron.

## Què fa

- **Escaneig intel·ligent:** una sola passada que resumeix la brossa, els programes d'inici i les aplicacions.
- **Brossa del sistema:** fitxers temporals, memòria cau de navegadors i aplicacions, miniatures, gràfics, informes d'errors, Windows Update i paperera. Indica les conseqüències d'esborrar cada tipus. No es tanca cap sessió.
- **Fitxers grans:** troba els fitxers que més ocupen i els mou a la paperera.
- **Desinstal·lador:** llista les aplicacions instal·lades i n'obre el desinstal·lador.
- **Elements d'inici:** activa o desactiva els programes que s'obren en arrencar Windows.
- **Monitor:** processador, memòria, discos i processos en temps real, amb consells que s'adapten a l'estat del sistema.
- **Manteniment:** buidar la memòria cau DNS, reiniciar l'Explorador i dreceres a eines de Windows.

## Descarrega

Baixa l'instal·lador o la versió portable des de la pàgina de **Releases**.

Els executables no estan signats digitalment, així que Windows SmartScreen pot mostrar un avís. Clica *Més informació → Executa igualment*.

## Desenvolupament

Cal tenir [Node.js](https://nodejs.org) instal·lat.

```powershell
npm install
npm start
```

Per generar els executables (es guarden a `dist/`):

```powershell
npm run dist
```

> Si la ruta de la carpeta del projecte és molt llarga, NSIS pot fallar en crear l'instal·lador. Mou el projecte a una ruta curta, com `C:\Projectes\polit`.

Altres modes útils durant el desenvolupament:

- `npx electron . --selftest`: comprova el backend i mostra els resultats per consola.
- `npx electron . --shots=<carpeta>`: desa captures de cada pantalla.
