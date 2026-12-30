import type {
  JSX
} from "react";

import t from "@/i18";
import {
  Segments
} from "@/shared/components";
import type {
  TToolId
} from "@/shared/contracts/tools";
import useDocumentMode from "@/shared/hooks/useDocumentMode";

import {
  useOfficeJob
} from "../../hooks";
import {
  imageOutput,
  pdfOutput
} from "../../services";
import type {
  IOfficeOutput,
  TOfficeSource
} from "../../types";
import OfficeWorkspace from "../OfficeWorkspace/OfficeWorkspace";
import styles from "./OfficeConverter.module.css";

interface IConverterProps {
  active: boolean;
  tool: TToolId;
  source: Exclude<TOfficeSource, "PDF">;
  hint: string;
  modes: readonly IOfficeOutput["kind"][];
}

/**
 * 使用同一个文档队列切换输出格式，保留排版结果、预览页和页码范围。
 * @param props 工具编号、源格式及按默认优先级排列的导出格式。
 * @returns 带导出格式切换控件的文档工作区。
 */
export default function OfficeConverter(props: IConverterProps): JSX.Element {
  const {
    active, tool, source, hint, modes
  } = props;

  const [
    mode,
    setMode
  ] = useDocumentMode(tool, modes);

  const job = useOfficeJob(source, mode === "pdf" ? pdfOutput : imageOutput);

  const options = modes.map(value => {
    return {
      value,
      label: t(value === "pdf" ? "common:toPdf" : "common:toImages")
    };
  });

  return (
    <OfficeWorkspace
      active={active}
      title={t(`tools:${tool}`)}
      hint={hint}
      job={job}
      headerExtra={(
        <Segments
          className={styles.formats}
          label={t("common:outputFormat")}
          hideLabel
          disabled={job.busy}
          options={options}
          value={mode}
          onChange={next => {
            job.reset();
            setMode(next);
          }} />
      )} />
  );
}
