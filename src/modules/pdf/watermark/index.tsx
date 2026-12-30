import {
  useState
} from "react";

import t from "@/i18";
import {
  PagePreview,
  PdfWorkspace
} from "@/shared/pdf/components";
import {
  loadPdf
} from "@/shared/pdf/services";
import {
  fileName,
  pageNumbers
} from "@/shared/pdf/utils";
import {
  paintWatermark
} from "@/shared/utils/watermark";
import type {
  IWatermark
} from "@/shared/utils/watermark";

import {
  usePdfOperation
} from "../hooks";
import type {
  IPdfPage
} from "../types";
import {
  WatermarkFields
} from "./components";
import watermarkPdf from "./services/watermarkPdf";

/**
 * 显示 PDF 水印编辑工作区。
 * @param props 页面状态。
 * @param props.active 是否位于前台。
 * @param props.documents 各项操作共享的文件队列。
 * @returns 水印编辑页面。
 */
export default function PdfWatermark({
  active, documents
}: IPdfPage): React.JSX.Element {
  const job = usePdfOperation(documents);

  const [
    item
  ] = job.items;

  const [
    mark,
    setMark
  ] = useState<IWatermark>();

  function decorate(context: CanvasRenderingContext2D, page: number): void {
    if (!mark) {
      return;
    }

    try {
      if (pageNumbers(job.options.range, item.pages).includes(page)) {
        paintWatermark(context, {
          x: 0,
          y: 0,
          width: context.canvas.width,
          height: context.canvas.height
        }, mark);
      }
    } catch {

      // 输入页码的中间状态可能尚不完整，导出时再显示具体校验错误。
    }
  }

  return (
    <PdfWorkspace
      active={active}
      job={job}
      title={t("pdf:watermarkTitle")}
      hint={t("pdf:setATextOrImageWatermarkBelowThe")}
      action={t("pdf:addWatermark")}
      disabled={!mark}
      convert={async task => {
        if (!mark) {
          throw new Error("请先设置水印。");
        }

        const pages = pageNumbers(job.options.range, item.pages);

        return {
          bytes: await watermarkPdf(await loadPdf(item.file, item.pageTurns), pages, mark, task),
          name: `${fileName(item.file)}-水印.pdf`
        };
      }}
      preview={item && (
        <PagePreview
          active={active}
          key={item.id}
          item={item}
          rotation={job}
          decorate={decorate}
          controls={preview => {
            return (
              <WatermarkFields
                active={active}
                busy={job.busy}
                preview={preview}
                mark={mark}
                onChange={value => {
                  setMark(value);
                  job.reset();
                }} />
            );
          }} />
      )} />
  );
}
