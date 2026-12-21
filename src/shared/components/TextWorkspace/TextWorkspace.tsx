import {
  useMemo,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Copy,
  Download,
  FileInput,
  LockKeyhole,
  CircleAlert,
  CircleCheck
} from "lucide-react";

import useTextActions from "@/shared/hooks/useTextActions";
import type ITextResult from "@/shared/utils/text/ITextResult";

import TextOptions from "./TextOptions/TextOptions";
import TextPanel from "./TextPanel/TextPanel";
import styles from "./TextWorkspace.module.css";

interface IProps {
  title: string;
  options: Record<string, string>;
  defaults: string[];
  hint: string;
  placeholder?: string;
  exclusive?: string[];
  processText: (input: string, selected: ReadonlySet<string>) => ITextResult;
}

/** 每个工具独立保留输入与选项，双栏编辑、导入、撤销及导出流程共用。 */
export default function TextWorkspace({
  title, options, defaults, hint, placeholder, exclusive, processText
}: IProps): JSX.Element {
  const pickerRef = useRef<HTMLInputElement>(null);

  const [
    selected,
    setSelected
  ] = useState(() => {
    return new Set(defaults);
  });

  const [
    input,
    setInput
  ] = useState("");

  const {
    output, summary, emptyHint
  } = useMemo(() => {
    return processText(input, selected);
  }, [
    processText,
    input,
    selected
  ]);

  const {
    busy, message, error, update, clear, undo, resetStatus, act, importFiles
  } = useTextActions(title, output, input, setInput);

  return (
    <section className={styles.page}>
      <header className={styles.actions}>
        <h1>
          {title}
        </h1>

        <input
          type="file"
          hidden
          ref={pickerRef}
          accept=".txt,.csv,.tsv,text/plain"
          onChange={event => {
            importFiles(event.currentTarget.files);
            event.currentTarget.value = "";
          }} />

        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={() => {
            return pickerRef.current?.click();
          }}>
          <FileInput aria-hidden />
          导入文本
        </button>

        <button
          type="button"
          className="btn"
          disabled={busy || !output}
          onClick={() => {
            return void act("save");
          }}>
          <Download aria-hidden />
          保存结果
        </button>

        <button
          type="button"
          className="btn primary"
          disabled={busy || !output}
          onClick={() => {
            return void act("copy");
          }}>
          <Copy aria-hidden />
          复制结果
        </button>
      </header>

      <p className={styles.hint}>
        {hint}
      </p>

      <TextOptions
        options={options}
        exclusive={exclusive}
        defaults={defaults}
        disabled={busy}
        selected={selected}
        onChange={next => {
          setSelected(next);
          resetStatus();
        }} />

      <div className={styles.panes}>
        <TextPanel
          title="原文"
          value={input}
          placeholder={placeholder ?? "输入、粘贴文字或拖入文本文件"}
          disabled={busy}
          onFiles={importFiles}
          onChange={update}
          clear={clear}
          undo={undo} />

        <TextPanel
          title="处理结果"
          value={output}
          placeholder={input ? (emptyHint ?? "当前规则下没有结果") : "输入原文后，这里会实时显示结果"} />
      </div>

      <footer className={styles.foot}>
        <span role={error ? "alert" : "status"}>
          {error ? (
            <CircleAlert
              size={15}
              aria-hidden />
          ) : message && (
            <CircleCheck
              size={15}
              aria-hidden />
          )}

          {error || message || (input ? summary : "支持 TXT、CSV、TSV，每个文件不超过 5 MB")}
        </span>

        <span>
          <LockKeyhole
            size={14}
            aria-hidden />
          仅在本机处理
        </span>
      </footer>
    </section>
  );
}
