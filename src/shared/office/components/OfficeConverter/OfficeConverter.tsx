import type {
  JSX
} from "react";

import {
  Segments
} from "@/shared/components";

import {
  useOfficeJob
} from "../../hooks";
import type {
  IOfficeOutput,
  TOfficeSource
} from "../../types";
import OfficeWorkspace from "../OfficeWorkspace/OfficeWorkspace";
import styles from "./OfficeConverter.module.css";

interface IConverterProps<T extends string> {
  active: boolean;
  source: Exclude<TOfficeSource, "PDF">;
  title: string;
  hint: string;
  label: string;
  modes: readonly T[];
  formats: Record<T, {
    label: string;
    output: IOfficeOutput;
  }>;
  value: T;
  onChange: (mode: T) => void;
}

/**
 * 在同一个文档队列上切换输出格式，保留排版结果、预览页和各文档的页码范围。
 * @param props 工具状态、可选格式和当前导出方式。
 * @returns 带导出格式切换控件的文档工作区。
 */
export default function OfficeConverter<T extends string>(props: IConverterProps<T>): JSX.Element {
  const {
    active, source, title, hint, label, modes, formats, value, onChange
  } = props;

  const {
    output
  } = formats[value];

  const job = useOfficeJob(source, output);

  const options = modes.map(mode => {
    return {
      value: mode,
      label: formats[mode].label
    };
  });

  return (
    <OfficeWorkspace
      active={active}
      source={source}
      title={title}
      hint={hint}
      job={job}
      images={output.kind === "images"}
      headerExtra={(
        <Segments
          className={styles.formats}
          label={label}
          hideLabel
          disabled={job.busy}
          options={options}
          value={value}
          onChange={next => {
            job.reset();
            onChange(next);
          }} />
      )} />
  );
}
