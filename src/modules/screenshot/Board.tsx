import { useLayoutEffect, useRef, useState } from 'react'
import type { PointerEvent, RefObject } from 'react'
import { clamp, paint, rectangle, resize, type Point, type Rect, type Shape, type Tool } from './drawing'
import styles from './screenshot.module.css'

interface BoardProps {
  image: HTMLImageElement
  canvas: RefObject<HTMLCanvasElement | null>
  overlay: boolean
  tool: Tool
  color: string
  marks: Shape[]
  selection?: Rect
  select: (selection?: Rect) => void
  commit: (mark: Shape) => void
  copy: () => void
}

type Drag =
  | { type: 'select'; start: Point; previous?: Rect }
  | { type: 'move'; start: Point; box: Rect }
  | { type: 'resize'; direction: string; box: Rect }
  | { type: 'paint'; mark: Shape; bounds: Rect }

const handles = [
  ['nw', 0, 0], ['n', 50, 0], ['ne', 100, 0], ['e', 100, 50],
  ['se', 100, 100], ['s', 50, 100], ['sw', 0, 100], ['w', 0, 50]
] as const

export default function Board({ image, canvas, overlay, tool, color, marks, selection, select, commit, copy }: BoardProps) {
  const drag = useRef<Drag | undefined>(undefined)
  const [draft, setDraft] = useState<Shape>()
  const [label, setLabel] = useState<Shape>()
  const [dragging, setDragging] = useState(false)
  const { naturalWidth: width, naturalHeight: height } = image

  useLayoutEffect(() => {
    const context = canvas.current!.getContext('2d')!
    context.clearRect(0, 0, image.naturalWidth, image.naturalHeight)
    context.drawImage(image, 0, 0)
    for (const mark of marks) paint(context, mark)
    if (draft) paint(context, draft)
  }, [canvas, image, marks, draft])

  useLayoutEffect(() => {
    if (overlay) window.deskHub.capture.ready()
  }, [overlay])

  // Coordinates, annotation widths and crops always refer to actual source pixels.
  function toPoint(event: PointerEvent, bounds: Rect = { x: 0, y: 0, width, height }) {
    const rect = canvas.current!.getBoundingClientRect()
    return {
      x: clamp(Math.round((event.clientX - rect.left) * width / rect.width), bounds.x, bounds.x + bounds.width),
      y: clamp(Math.round((event.clientY - rect.top) * height / rect.height), bounds.y, bounds.y + bounds.height)
    }
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || drag.current || event.target instanceof HTMLInputElement) return
    if (label) {
      event.currentTarget.querySelector('input')?.blur()
      return
    }
    const point = toPoint(event)
    const direction = (event.target as HTMLElement).dataset.direction
    const inside = selection && point.x >= selection.x && point.y >= selection.y &&
      point.x <= selection.x + selection.width && point.y <= selection.y + selection.height
    if (selection && direction) {
      drag.current = { type: 'resize', direction, box: selection }
    } else if (!selection || !inside) {
      drag.current = { type: 'select', start: point, previous: selection }
      select(undefined)
    } else if (tool === 'select') {
      drag.current = { type: 'move', start: point, box: selection }
    } else {
      const lineWidth = 2.5 * width / canvas.current!.getBoundingClientRect().width
      const mark: Shape = { tool, points: [point], color, lineWidth }
      if (tool === 'text') {
        event.preventDefault() // Keep focus in the input created by this pointer event.
        setLabel(mark)
        return
      }
      drag.current = { type: 'paint', mark, bounds: selection }
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
  }

  function update(event: PointerEvent<HTMLDivElement>, final = false) {
    const action = drag.current
    if (!action) return
    const point = toPoint(event)
    switch (action.type) {
      case 'select': {
        const next = rectangle(action.start, point)
        if (next.width && next.height) select(next)
        else if (final) select(action.previous ?? { x: 0, y: 0, width, height })
        break
      }
      case 'move': {
        const { box, start } = action
        select({
          ...box,
          x: clamp(box.x + point.x - start.x, 0, width - box.width),
          y: clamp(box.y + point.y - start.y, 0, height - box.height)
        })
        break
      }
      case 'resize': {
        const box = resize(action.box, action.direction, point)
        if (box.width && box.height) select(box)
        break
      }
      case 'paint': {
        const { mark, bounds } = action
        const end = toPoint(event, bounds)
        const points = mark.tool === 'pen' ? [...mark.points, end] : [mark.points[0], end]
        action.mark = { ...mark, points }
        if (final) commit(action.mark)
        else setDraft(action.mark)
      }
    }
  }

  function stop() {
    drag.current = undefined
    setDraft(undefined)
    setDragging(false)
  }

  const boardSize = overlay ? {} : {
    width: 'min(100cqw, ' + (100 * width / height) + 'cqh)',
    height: 'min(100cqh, ' + (100 * height / width) + 'cqw)'
  }
  return (
    <div className={styles.board} style={boardSize} onPointerDown={start}
      onPointerMove={event => update(event)}
      onPointerUp={event => { update(event, true); stop() }}
      onPointerCancel={stop}
      onDoubleClick={event => {
        if (tool === 'select' && selection && !(event.target as HTMLElement).dataset.direction) copy()
      }}>
      <canvas ref={canvas} width={width} height={height} />
      {selection && (
        <div className={styles.selection} style={{
          left: selection.x / width * 100 + '%',
          top: selection.y / height * 100 + '%',
          width: selection.width / width * 100 + '%',
          height: selection.height / height * 100 + '%',
          cursor: tool === 'select' ? 'move' : tool === 'text' ? 'text' : 'crosshair'
        }}>
          {handles.map(([direction, x, y]) =>
            <div key={direction} data-direction={direction} className={styles.handle}
              style={{ left: x + '%', top: y + '%', cursor: direction + '-resize' }} />
          )}
          {(overlay || dragging) && <span className={styles.size} style={{
            top: selection.y < 40 * (window.devicePixelRatio || 1) ? '8px' : '-32px'
          }}>{selection.width} × {selection.height}</span>}
        </div>
      )}
      {!selection && <div className={styles.shade}>
        {!dragging && <span>拖动框选截图区域，单击选中全屏，Esc 退出</span>}
      </div>}
      {label && (
        <input className={styles.label} aria-label="输入标注文字" autoFocus style={{
          left: label.points[0].x / width * 100 + '%',
          top: label.points[0].y / height * 100 + '%',
          color: label.color
        }} onKeyDown={event => {
          if (event.nativeEvent.isComposing) return
          if (event.key === 'Escape') event.currentTarget.value = ''
          if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur()
          event.stopPropagation()
        }} onBlur={event => {
          if (event.currentTarget.value.trim()) commit({ ...label, text: event.currentTarget.value })
          setLabel(undefined)
        }}/>
      )}
    </div>
  )
}
