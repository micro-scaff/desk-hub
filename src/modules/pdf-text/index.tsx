import {
  useState
} from "react";

import {
  ScanText
} from "lucide-react";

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
      title={toolNames["pdf-text"]}
      hint="没有文字层的页面将使用本地 OCR 识别。"
      action="提取文字"
      icon={<ScanText />}
      sidebar={false}
      ocr
      convert={async task => {
        const pages = await readSelection(items[0], options, task);

        task.signal.throwIfAborted();
        setText(pages.map(page => {
          return page.rows.map(row => {
            return row.join("\t");
          }).join("\n");
        }).join("\n\n"));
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
