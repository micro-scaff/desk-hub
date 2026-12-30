import {
  useState
} from "react";

import RotateAll from "@/shared/components/ImageRotation/RotateAll";
import rotateItems from "@/shared/utils/image/rotateItems";
import t from "@/i18";
import {
  Segments
} from "@/shared/components";
import {
  PdfWorkspace
} from "@/shared/pdf/components";
import {
  buildPdf
} from "@/shared/pdf/services";
import {
  fileName
} from "@/shared/pdf/utils";

import useImageQueue from "./hooks/useImageQueue";
import addImage from "./services/addImage";

/**
 * 将图片按选定的页面尺寸合并成 PDF。
 * @param props 页面状态。
 * @param props.active 当前是否显示此工具。
 * @returns 图片转 PDF 页面。
 */
export default function ImagesPdf({
  active
}: { active: boolean }): React.JSX.Element {
  const pageSizes = [
    {
      value: "a4",
      label: t("images-pdf:a4CenteredWithMargins")
    },
    {
      value: "image",
      label: t("images-pdf:matchSourceAspectRatio")
    }
  ];

  const job = useImageQueue(active);

  const [
    a4,
    setA4
  ] = useState(true);

  return (
    <PdfWorkspace
      active={active}
      job={job}
      title={t("tools:images-pdf")}
      hint={t("images-pdf:eachImageOccupiesOnePageUseTheArrows")}
      action={t("images-pdf:createPDF")}
      convert={async task => {
        const bytes = await buildPdf(job.items, task, (pdf, item) => {
          return addImage(pdf, item.file, a4, item.turns, task.signal);
        });

        return {
          bytes,
          name: `${fileName(job.items[0].file)}-图片.pdf`
        };
      }}>
      <Segments
        label={t("images-pdf:pageSize")}
        disabled={job.busy}
        value={a4 ? "a4" : "image"}
        options={pageSizes}
        onChange={value => {
          setA4(value === "a4");
          job.reset();
        }} />

      {job.items.length > 0 && (
        <RotateAll
          items={job.items}
          disabled={job.busy}
          onRotate={step => {
            job.update(rotateItems(job.items, step));
          }} />
      )}
    </PdfWorkspace>
  );
}
