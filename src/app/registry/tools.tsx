import { lazy, type ReactNode } from 'react'
import { CalendarDays, ContactRound, ScanLine, ScanText, type LucideIcon } from 'lucide-react'
import type { ToolId } from '@/shared/contracts/tools'
import type { ImageInput } from '@/shared/image/input'

const Screenshot = lazy(() => import('@/modules/screenshot'))
const OCR = lazy(() => import('@/modules/ocr'))
const Calendar = lazy(() => import('@/modules/calendar'))
const Portrait = lazy(() => import('@/modules/id-photo'))

interface ToolContext {
  active: boolean
  shortcut: string
  openSettings: () => void
  extractText?: (blob: Blob) => void
  image?: ImageInput
}

interface Tool {
  icon: LucideIcon
  render: (context: ToolContext) => ReactNode
}

// Only pass each module the capabilities it uses.
export const tools: Record<ToolId, Tool> = {
  screenshot: {
    icon: ScanLine,
    render: ({ shortcut, openSettings, extractText }) =>
      <Screenshot shortcut={shortcut} onSettings={openSettings} onExtractText={extractText} />
  },
  ocr: {
    icon: ScanText,
    render: ({ image, active }) => <OCR incoming={image} active={active} />
  },
  calendar: {
    icon: CalendarDays,
    render: ({ active }) => <Calendar active={active} />
  },
  'id-photo': {
    icon: ContactRound,
    render: ({ active }) => <Portrait active={active} />
  }
}
