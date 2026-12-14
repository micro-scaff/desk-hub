import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { capture } from '@/modules/screenshot/preload'
import type { Settings } from '@/settings/schema'
import type { ToolId, Page } from '@/shared/contracts/tools'

function listen<T>(channel: string, callback: (value: T) => void) {
  const handler = (_event: IpcRendererEvent, value: T) => callback(value)
  ipcRenderer.on(channel, handler)
  return () => { ipcRenderer.removeListener(channel, handler) }
}

const deskHub = {
  capture,
  mac: process.platform === 'darwin',
  settings: (): Promise<Settings> => ipcRenderer.invoke('settings:read'),
  saveSettings: (prefs: Settings): Promise<Settings> => ipcRenderer.invoke('settings:save', prefs),
  onSettings: (callback: (prefs: Settings) => void) => listen('settings:changed', callback),
  shortcutAvailable: (): Promise<boolean> => ipcRenderer.invoke('shortcut:available'),
  onNavigate: (callback: (page: Page) => void) => listen('navigate', callback),
  onExtract: (callback: (png: Uint8Array) => void) => listen('extract', callback),
  readData: (key: ToolId): Promise<unknown> => ipcRenderer.invoke('data:read', key),
  writeData: (key: ToolId, value: unknown): Promise<void> => ipcRenderer.invoke('data:write', key, value),
  saveImage: (bytes: Uint8Array, format: 'png' | 'jpg'): Promise<boolean> =>
    ipcRenderer.invoke('image:save', bytes, format),
  copyImage: (bytes: Uint8Array): Promise<void> => ipcRenderer.invoke('image:copy', bytes),
  pasteImage: (): Promise<Uint8Array | null> => ipcRenderer.invoke('image:paste'),
  copyText: (text: string): Promise<void> => ipcRenderer.invoke('text:copy', text),
  recognize: (bytes: Uint8Array): Promise<string> => ipcRenderer.invoke('ocr:recognize', bytes),
  cutout: (bytes: Uint8Array): Promise<Uint8Array> => ipcRenderer.invoke('portrait:cutout', bytes)
}

contextBridge.exposeInMainWorld('deskHub', deskHub)
export type DeskHub = typeof deskHub
