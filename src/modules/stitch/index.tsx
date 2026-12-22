import {
  useCallback,
  useState
} from "react";

import t from "@/i18";
import {
  ImageCollection
} from "@/shared/components";
import useComposition from "@/shared/hooks/useComposition";
import {
  canvasBytes
} from "@/shared/utils/image";
import type {
  IAsset
} from "@/shared/utils/image";

import StitchOptions from "./components/StitchOptions/StitchOptions";
import type IMontage from "./types/IMontage";
import stitch from "./utils/stitch";

const defaults: IMontage = {
  direction: "vertical",
  gap: 0,
  columns: 3,
  background: "#ffffff",
  scale: 100
};

async function write(canvas: HTMLCanvasElement): Promise<boolean> {
  return window.deskHub.saveFile(await canvasBytes(canvas), "拼接长图.png");
}

export default function Stitch({
  active
}: { active: boolean }): React.JSX.Element {
  const [
    options,
    setOptions
  ] = useState(defaults);

  const render = useCallback((items: IAsset[], signal: AbortSignal) => {
    return stitch(items, options, signal);
  }, [
    options
  ]);

  const job = useComposition({
    active,
    limit: 100,
    render,
    write
  });

  return (
    <ImageCollection
      job={job}
      title={t("tools:stitch")}
      panel={t("stitch:stitchingSettings")}
      format="PNG"
      ready={job.queue.items.length >= 2}>
      <StitchOptions
        options={options}
        update={setOptions} />
    </ImageCollection>
  );
}
