import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Agenda, AppointmentDialog, readAppointments, type Appointment, type Editor } from './Agenda'
import { chinaToday, maxDate, minDate, monthGrid, solarDate } from './month'
import styles from './calendar.module.css'

const weekdays = ['一', '二', '三', '四', '五', '六', '日']
const firstYear = Number(minDate.slice(0, 4))
const lastYear = Number(maxDate.slice(0, 4))
const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i)
const months = Array.from({ length: 12 }, (_, i) => i + 1)

export default function Calendar({ active = true }: { active?: boolean }) {
  const [today, setToday] = useState(chinaToday)
  const [selected, setSelected] = useState(today)
  const [appointments, setAppointments] = useState<Appointment[]>()
  const [loadError, setLoadError] = useState(false)
  const [editor, setEditor] = useState<Editor>()
  const date = solarDate(selected)
  const month = date.getMonth()
  const year = date.getYear()
  const days = useMemo(() => monthGrid(year, month), [year, month])
  const current = days.find(day => day.key === selected)!
  const marked = new Set(appointments?.map(item => item.date))
  const agenda = appointments?.filter(item => item.date === selected)
    .sort((a, b) => a.time.localeCompare(b.time))

  useEffect(() => {
    if (!active) return
    const refresh = () => setToday(chinaToday())
    refresh()
    const timer = window.setInterval(refresh, 60000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [active])

  function load() {
    setLoadError(false)
    readAppointments().then(setAppointments).catch(() => setLoadError(true))
  }
  useEffect(load, [])

  function shiftMonth(offset: number) {
    setSelected(date.nextMonth(offset).toYmd())
  }

  function create() {
    setEditor({
      action: 'create',
      item: { id: crypto.randomUUID(), date: selected, title: '', time: '' }
    })
  }

  async function save(item: Appointment) {
    if (!editor || !appointments) return
    const next = appointments.filter(entry => entry.id !== item.id)
    if (editor.action !== 'delete') next.push(item)
    await window.deskHub.writeData('calendar', next)
    setAppointments(next)
    setSelected(item.date)
    setEditor(undefined)
  }

  return (
    <section className={styles.calendar}>
      <header>
        <h1>中国日历</h1>
        <button className="btn primary" disabled={!appointments} onClick={create}>
          <Plus />新建日程
        </button>
      </header>
      <div className={styles.sheet}>
        <div className={styles.month}>
          <div className={styles.toolbar}>
            <label>{year}年 <ChevronDown size={14} />
              <select aria-label="年份" value={year} onChange={event => shiftMonth((Number(event.target.value) - year) * 12)}>
                {years.map(y => <option key={y} value={y}>{y}年</option>)}
              </select>
            </label>
            <label>{month}月 <ChevronDown size={14} />
              <select aria-label="月份" value={month} onChange={event => shiftMonth(Number(event.target.value) - month)}>
                {months.map(m => <option key={m} value={m}>{m}月</option>)}
              </select>
            </label>
            <button className={styles.icon} aria-label="上个月" disabled={year === firstYear && month === 1}
              onClick={() => shiftMonth(-1)}><ChevronLeft size={18} /></button>
            <button className="btn" onClick={() => setSelected(chinaToday())}>今天</button>
            <button className={styles.icon} aria-label="下个月" disabled={year === lastYear && month === 12}
              onClick={() => shiftMonth(1)}><ChevronRight size={18} /></button>
          </div>
          <div className={styles.weekdays}>
            {weekdays.map(name => <span key={name}>周{name}</span>)}
          </div>
          <div className={styles.grid}>
            {days.map(day => (
              <button key={day.key} disabled={day.key < minDate || day.key > maxDate}
                aria-label={[day.key, day.weekday, day.festivals, day.status, marked.has(day.key) && '有日程'].filter(Boolean).join(' ')}
                aria-pressed={day.key === selected}
                aria-current={day.key === today ? 'date' : undefined}
                data-outside={day.outside} onClick={() => setSelected(day.key)}>
                <strong>{day.day}</strong>
                <span className={day.festivals ? styles.festival : undefined}>{day.label}</span>
                {day.status && <small data-status={day.status}>{day.status}</small>}
                {marked.has(day.key) && <i />}
              </button>
            ))}
          </div>
        </div>
        <aside className={styles.details}>
          <header>
            <h2>{month}月{current.day}日</h2>
            <span>{current.weekday}</span>
          </header>
          <p>{current.lunarYear} · {current.lunarDate}</p>
          {current.festivals && <p className={styles.festival}>{current.festivals}</p>}
          {current.status && (
            <span data-status={current.status}>{current.status === '休' ? '放假' : '调休上班'}</span>
          )}
          {current.status === undefined && <p>该年暂无调休数据</p>}
          <h3>当日日程</h3>
          {loadError ? (
            <div className={styles.empty} role="alert">
              日程读取失败
              <button className="btn" onClick={load}>重试</button>
            </div>
          ) : agenda && <Agenda items={agenda} open={setEditor} />}
        </aside>
      </div>
      {editor && (
        <AppointmentDialog editor={editor} active={active} save={save} cancel={() => setEditor(undefined)} />
      )}
    </section>
  )
}
