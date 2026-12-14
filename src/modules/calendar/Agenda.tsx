import { CalendarDays, Pencil, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { maxDate, minDate } from './month'
import styles from './calendar.module.css'

export interface Appointment {
  id: string
  date: string
  title: string
  time: string
}

export type Editor = {
  action: 'create' | 'edit' | 'delete'
  item: Appointment
}

function isAppointment(value: unknown): value is Appointment {
  if (!value || typeof value !== 'object') return false
  const { id, date, title, time } = value as Partial<Appointment>
  return typeof id === 'string' && id.length > 0 &&
    typeof title === 'string' && typeof time === 'string' &&
    typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
}

export async function readAppointments(): Promise<Appointment[]> {
  const saved = await window.deskHub.readData('calendar')
  if (saved == null) return []
  if (!Array.isArray(saved) || !saved.every(isAppointment)) {
    throw new Error('日程数据格式有误')
  }
  return saved
}

interface AgendaProps {
  items: Appointment[]
  open: (editor: Editor) => void
}

export function Agenda({ items, open }: AgendaProps) {
  if (!items.length) {
    return (
      <div className={styles.empty}>
        <CalendarDays size={29} strokeWidth={1.5} />
        当天暂无日程
      </div>
    )
  }
  return (
    <ul className={styles.items}>
      {items.map(item => (
        <li key={item.id}>
          <div>
            <time dateTime={item.time || item.date}>{item.time || '全天'}</time>
            <p>{item.title}</p>
          </div>
          <button className={styles.icon} title="编辑日程" aria-label={`编辑日程 ${item.title}`}
            onClick={() => open({ action: 'edit', item })}><Pencil size={15} /></button>
          <button className={styles.icon} title="删除日程" aria-label={`删除日程 ${item.title}`}
            onClick={() => open({ action: 'delete', item })}><Trash2 size={15} /></button>
        </li>
      ))}
    </ul>
  )
}

interface EditorProps {
  editor: Editor
  active: boolean
  cancel: () => void
  save: (item: Appointment) => Promise<void>
}

const headings = { create: '新建日程', edit: '编辑日程', delete: '删除日程' }

export function AppointmentDialog({ editor, active, cancel, save }: EditorProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState(editor.item)
  const [allDay, setAllDay] = useState(!editor.item.time)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)
  const deleting = editor.action === 'delete'

  useEffect(() => {
    const element = dialog.current!
    if (active) element.showModal()
    return () => element.close()
  }, [active])

  async function submit(event: FormEvent) {
    event.preventDefault()
    const title = draft.title.trim()
    if (saving || (!deleting && !title)) return
    setSaving(true)
    setError(false)
    try {
      await save({ ...draft, title, time: allDay ? '' : draft.time })
    } catch {
      setError(true)
      setSaving(false)
    }
  }

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="appointment-title"
      onCancel={event => {
        event.preventDefault()
        if (!saving) cancel()
      }}>
      <form onSubmit={submit}>
        <header>
          <h2 id="appointment-title">{headings[editor.action]}</h2>
          <button className={styles.icon} type="button" aria-label="关闭" onClick={cancel}
            disabled={saving}><X size={17} /></button>
        </header>
        {deleting ? (
          <p>确定删除「{draft.title}」吗？</p>
        ) : (
          <fieldset disabled={saving}>
            <label>标题
              <input autoFocus required maxLength={100} placeholder="输入日程标题" value={draft.title}
                onChange={event => setDraft({ ...draft, title: event.target.value })} />
            </label>
            <label>日期
              <input type="date" required min={minDate} max={maxDate} value={draft.date}
                onChange={event => setDraft({ ...draft, date: event.target.value })} />
            </label>
            <label className={styles.allDay}>
              <input type="checkbox" checked={allDay} onChange={event => {
                setAllDay(event.target.checked)
                if (!draft.time) setDraft({ ...draft, time: '09:00' })
              }} />
              全天
            </label>
            {!allDay && (
              <label>时间
                <input type="time" required value={draft.time}
                  onChange={event => setDraft({ ...draft, time: event.target.value })} />
              </label>
            )}
          </fieldset>
        )}
        {error && <p role="alert" className={styles.error}>保存失败，请重试。</p>}
        <footer>
          <button type="button" className="btn" onClick={cancel} disabled={saving}>取消</button>
          <button type="submit" className={deleting ? `btn ${styles.remove}` : 'btn primary'}
            disabled={saving || (!deleting && !draft.title.trim())}>{deleting ? '删除' : '保存'}</button>
        </footer>
      </form>
    </dialog>
  )
}
