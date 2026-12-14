import { useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight, Blend, Check, Circle, Copy, Download, MousePointer2, Pencil,
  Redo2, ScanText, Square, Type, Undo2, X
} from 'lucide-react'
import Board from './Board'
import { cropImage, type Rect, type Shape, type Tool } from './drawing'
import styles from './screenshot.module.css'

interface EditorProps {
  source: string
  demo?: boolean
  overlay?: boolean
  onExtractText?: (image: Blob) => void
}

const tools = [
  ['select', '调整选区', MousePointer2],
  ['rectangle', '矩形', Square],
  ['ellipse', '椭圆', Circle],
  ['arrow', '箭头', ArrowUpRight],
  ['pen', '画笔', Pencil],
  ['text', '文字', Type],
  ['mosaic', '马赛克', Blend]
] as const

function fullRect(image: HTMLImageElement): Rect {
  return { x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight }
}

export default function Editor({ source, demo, overlay = false, onExtractText }: EditorProps) {
  const [image, setImage] = useState<HTMLImageElement>()
  const [tool, setTool] = useState<Tool>('select')
  const [color, setColor] = useState('#ee3939')
  const [selection, select] = useState<Rect>()
  const [marks, setMarks] = useState<Shape[]>([])
  const [redo, setRedo] = useState<Shape[]>([])
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const img = new Image()
    img.onload = () => {
      if (!overlay) {
        const rect = fullRect(img)
        if (demo) {
          rect.x = Math.round(rect.width * 0.08)
          rect.y = Math.round(rect.height * 0.09)
          rect.width -= 2 * rect.x
          rect.height -= 2 * rect.y
        }
        select(rect)
      }
      setImage(img)
    }
    img.onerror = () => {
      if (overlay) window.deskHub.capture.cancel()
      else setNotice('无法打开图片，请重新截图。')
    }
    img.src = source
    return () => { img.onload = img.onerror = null }
  }, [source, demo, overlay])

  useEffect(() => {
    if (!notice) return
    const timeout = setTimeout(() => setNotice(''), 2600)
    return () => clearTimeout(timeout)
  }, [notice])

  function undoMark() {
    if (!marks.length) return
    setRedo([...redo, marks[marks.length - 1]])
    setMarks(marks.slice(0, -1))
  }

  function redoMark() {
    if (!redo.length) return
    setMarks([...marks, redo[redo.length - 1]])
    setRedo(redo.slice(0, -1))
  }

  async function output(action: 'copy' | 'save' | 'extract') {
    if (!selection || !canvas.current || busy) return
    setBusy(true)
    try {
      const blob = await cropImage(canvas.current, selection)
      if (action === 'extract') {
        await onExtractText?.(blob)
        return
      }
      const bytes = new Uint8Array(await blob.arrayBuffer())
      if (action === 'copy') await window.deskHub.copyImage(bytes)
      else if (!await window.deskHub.saveImage(bytes, 'png')) return
      if (overlay) window.deskHub.capture.finish(bytes)
      else setNotice(action === 'copy' ? '图片已复制' : '图片已保存')
    } catch (error) {
      setNotice(error instanceof Error ? error.message.replace(/^.*Error: /, '') : '处理图片失败，请重试。')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    function keyDown(event: KeyboardEvent) {
      if (!canvas.current?.offsetWidth || busy || event.target instanceof HTMLInputElement || event.isComposing) return
      const command = event.metaKey || event.ctrlKey
      if (overlay && event.key === 'Escape') window.deskHub.capture.cancel()
      else if (command && event.code === 'KeyZ') {
        if (event.shiftKey) redoMark()
        else undoMark()
      } else if (command && event.code === 'KeyA' && image) {
        select(fullRect(image))
        setTool('select')
      } else if (command && event.code === 'KeyC') void output('copy')
      else if (command && event.code === 'KeyS') void output('save')
      else if (event.key === 'Enter' && !(event.target instanceof HTMLButtonElement)) void output('copy')
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', keyDown)
    return () => window.removeEventListener('keydown', keyDown)
  })

  const toolbarPosition = overlay && selection && image ? {
    top: (selection.y + selection.height) / image.naturalHeight * window.innerHeight >
      window.innerHeight - 78 ? undefined : (selection.y + selection.height) / image.naturalHeight * window.innerHeight + 12,
    bottom: (selection.y + selection.height) / image.naturalHeight * window.innerHeight >
      window.innerHeight - 78 ? 12 : undefined
  } : {}

  return (
    <div className={styles.editor} onContextMenu={event => {
      if (!overlay || busy) return
      event.preventDefault()
      window.deskHub.capture.cancel()
    }}>
      <div className={styles.stage}>
        {image && <Board image={image} canvas={canvas} overlay={overlay} tool={tool}
          color={color} marks={marks} selection={selection} select={select}
          commit={mark => { setMarks([...marks, mark]); setRedo([]) }} copy={() => void output('copy')}/>}
      </div>
      {(!overlay || selection) && (
        <div className={styles.toolbar} role="toolbar" aria-label="标注工具" style={toolbarPosition}>
          {tools.map(([id, name, Icon]) => (
            <button key={id} type="button" title={name} aria-label={name} aria-pressed={tool === id}
              onClick={() => setTool(id)}><Icon/></button>
          ))}
          <input className={styles.swatch} title="标注颜色" aria-label="标注颜色" type="color"
            value={color} onChange={event => setColor(event.target.value)}/>
          <span/>
          <button title="撤销" aria-label="撤销" disabled={!marks.length} onClick={undoMark}><Undo2/></button>
          <button title="重做" aria-label="重做" disabled={!redo.length} onClick={redoMark}><Redo2/></button>
          <span/>
          {onExtractText && <button title="提取文字" aria-label="提取文字" disabled={busy || !selection}
            onClick={() => void output('extract')}><ScanText/>{!overlay && '提取文字'}</button>}
          <button title="保存图片" aria-label="保存图片" disabled={busy || !selection}
            onClick={() => void output('save')}><Download/></button>
          {overlay && <button title="取消截图" aria-label="取消截图" onClick={window.deskHub.capture.cancel}><X/></button>}
          <button title="复制图片" aria-label="复制图片" className={styles.confirm} disabled={busy || !selection}
            onClick={() => void output('copy')}>{overlay ? <Check/> : <><Copy/>复制图片</>}</button>
        </div>
      )}
      {notice && <span className={styles.notice} role="status">{notice}</span>}
    </div>
  )
}
