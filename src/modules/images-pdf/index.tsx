import {
  useState
} from "react";

import t from "@/i18";
import {
  Segments
} from "@/shared/components";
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
    label: t("images-pdf:a4CenteredWithMargins")
  },
  {
    value: "image",
    label: t("images-pdf:matchSourceAspectRatio")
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
      title={t("tools:images-pdf")}
      hint={t("images-pdf:eachImageOccupiesOnePageUseTheArrows")}
      action={t("images-pdf:createPDF")}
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
        label={t("images-pdf:pageSize")}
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
