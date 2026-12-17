import type IPinCard from "./IPinCard";

type TPinSource =
  | IPinCard
  | {
    kind: "image";
    bytes: Uint8Array;
  }
  | {
    kind: "url";
    url: string;
  }
  | { kind: "clipboard" };

export type { TPinSource as default };
