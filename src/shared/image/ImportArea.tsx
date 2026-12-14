import { Clipboard, ImagePlus, UploadCloud } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { describeError, type ImageInput } from './input'
import css from './Image.module.css'

interface Props {
  active: boolean
  onInput: (input: ImageInput) => void
  onError: (message: string) => void
  hint: string
  children?: ReactNode
}

export function ImportArea({ active, onInput, onError, hint, children }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  function accept(file: File) {
    if (!file.type.startsWith('image/')) return onError('请选择图片文件。')
    onInput({ blob: file, name: file.name })
  }

  async function paste() {
    try {
      const bytes = await window.deskHub.pasteImage()
      if (!bytes) return onError('剪贴板中没有图片。')
      onInput({ blob: new Blob([new Uint8Array(bytes)], { type: 'image/png' }), name: '剪贴板.png' })
    } catch (error) {
      onError(describeError(error))
    }
  }

  useEffect(() => {
    if (!active) return
    function onPaste(event: ClipboardEvent) {
      const image = event.clipboardData?.files.item(0)
      if (image?.type.startsWith('image/')) {
        event.preventDefault()
        onInput({ blob: image, name: '剪贴板.png' })
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [active, onInput])

  return <div className={css.importArea} data-dragging={dragging}
    onDragOver={event => { event.preventDefault(); setDragging(true) }}
    onDragLeave={event => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
    }}
    onDrop={event => {
      event.preventDefault()
      setDragging(false)
      const file = event.dataTransfer.files.item(0)
      if (file) accept(file)
    }}>
    <input ref={fileInput} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={event => {
      const file = event.target.files?.item(0)
      if (file) accept(file)
      event.target.value = ''
    }} />
    {children || <button className={css.drop} onClick={() => fileInput.current?.click()}>
      <span><UploadCloud size={32} strokeWidth={1.6} /></span>
      <strong>点击选择或拖入图片</strong>
      <small>{hint}</small>
    </button>}
    <div className={css.actions}>
      {children && <button className="btn" onClick={() => fileInput.current?.click()}><ImagePlus />更换图片</button>}
      <button className="btn" onClick={paste}><Clipboard />粘贴图片</button>
    </div>
  </div>
}
