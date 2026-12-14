import type { DeskHub } from '../preload'

declare global {
  interface Window {
    deskHub: DeskHub
  }
}
