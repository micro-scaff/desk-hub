import { useEffect, useRef, useState } from 'react'
import { Check, Copy, RefreshCw, ScanText } from 'lucide-react'
import { ImportArea } from '@/shared/image/ImportArea'
import { canvasBytes, decodeImage, describeError, type ImageInput } from '@/shared/image/input'
import css from '@/shared/image/Image.module.css'
import styles from './Ocr.module.css'

export default function OCR({ incoming, active }: { incoming?: ImageInput; active: boolean }) {
  const [input, setInput] = useState<ImageInput>()
  const [preview, setPreview] = useState('')
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [zoom, setZoom] = useState(false)
  const copyTimeout = useRef<number>(undefined)

  useEffect(() => { if (incoming) setInput(incoming) }, [incoming])
  useEffect(() => () => window.clearTimeout(copyTimeout.current), [])

  useEffect(() => {
    if (!input) return
    let current = true
    const url = URL.createObjectURL(input.blob)
    setPreview(url)
    setZoom(false)
    setBusy(true)
    setError('')
    setText('')
    setCopied(false)
    async function recognize(blob: Blob) {
      try {
        const image = await decodeImage(blob)
        const bytes = await canvasBytes(image)
        if (!current) return
        const result = await window.deskHub.recognize(bytes)
        if (current) {
          setText(result)
          if (!result.trim()) setError('没有检测到文字，请尝试更清晰的图片。')
        }
      } catch (error) {
        if (current) setError(describeError(error))
      } finally {
        if (current) setBusy(false)
      }
    }
    void recognize(input.blob)
    return () => {
      current = false
      URL.revokeObjectURL(url)
    }
  }, [input])

  async function copy() {
    try {
      await window.deskHub.copyText(text)
      setCopied(true)
      window.clearTimeout(copyTimeout.current)
      copyTimeout.current = window.setTimeout(() => setCopied(false), 1800)
    } catch (error) {
      setError(describeError(error))
    }
  }

  return <div className={css.page}>
    <header className={css.header}>
      <h1>图片转文字</h1>
      <span>简体中文 · 英文</span>
      <button className="btn primary" disabled={!text.trim() || busy} onClick={copy}>
        {copied ? <Check /> : <Copy />}{copied ? '已复制' : '复制文字'}
      </button>
    </header>
    <div className={css.columns}>
      <ImportArea active={active} onInput={setInput} onError={setError} hint="支持 PNG、JPG、WebP">
        {preview && <button type="button" className={css.preview} data-zoom={zoom} onClick={() => setZoom(!zoom)}
          title={zoom ? '适应窗口' : '查看原图'} style={{ cursor: zoom ? 'zoom-out' : 'zoom-in' }}>
          <img src={preview} alt={input?.name} />
        </button>}
      </ImportArea>
      <div className={css.panel}>
        <div className={css.row}>
          <span>识别结果</span>
          {input && <button type="button" disabled={busy} className="btn" onClick={() => setInput({ ...input })}>
            <RefreshCw />重新识别
          </button>}
        </div>
        <textarea className={styles.result} aria-label="识别结果" placeholder={busy ? '正在识别…' : '识别的文字会显示在这里'}
          value={text} disabled={busy || !input} spellCheck={false}
          onChange={event => { setText(event.target.value); setCopied(false) }} />
        <div className={css.row}>
          <small><ScanText size={16} />{busy ? '正在本地识别…' : '本地识别'}</small>
          <small>{text.length} 字</small>
        </div>
      </div>
    </div>
    {error && <p className={css.error} role="alert">{error}</p>}
  </div>
}
