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
  canvasPage
} from "@/shared/utils/image";
import type {
  IAsset
} from "@/shared/utils/image";

import CardOptions from "./components/CardOptions/CardOptions";
import cards from "./utils/cards";

async function write(canvas: HTMLCanvasElement): Promise<boolean> {
  return window.deskHub.saveFile(await canvasPage(canvas, 210, 297), "身份证排版.pdf");
}

/**
 * 将证件正反面排在同一张 A4 纸上，允许调整顺序和用途水印。
 * @param props 证件排版工具的页面状态。
 * @param props.active 当前页面是否接收粘贴的图片。
 * @returns 正反面预览与 PDF 导出工作区。
 */
export default function IdLayout({
  active
}: { active: boolean }): React.JSX.Element {
  const [
    purpose,
    setPurpose
  ] = useState("");

  const render = useCallback((items: IAsset[], signal: AbortSignal) => {
    return cards(items, purpose, signal);
  }, [
    purpose
  ]);

  const job = useComposition({
    active,
    limit: 2,
    render,
    write
  });

  const {
    items
  } = job.queue;

  return (
    <ImageCollection
      job={job}
      title={t("tools:id-layout")}
      panel={t("id-layout:frontAndBackLayout")}
      format="PDF"
      ready={items.length === 2}
      hint={t("id-layout:selectTheFrontThenTheBackReorderingIs")}
      empty={t("id-layout:twoIDImagesAreRequired")}
      list={{
        label: index => {
          return index === 0 ? "正面" : "背面";
        }
      }}>
      <CardOptions
        purpose={purpose}
        update={setPurpose} />
    </ImageCollection>
  );
}
