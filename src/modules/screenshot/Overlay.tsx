import { useEffect, useState } from 'react'
import Editor from './Editor'
import styles from './screenshot.module.css'

export default function Overlay() {
  const [frame, setFrame] = useState<{ source: string; canExtract: boolean }>()
  useEffect(() => {
    let source: string | undefined
    let disposed = false
    window.deskHub.capture.frame().then(({ png, canExtract }) => {
      if (disposed) return
      source = URL.createObjectURL(new Blob([new Uint8Array(png)], { type: 'image/png' }))
      setFrame({ source, canExtract })
    }).catch(() => window.deskHub.capture.cancel())
    return () => {
      disposed = true
      if (source) URL.revokeObjectURL(source)
    }
  }, [])

  async function extract(blob: Blob) {
    window.deskHub.capture.finish(new Uint8Array(await blob.arrayBuffer()), true)
  }

  return (
    <section className={styles.overlay}>
      {frame && <Editor source={frame.source} overlay onExtractText={frame.canExtract ? extract : undefined}/>}
    </section>
  )
}
