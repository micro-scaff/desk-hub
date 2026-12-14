import { ipcRenderer } from 'electron'

interface CaptureFrame {
  png: Uint8Array
  canExtract: boolean
}

export const capture = {
  start: (): Promise<Uint8Array | undefined> => ipcRenderer.invoke('capture:start'),
  frame: (): Promise<CaptureFrame> => ipcRenderer.invoke('capture:frame'),
  ready: () => ipcRenderer.send('capture:ready'),
  cancel: () => ipcRenderer.send('capture:finish'),
  finish: (png: Uint8Array, extract = false) => ipcRenderer.send('capture:finish', png, extract)
}
