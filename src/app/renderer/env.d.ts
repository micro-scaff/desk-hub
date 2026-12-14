import type {
  TDeskHub
} from "../preload";

declare global {
  // eslint-disable-next-line @typescript-eslint/naming-convention -- Augment the DOM's Window interface.
  interface Window {
    deskHub: TDeskHub;
  }
}
