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
      title={toolNames["pdf-word"]}
      hint="按阅读顺序生成可编辑的 DOCX 段落。复杂版面、图表和批注不会原样保留。"
      action="导出 Word"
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
