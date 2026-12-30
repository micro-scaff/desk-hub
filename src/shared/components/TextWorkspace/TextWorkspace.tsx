import {
  useMemo,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";
import {
  useTranslation
} from "react-i18next";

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

/**
 * 每个工具独立保留输入与选项，共用双栏编辑、导入、撤销及导出流程。
 * @param props 工具文案、规则和处理函数。
 * @returns 文本处理工作区。
 */
export default function TextWorkspace(props: IProps): JSX.Element {
  const {
    title, options, defaults, hint, placeholder, exclusive, processText
  } = props;

  const {
    t
  } = useTranslation("common", {
    bindI18nStore: "added removed"
  });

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
    output, summary, resultPlaceholder
  } = useMemo(() => {
    const result = processText(input, selected);

    return {
      ...result,
      resultPlaceholder: input ? (result.emptyHint ?? t("common:noTextResults")) : t("common:resultsAppearHereAsYouEnterText")
    };
  }, [
    t,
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
          placeholder={placeholder ?? t("common:typeOrDropText")}
          disabled={busy}
          onFiles={importFiles}
          onChange={update}
          clear={clear}
          undo={undo} />

        <TextPanel
          title={t("common:result")}
          value={output}
          placeholder={resultPlaceholder} />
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
