import {
  app, BrowserWindow, dialog, globalShortcut, ipcMain, Menu, nativeImage, Tray
} from 'electron'
import { join } from 'node:path'
import { registerCapture } from '@/modules/screenshot/main'
import { registerImageIO } from '@/platform/images'
import { readData, writeData } from '@/platform/storage'
import { defaultSettings, parseSettings } from '@/settings/schema'
import { toolIds, toolNames, type ToolId, type Page } from '@/shared/contracts/tools'
import { registerVision } from './vision'

const mac = process.platform === 'darwin'
let prefs = defaultSettings(mac)
let main: BrowserWindow
let tray: Tray
let quitting = false
let startCapture: () => Promise<void>
let activeShortcut: string | undefined

function loadWindow(window: BrowserWindow, overlay = false) {
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', event => event.preventDefault())
  const devUrl = process.env.ELECTRON_RENDERER_URL
  if (!app.isPackaged && devUrl) {
    void window.loadURL(devUrl + (overlay ? '?overlay=1' : ''))
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'), {
      query: overlay ? { overlay: '1' } : {}
    })
  }
}

const webPreferences = {
  preload: join(__dirname, '../preload/index.js'),
  sandbox: true,
  contextIsolation: true,
  nodeIntegration: false
}

function createOverlay(bounds: Electron.Rectangle) {
  const overlay = new BrowserWindow({
    ...bounds, webPreferences, show: false, frame: false, skipTaskbar: true,
    resizable: false, fullscreenable: false, movable: false, hasShadow: false,
    roundedCorners: false, backgroundColor: '#101012', enableLargerThanScreen: true,
    acceptFirstMouse: true
  })
  loadWindow(overlay, true)
  return overlay
}

function showMain(page?: Page) {
  if (!main || main.isDestroyed()) return
  if (main.isMinimized()) main.restore()
  main.show()
  main.focus()
  if (page) main.webContents.send('navigate', page)
}

async function capture() {
  if (!prefs.enabled.screenshot) return
  try {
    await startCapture()
  } catch (error) {
    await dialog.showMessageBox({
      type: 'warning', title: '截图失败',
      message: error instanceof Error ? error.message : '请检查屏幕录制权限后重试。'
    })
  }
}

function updateTray() {
  const menu = Menu.buildFromTemplate([
    { label: '打开 DeskHub', click: () => showMain() },
    { type: 'separator' },
    ...toolIds.filter(id => prefs.enabled[id]).map(id => ({
      label: id === 'screenshot' ? '开始截图' : toolNames[id],
      click: () => id === 'screenshot' ? void capture() : showMain(id)
    })),
    { type: 'separator' },
    { label: '设置', click: () => showMain('settings') },
    { label: '退出 DeskHub', click: () => app.quit() }
  ])
  tray.setContextMenu(menu)
}

function installShortcut(next: typeof prefs) {
  const key = next.enabled.screenshot ? next.shortcut : undefined
  if (activeShortcut === key) return
  if (key && !globalShortcut.register(key, capture)) {
    throw new Error('截图快捷键已被占用，请在设置中更换。')
  }
  if (activeShortcut) globalShortcut.unregister(activeShortcut)
  activeShortcut = key
}

function registerSettings() {
  ipcMain.handle('settings:read', () => prefs)
  ipcMain.handle('shortcut:available', () => Boolean(activeShortcut) || !prefs.enabled.screenshot)
  ipcMain.handle('settings:save', (_, value) => {
    const next = parseSettings(value, mac)
    const shortcutChanged = next.shortcut !== prefs.shortcut ||
      next.enabled.screenshot !== prefs.enabled.screenshot
    if (shortcutChanged) installShortcut(next)
    try {
      writeData('settings', next)
    } catch (error) {
      if (shortcutChanged) installShortcut(prefs)
      throw error
    }
    prefs = next
    updateTray()
    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send('settings:changed', prefs)
    }
    return prefs
  })
  ipcMain.handle('data:read', (_, key: ToolId) => {
    if (!toolIds.includes(key)) throw new Error('未知工具')
    return readData(key)
  })
  ipcMain.handle('data:write', (_, key: ToolId, value) => {
    if (!toolIds.includes(key)) throw new Error('未知工具')
    writeData(key, value)
  })
}

function start() {
  try {
    prefs = parseSettings(readData('settings'), mac)
  } catch (error) {
    console.error(error)
  }
  main = new BrowserWindow({
    title: 'DeskHub', width: 1152, height: 740, minWidth: 960, minHeight: 660,
    show: false, backgroundColor: '#F7F7FA', autoHideMenuBar: true,
    titleBarStyle: mac ? 'hiddenInset' : 'default', webPreferences
  })
  main.on('close', event => {
    if (quitting) return
    if (prefs.closeToTray) {
      event.preventDefault()
      main.hide()
    } else {
      app.quit()
    }
  })
  main.once('ready-to-show', () => showMain())
  if (!mac) Menu.setApplicationMenu(null)
  const root = app.isPackaged ? process.resourcesPath : join(app.getAppPath(), 'resources')
  const icon = nativeImage.createFromPath(join(root, 'tray.png')).resize({ width: mac ? 18 : 24 })
  if (mac) icon.setTemplateImage(true)
  tray = new Tray(icon)
  tray.setToolTip('DeskHub')
  if (!mac) tray.on('click', () => showMain())
  updateTray()
  registerImageIO()
  registerSettings()
  registerVision(id => prefs.enabled[id])
  startCapture = registerCapture({
    createOverlay,
    getMainWindow: () => main,
    canExtract: () => prefs.enabled.ocr,
    onExtractText: png => {
      showMain()
      main.webContents.send('extract', png)
    }
  })
  try {
    installShortcut(prefs)
  } catch (error) {
    console.warn(error)
  }
  loadWindow(main)
}

if (app.requestSingleInstanceLock()) {
  app.on('second-instance', () => showMain())
  app.on('activate', () => showMain())
  app.on('before-quit', () => { quitting = true })
  app.on('will-quit', () => globalShortcut.unregisterAll())
  void app.whenReady().then(start)
} else {
  app.quit()
}
