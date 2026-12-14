interface ITool {
  mode: "batch-watermark" | "stitch" | "scan" | "signature" | "id-layout";
  active: boolean;
}

export type { ITool as default };
