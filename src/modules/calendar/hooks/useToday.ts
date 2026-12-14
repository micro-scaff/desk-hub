import {
  useSyncExternalStore
} from "react";

import {
  chinaToday
} from "../utils/month";

function subscribeToDate(refresh: () => void): () => void {
  const timer = window.setInterval(refresh, 60_000);

  window.addEventListener("focus", refresh);

  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", refresh);
  };
}

function inactiveDate(): () => void {
  return () => {

    // The hidden calendar has no timer or focus listener to remove.
  };
}

export function useToday(active: boolean): string {
  return useSyncExternalStore(active ? subscribeToDate : inactiveDate, chinaToday);
}
