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
  FileText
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
    busy, message, setMessage, act
  } = useTextActions(title, output, setInput);

  function update(value: string): void {
    setMessage("");
    setInput(value);
  }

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
          <FileText />
          导入文本
        </button>

        <button
          type="button"
          className="btn"
          disabled={busy || !output}
          onClick={() => {
            return void act("save");
          }}>
          <Download />
          保存结果
        </button>

        <button
          type="button"
          className="btn primary"
          disabled={busy || !output}
          onClick={() => {
            return void act("copy");
          }}>
          <Copy />
          复制结果
        </button>
      </header>

      <p className={styles.hint}>
        {hint}
      </p>

      <TextOptions
        options={options}
        selected={selected}
        onChange={next => {
          setSelected(next);
          setMessage("");
        }} />

      <div className={styles.panes}>
        <TextPanel
          title="原文"
          value={input}
          placeholder={mode === "id-check" ? "粘贴身份证号码，每行一个" : "输入、粘贴文字或导入文本文件"}
          disabled={busy}
          onChange={update}
          extra={(
            <button
              type="button"
              disabled={!input || busy}
              onClick={() => {
                return update("");
              }}>
              清空
            </button>
          )} />

        <TextPanel
          title="处理结果"
          value={output}
          placeholder={input ? "当前规则下没有结果" : "处理结果会实时显示在这里"} />
      </div>

      <footer
        className={styles.foot}
        role="status">
        {message || (input ? summary : "内容仅在本机处理")}
      </footer>
    </section>
  );
}
