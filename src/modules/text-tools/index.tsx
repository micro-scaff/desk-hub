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

import {
  toolNames
} from "@/shared/contracts/tools";

import {
  useTextActions
} from "./hooks";
import {
  TextPanel,
  TextOptions
} from "./components";
import {
  textTools,
  cleanText,
  checkIds,
  maskFields,
  extractFields
} from "./services";
import type {
  TTextMode
} from "./types";
import styles from "./page.module.css";

const processText = {
  "text-clean": cleanText,
  "text-extract": extractFields,
  "text-mask": maskFields,
  "id-check": checkIds
};

export default function TextTools({
  mode
}: { mode: TTextMode }): JSX.Element {
  const {
    options, defaults, hint
  } = textTools[mode];

  const title = toolNames[mode];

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
    output, summary
  } = useMemo(() => {
    return processText[mode](input, selected);
  }, [
    mode,
    input,
    selected
  ]);

  const {
    busy, message, error, update, clear, undo, resetStatus, act
  } = useTextActions(title, output, input, setInput);

  const empty = mode === "id-check" && selected.has("onlyErrors") && input.trim()
    ? "没有需要列出的异常号码"
    : "当前规则下没有结果";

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
            const file = event.currentTarget.files?.[0];

            event.currentTarget.value = "";

            if (file) {
              void act(file);
            }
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
          placeholder={mode === "id-check" ? "粘贴身份证号码，每行一个" : "输入、粘贴文字或导入文本文件"}
          disabled={busy}
          onChange={update}
          clear={clear}
          undo={undo} />

        <TextPanel
          title="处理结果"
          value={output}
          placeholder={input ? empty : "输入原文后，这里会实时显示结果"} />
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
