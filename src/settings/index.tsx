import { useEffect, useState, type KeyboardEvent } from 'react'
import { Check, Keyboard, Monitor, Moon, RotateCcw, Sun } from 'lucide-react'
import { defaultSettings, type Settings } from './schema'
import { toolIds, toolNames } from '@/shared/contracts/tools'
import { isHex, presets } from '@/theme/defaults'
import styles from './Settings.module.css'

const modes = [
  { id: 'system', name: '跟随系统', icon: Monitor },
  { id: 'light', name: '浅色', icon: Sun },
  { id: 'dark', name: '深色', icon: Moon }
] as const

function keyCombination(event: KeyboardEvent) {
  const key = event.code.replace(/^(Key|Digit)/, '')
  if (!/^(?:[A-Z0-9]|F(?:[1-9]|1[0-2]))$/.test(key)) return
  const modifiers = [
    event.metaKey && window.deskHub.mac && 'Command',
    event.ctrlKey && 'Control',
    event.altKey && 'Alt',
    event.shiftKey && 'Shift'
  ].filter(Boolean)
  if (event.ctrlKey || event.altKey || (window.deskHub.mac && event.metaKey)) {
    return [...modifiers, key].join('+')
  }
}

export default function Preferences({ prefs }: { prefs: Settings }) {
  const { appearance } = prefs
  const [color, setColor] = useState(appearance.primaryColor)
  const [recording, setRecording] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => setColor(appearance.primaryColor), [appearance.primaryColor])

  async function save(next: Settings) {
    setBusy(true)
    setError('')
    try {
      await window.deskHub.saveSettings(next)
    } catch (error) {
      setError(String(error).includes('快捷键') ? '快捷键已被占用，请尝试其他组合。' : '设置保存失败，请重试。')
    } finally {
      setBusy(false)
    }
  }

  function updateAppearance(value: Partial<Settings['appearance']>) {
    return save({ ...prefs, appearance: { ...appearance, ...value } })
  }

  function commitColor() {
    const hex = color.trim().replace(/^#?/, '#').toUpperCase()
    if (!isHex(hex)) {
      setColor(appearance.primaryColor)
      setError('请输入六位十六进制色值，例如 #8050C7。')
    } else if (hex !== appearance.primaryColor) {
      setColor(hex)
      void updateAppearance({ primaryColor: hex })
    } else {
      setColor(appearance.primaryColor)
      setError('')
    }
  }

  function record(event: KeyboardEvent<HTMLButtonElement>) {
    if (!recording) return
    if (event.key === 'Tab') return
    event.preventDefault()
    if (event.key === 'Escape') {
      setRecording(false)
      return
    }
    const shortcut = keyCombination(event)
    if (shortcut) {
      setRecording(false)
      void save({ ...prefs, shortcut })
    } else if (!['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) {
      setError('请配合 Ctrl、Alt 或 ⌘ 按下字母、数字或 F1 至 F12。')
    }
  }

  return <div className={styles.root}>
    <h1>设置</h1>
    <section>
      <h2>外观</h2>
      <div className={styles.group}>
        <div className={styles.row}>
          <span>显示模式</span>
          <div className={styles.segment}>
            {modes.map(({ id, name, icon: Icon }) => (
              <button key={id} aria-pressed={appearance.mode === id} disabled={busy}
                onClick={() => updateAppearance({ mode: id })}><Icon size={15} />{name}</button>
            ))}
          </div>
        </div>
        <div className={styles.row}>
          <span>主题色</span>
          <div className={styles.palette}>
            {presets.map(({ color, name }) => (
              <button key={name} title={name} aria-label={name} aria-pressed={color === appearance.primaryColor}
                disabled={busy} onClick={() => updateAppearance({ primaryColor: color })}
                style={{ background: color }}>
                {color === appearance.primaryColor && <Check size={15} strokeWidth={3} />}
              </button>
            ))}
            <input type="text" aria-label="自定义主题色" value={color} maxLength={7}
              onChange={event => setColor(event.target.value)} onBlur={commitColor}
              onKeyDown={event => {
                if (event.key === 'Enter') event.currentTarget.blur()
                if (event.key === 'Escape') setColor(appearance.primaryColor)
              }} />
          </div>
        </div>
      </div>
    </section>
    <section>
      <h2>通用</h2>
      <div className={styles.group}>
        <div className={styles.row}>
          <span>截图快捷键</span>
          <div className={styles.shortcut}>
            <button className="btn" disabled={busy} onClick={() => setRecording(true)}
              onBlur={() => setRecording(false)} onKeyDown={record}>
              <Keyboard size={16} />{recording ? '按下新的快捷键…' : prefs.shortcut
                .replace('Command', '⌘').replace('Control', 'Ctrl').replace('Alt', window.deskHub.mac ? '⌥' : 'Alt').replaceAll('+', ' + ')}
            </button>
            <button title="恢复默认快捷键" aria-label="恢复默认快捷键" disabled={busy}
              onClick={() => save({ ...prefs, shortcut: defaultSettings(window.deskHub.mac).shortcut })}>
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
        <label className={styles.row}>关闭窗口后常驻{window.deskHub.mac ? '菜单栏' : '系统托盘'}
          <input type="checkbox" role="switch" checked={prefs.closeToTray} disabled={busy}
            onChange={() => save({ ...prefs, closeToTray: !prefs.closeToTray })} />
        </label>
      </div>
    </section>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    <section>
      <h2>工具管理</h2>
      <div className={styles.group}>
        {toolIds.map(id => <label key={id} className={styles.row}>
          {toolNames[id]}
          <input type="checkbox" role="switch" disabled={busy} checked={prefs.enabled[id]}
            onChange={() => save({ ...prefs, enabled: { ...prefs.enabled, [id]: !prefs.enabled[id] } })} />
        </label>)}
      </div>
    </section>
  </div>
}
