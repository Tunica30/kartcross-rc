// Ventana del juego y puente con volante.exe
const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const { spawn } = require('child_process'), path = require('path'), fs = require('fs');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('force_high_performance_gpu');
// lugar de sobra para guardar los materiales ya preparados: si no entran, hay que prepararlos en cada arranque
app.commandLine.appendSwitch('gpu-program-cache-size-kb', '262144'); app.commandLine.appendSwitch('gpu-disk-cache-size-kb', '262144');
app.commandLine.appendSwitch('disable-features', 'WebRtcHideLocalIpsWithMdns'); // entre amigos, la conexión directa necesita la dirección de la PC
let win, ayudante, cerrando = false, intentos = 0;

function iniciarVolante() {
  const exe = path.join(process.resourcesPath, 'volante.exe'); if (process.platform !== 'win32' || !fs.existsSync(exe)) return;
  const p = ayudante = spawn(exe, [], { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true }); let resto = '';
  p.on('error', () => {}); p.stdin.on('error', () => {});
  p.stdout.setEncoding('utf8'); p.stdout.on('data', t => { const l = (resto + t).split('\n'); resto = l.pop(); if (l.length && win && !win.isDestroyed()) win.webContents.send('volante', l); });
  p.on('exit', () => { if (ayudante === p) ayudante = null; if (!cerrando && intentos++ < 3) setTimeout(iniciarVolante, 1000); });
}
const act = require('./actualizar.js');
if (!app.requestSingleInstanceLock()) app.quit();
else if (act.aplicar()) { app.releaseSingleInstanceLock(); app.relaunch(); app.exit(0); }
else {
  app.on('second-instance', () => { if (win) { win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    win = new BrowserWindow({ width: 1280, height: 760, fullscreen: !process.argv.includes('--ventana'), backgroundColor: '#d3202b', title: 'KartCross RC', webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, backgroundThrottling: false, sandbox: true, spellcheck: false } });
    win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', e => e.preventDefault());
    win.loadFile('index.html'); iniciarVolante();
  });
  ipcMain.on('volante', (_, l) => { if (typeof l === 'string' && /^[VFR][^\n]{0,200}$/.test(l) && ayudante?.stdin.writable) ayudante.stdin.write(l + '\n'); });
  ipcMain.handle('act-buscar', () => act.buscar().catch(() => ({ error: true }))); ipcMain.handle('act-bajar', e => act.bajar((a, t) => { if (!e.sender.isDestroyed()) e.sender.send('act-avance', a, t); }));
  ipcMain.on('act-reiniciar', () => { app.relaunch(); app.quit(); });
  const sala = () => require('./red/servidor.js'); // sala para jugar con amigos
  ipcMain.handle('sala-abrir', (e, p) => sala().abrir(Number.isInteger(p) && p > 1023 && p < 65536 ? p : 24680, (...a) => { if (!e.sender.isDestroyed()) e.sender.send('sala', ...a); }).catch(() => ({ error: 'error' })));
  ipcMain.on('sala-codigo', (_, c) => { if (typeof c === 'string') sala().codigo(c); }); ipcMain.handle('sala-buscar', (_, c) => typeof c === 'string' ? sala().buscar(c).catch(() => null) : null);
  ipcMain.on('sala-enviar', (_, id, d) => { if (typeof d === 'string' || d instanceof Uint8Array) sala().enviar(id, d); }); ipcMain.on('sala-echar', (_, id) => sala().echar(id)); ipcMain.on('sala-cerrar', () => sala().cerrar());
  ipcMain.on('gesto', e => { if (!e.sender.isDestroyed()) e.sender.executeJavaScript('typeof Raton !== "undefined" && Raton.toma()', true).catch(() => {}); });
  ipcMain.on('salir', () => app.quit());
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', () => { cerrando = true; try { ayudante?.stdin.end('Q\n'); } catch {} });
}
