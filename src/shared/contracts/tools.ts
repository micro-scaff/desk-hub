export const toolNames = {
  screenshot: '屏幕截图',
  ocr: '图片转文字',
  calendar: '中国日历',
  'id-photo': '证件照换底'
} as const

export type ToolId = keyof typeof toolNames
export const toolIds = Object.keys(toolNames) as ToolId[]
export type Page = ToolId | 'settings'
