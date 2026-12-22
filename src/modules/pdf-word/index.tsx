import t from "@/i18";
import {
  PdfWorkspace
} from "@/shared/pdf/components";
import {
  usePdfJob
} from "@/shared/pdf/hooks";
import {
  readSelection
} from "@/shared/pdf/services";
import {
  fileName
} from "@/shared/pdf/utils";

export default function PdfWord({
  active
}: { active: boolean }): React.JSX.Element {
  const job = usePdfJob();

  const {
    items, options
  } = job;

  return (
    <PdfWorkspace
      active={active}
      job={job}
      title={t("tools:pdf-word")}
      hint={t("pdf-word:createEditableDOCXParagraphsInReadingOrderComplex")}
      action={t("pdf-word:exportWord")}
      ocr
      convert={async task => {
        const pages = await readSelection(items[0], options, task);

        const {
          default: writeWord
        } = await import("./services/writeWord");

        task.signal.throwIfAborted();

        return {
          bytes: await writeWord(pages),
          name: `${fileName(items[0].file)}.docx`
        };
      }} />
  );
}
