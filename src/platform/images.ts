import { BrowserWindow, clipboard, dialog, ipcMain, nativeImage } from 'electron'
import { writeFile } from 'node:fs/promises'

export function validateImage(bytes: Uint8Array) {
  if (!(bytes instanceof Uint8Array) || bytes.length === 0 || bytes.length > 120 * 1024 * 1024) {
    throw new Error('图片为空或过大，请选择 120 MB 以内的图片。')
  }
}

export function registerImageIO() {
  ipcMain.handle('image:copy', (_, bytes: Uint8Array) => {
    validateImage(bytes)
    const image = nativeImage.createFromBuffer(Buffer.from(bytes))
    if (image.isEmpty()) throw new Error('图片无法解码')
    clipboard.writeImage(image)
  })

  ipcMain.handle('image:paste', () => {
    const image = clipboard.readImage()
    return image.isEmpty() ? null : image.toPNG()
  })

  ipcMain.handle('text:copy', (_, text: string) => clipboard.writeText(text))

  ipcMain.handle('image:save', async (event, bytes: Uint8Array, format: string) => {
    validateImage(bytes)
    const window = BrowserWindow.fromWebContents(event.sender)
    if (!window || (format !== 'png' && format !== 'jpg')) return false
    const result = await dialog.showSaveDialog(window, {
      title: '保存图片',
      defaultPath: `DeskHub-${Date.now()}.${format}`,
      filters: [{ name: format.toUpperCase(), extensions: [format] }]
    })
    if (!result.filePath || result.canceled) return false
    await writeFile(result.filePath, bytes)
    return true
  })
}
