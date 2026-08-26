const { app, BrowserWindow, dialog } = require('electron')
const { spawn } = require('node:child_process')
const fs = require('node:fs/promises')
const path = require('node:path')

const LOCAL_HOST = '127.0.0.1'
const LOCAL_PORT = 18080
const HEALTH_URL = `http://${LOCAL_HOST}:${LOCAL_PORT}/actuator/health`
const STARTUP_TIMEOUT_MS = 45_000

let backendProcess
let mainWindow
let isQuitting = false

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })

  app.whenReady().then(bootstrap).catch(showStartupError)
}

async function bootstrap() {
  const splash = createSplashWindow()
  await startBackend()

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    autoHideMenuBar: true,
    title: 'Taller San Marcos',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  const showMainWindow = () => {
    if (splash && !splash.isDestroyed()) splash.close()
    if (!mainWindow || mainWindow.isDestroyed()) return
    if (!mainWindow.isVisible()) mainWindow.show()
    mainWindow.focus()
  }

  // El evento debe registrarse antes de cargar la página: en equipos rápidos
  // puede dispararse durante loadURL y, si se registra después, la ventana
  // principal permanece oculta detrás de la pantalla de inicio.
  mainWindow.once('ready-to-show', showMainWindow)
  await mainWindow.loadURL(`http://${LOCAL_HOST}:${LOCAL_PORT}`)
  showMainWindow()

  mainWindow.on('closed', () => {
    mainWindow = undefined
  })
}

function createSplashWindow() {
  const splash = new BrowserWindow({
    width: 430,
    height: 230,
    resizable: false,
    maximizable: false,
    minimizable: false,
    frame: false,
    alwaysOnTop: true,
    backgroundColor: '#0f172a',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  })

  const markup = `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>body{margin:0;background:#0f172a;color:#f8fafc;font-family:Segoe UI,Arial,sans-serif;display:grid;place-items:center;height:100vh}.content{text-align:center}.icon{font-size:42px;margin-bottom:16px}h1{font-size:21px;margin:0 0 8px}p{margin:0;color:#cbd5e1;font-size:14px}</style></head><body><main class="content"><div class="icon">🔧</div><h1>Taller San Marcos</h1><p>Iniciando la aplicación...</p></main></body></html>`
  splash.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(markup)}`)
  return splash
}

async function startBackend() {
  const databaseDirectory = path.join(app.getPath('userData'), 'data')
  await fs.mkdir(databaseDirectory, { recursive: true })

  const javaExecutable = resolveJavaExecutable()
  const jarPath = resolveBackendJar()
  await assertFile(javaExecutable, 'No se encontró el runtime de Java incluido en la aplicación.')
  await assertFile(jarPath, 'No se encontró el backend incluido en la aplicación.')

  backendProcess = spawn(javaExecutable, ['--enable-native-access=ALL-UNNAMED', '-jar', jarPath], {
    cwd: path.dirname(jarPath),
    windowsHide: true,
    env: {
      ...process.env,
      SPRING_PROFILES_ACTIVE: 'desktop',
      SERVER_PORT: String(LOCAL_PORT),
      APP_DESKTOP_DATABASE_PATH: path.join(databaseDirectory, 'taller.db'),
      APP_NOTIFICATIONS_ENABLED: 'false',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  backendProcess.stdout.on('data', (data) => console.log(`[backend] ${data}`))
  backendProcess.stderr.on('data', (data) => console.error(`[backend] ${data}`))
  backendProcess.once('error', (error) => {
    if (!isQuitting) showStartupError(error)
  })
  backendProcess.once('exit', (code) => {
    if (!isQuitting && code !== 0) {
      showStartupError(new Error(`El backend local se cerró inesperadamente (código ${code}).`))
    }
  })

  await waitForHealthyBackend()
}

function resolveJavaExecutable() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'runtime', 'bin', 'java.exe')
  }
  return process.env.DESKTOP_JAVA_PATH || 'java'
}

function resolveBackendJar() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'backend', 'taller-api.jar')
  }
  return path.resolve(__dirname, '..', '..', 'taller-api', 'target', 'taller-api-0.0.1-SNAPSHOT.jar')
}

async function assertFile(filePath, message) {
  if (!app.isPackaged && filePath === 'java') return
  try {
    await fs.access(filePath)
  } catch {
    throw new Error(`${message}\n${filePath}`)
  }
}

async function waitForHealthyBackend() {
  const deadline = Date.now() + STARTUP_TIMEOUT_MS
  let lastError

  while (Date.now() < deadline) {
    try {
      const response = await fetch(HEALTH_URL)
      if (response.ok) return
      lastError = new Error(`El backend respondió ${response.status}.`)
    } catch (error) {
      lastError = error
    }
    await delay(500)
  }

  throw new Error(`No se pudo iniciar el sistema local. ${lastError?.message ?? ''}`)
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds))
}

function showStartupError(error) {
  console.error(error)
  isQuitting = true
  dialog.showErrorBox('No se pudo iniciar Taller San Marcos', error.message || String(error))
  app.quit()
}

app.on('before-quit', () => {
  isQuitting = true
  if (backendProcess && !backendProcess.killed) backendProcess.kill()
})
