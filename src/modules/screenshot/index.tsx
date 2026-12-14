import { useEffect, useState } from 'react'
import { ScanLine } from 'lucide-react'
import Editor from './Editor'
import landscape from './landscape.jpg'
import styles from './screenshot.module.css'

interface ScreenshotProps {
  shortcut: string
  onSettings: () => void
  onExtractText?: (image: Blob) => void
}

export default function Screenshot({ shortcut, onSettings, onExtractText }: ScreenshotProps) {
  const [source, setSource] = useState(landscape)
  const [capturing, setCapturing] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => () => {
    if (source !== landscape) URL.revokeObjectURL(source)
  }, [source])

  async function start() {
    setCapturing(true)
    setError('')
    try {
      const png = await window.deskHub.capture.start()
      if (png) setSource(URL.createObjectURL(new Blob([new Uint8Array(png)], { type: 'image/png' })))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message.replace(/^.*Error: /, '') : '无法开始截图，请重试。')
    } finally {
      setCapturing(false)
    }
  }

  const hotkey = window.deskHub.mac
    ? shortcut.replace('Command', '⌘').replace('Control', '⌃').replace('Shift', '⇧').replace('Alt', '⌥').replaceAll('+', ' ')
    : shortcut.replace('Control', 'Ctrl').replaceAll('+', ' + ')
  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1>屏幕截图</h1>
        <button className={styles.hotkey} title="修改截图快捷键" onClick={onSettings}>
          <kbd>{hotkey}</kbd>
        </button>
        <button className="btn primary" onClick={start} disabled={capturing}>
          <ScanLine />{capturing ? '截图中…' : '开始截图'}
        </button>
      </header>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <Editor key={source} source={source} demo={source === landscape} onExtractText={onExtractText}/>
    </section>
  )
}
