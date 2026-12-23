import {
  useState
} from "react";

import {
  ScanText
} from "lucide-react";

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
  TextResult
} from "./components";

export default function PdfText({
  active
}: { active: boolean }): React.JSX.Element {
  const [
    text,
    setText
  ] = useState("");

  const job = usePdfJob("pdf", () => {
    setText("");
  });

  const {
    items, options
  } = job;

  return (
    <PdfWorkspace
      active={active}
      job={job}
      title={t("tools:pdf-text")}
      hint={t("pdf-text:pagesWithoutATextLayerUseLocalOCR")}
      action={t("pdf-text:extractText")}
      icon={<ScanText />}
      sidebar={false}
      ocr
      convert={async task => {
        const pages = await readSelection(items[0], options, task);

        task.signal.throwIfAborted();
        const result = pages.map(page => {
          return page.rows.map(row => {
            return row.join("\t");
          }).join("\n");
        }).join("\n\n");

        if (result.trim()) {
          window.deskHub.toolCompleted();
        }

        setText(result);
        task.progress("已提取文字");

        return undefined;
      }}>
      <TextResult
        key={items[0]?.id}
        items={items}
        busy={job.busy}
        text={text}
        setText={setText}
        setError={job.setError} />
    </PdfWorkspace>
  );
}
