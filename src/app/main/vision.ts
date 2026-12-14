import { app, ipcMain, utilityProcess, type UtilityProcess } from 'electron'
import { join } from 'node:path'
import { validateImage } from '@/platform/images'

type VisionTool = 'ocr' | 'id-photo'
type Result = string | Uint8Array
type Job = { resolve: (value: Result) => void; reject: (error: Error) => void }

export function registerVision(enabled: (tool: VisionTool) => boolean) {
  const modelDir = app.isPackaged
    ? join(process.resourcesPath, 'models')
    : join(app.getAppPath(), 'resources/models')
  let worker: UtilityProcess | undefined
  const jobs = new Map<number, Job>()
  let nextId = 0

  function startWorker() {
    const child = utilityProcess.fork(join(__dirname, 'inference.js'), [], {
      serviceName: 'DeskHub 图像处理'
    })
    child.on('message', ({ id, result, error }) => {
      const job = jobs.get(id)
      if (!job) return
      jobs.delete(id)
      if (error) job.reject(new Error(error))
      else job.resolve(result)
    })
    child.on('exit', () => {
      for (const job of jobs.values()) job.reject(new Error('图像处理已中断，请重试。'))
      jobs.clear()
      worker = undefined
    })
    return child
  }

  function run(tool: VisionTool, bytes: Uint8Array) {
    if (!enabled(tool)) throw new Error('工具已停用')
    validateImage(bytes)
    worker ??= startWorker()
    const child = worker
    return new Promise<Result>((resolve, reject) => {
      const id = ++nextId
      child.postMessage({ id, bytes, tool, modelDir })
      jobs.set(id, { resolve, reject })
    })
  }

  ipcMain.handle('ocr:recognize', (_, bytes) => run('ocr', bytes))
  ipcMain.handle('portrait:cutout', (_, bytes) => run('id-photo', bytes))
  app.on('before-quit', () => worker?.kill())
}
