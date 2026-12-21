import {
  useState
} from "react";

import {
  Segments
} from "@/shared/components";
import {
  toolNames
} from "@/shared/contracts/tools";
import {
  PdfWorkspace
} from "@/shared/pdf/components";
import {
  usePdfJob
} from "@/shared/pdf/hooks";
import {
  buildPdf
} from "@/shared/pdf/services";
import {
  fileName
} from "@/shared/pdf/utils";

import addImage from "./services/addImage";

const pageSizes = [
  {
    value: "a4",
    label: "A4 居中留白"
  },
  {
    value: "image",
    label: "跟随原图比例"
  }
];

export default function ImagesPdf({
  active
}: { active: boolean }): React.JSX.Element {
  const job = usePdfJob("images");

  const [
    a4,
    setA4
  ] = useState(true);

  return (
    <PdfWorkspace
      active={active}
      job={job}
      title={toolNames["images-pdf"]}
      hint="每张图片独占一页。用列表箭头调整顺序，页面方向自动匹配图片。"
      action="生成 PDF"
      convert={async task => {
        const bytes = await buildPdf(job.items, task, (pdf, file) => {
          return addImage(pdf, file, a4);
        });

        return {
          bytes,
          name: `${fileName(job.items[0].file)}-图片.pdf`
        };
      }}>
      <Segments
        label="页面尺寸"
        disabled={job.busy}
        value={a4 ? "a4" : "image"}
        options={pageSizes}
        onChange={value => {
          setA4(value === "a4");
          job.reset();
        }} />
    </PdfWorkspace>
  );
}
