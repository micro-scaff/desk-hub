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

import t from "@/i18";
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
          {t("common:importText")}
        </button>

        <button
          type="button"
          className="btn"
          disabled={busy || !output}
          onClick={() => {
            return void act("save");
          }}>
          <Download aria-hidden />
          {t("common:saveResult")}
        </button>

        <button
          type="button"
          className="btn primary"
          disabled={busy || !output}
          onClick={() => {
            return void act("copy");
          }}>
          <Copy aria-hidden />
          {t("common:copyResult")}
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
          title={t("common:originalText")}
          value={input}
          placeholder={placeholder ?? "输入、粘贴文字或拖入文本文件"}
          disabled={busy}
          onFiles={importFiles}
          onChange={update}
          clear={clear}
          undo={undo} />

        <TextPanel
          title={t("common:result")}
          value={output}
          placeholder={input ? (emptyHint ?? "当前规则下没有结果") : t("common:resultsAppearHereAsYouEnterText")} />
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

          {error || message || (input ? summary : t("common:supportsTXTCSVAndTSVUpTo5"))}
        </span>

        <span>
          <LockKeyhole
            size={14}
            aria-hidden />

          {t("common:processedLocallyOnly")}
        </span>
      </footer>
    </section>
  );
}
