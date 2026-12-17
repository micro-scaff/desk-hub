import type {
  JSX
} from "react";

import {
  RotateCcw,
  SlidersHorizontal
} from "lucide-react";

import type {
  IRenameRule
} from "../../types";
import styles from "./RenameRules.module.css";

interface IProps {
  rule: IRenameRule;
  busy: boolean;
  reset?: () => void;
  update: (rule: IRenameRule) => void;
}

const fields = [
  [
    "base",
    "统一名称",
    "留空保留原名"
  ],
  [
    "find",
    "查找",
    "原名中的文字"
  ],
  [
    "replacement",
    "替换为",
    "留空则删除匹配文字"
  ],
  [
    "prefix",
    "前缀",
    "例如 行政部_"
  ],
  [
    "suffix",
    "后缀",
    "例如 _归档"
  ]
] as const;

export default function RenameRules({
  rule, busy, reset, update
}: IProps): JSX.Element {
  return (
    <fieldset
      className={styles.grid}
      disabled={busy}
      aria-label="命名规则">
      <div className={styles.top}>
        <SlidersHorizontal
          size={16}
          aria-hidden />

        <h2>命名规则</h2>

        <button
          onClick={reset}
          disabled={!reset}>
          <RotateCcw
            size={14}
            aria-hidden />
          重置规则
        </button>
      </div>

      {fields.map(([
        key,
        label,
        placeholder
      ]) => {
        const disabled = (key === "find" || key === "replacement") && Boolean(rule.base);

        return (
          <label key={key}>
            {label}

            <input
              disabled={disabled}
              placeholder={disabled ? "使用统一名称时停用" : placeholder}
              maxLength={255}
              value={rule[key]}
              onChange={event => {
                return update({
                  ...rule,
                  [key]: event.target.value
                });
              }} />
          </label>
        );
      })}

      <div className={styles.sequence}>
        <label>
          <input
            type="checkbox"
            checked={rule.numbered}
            onChange={event => {
              return update({
                ...rule,
                numbered: event.target.checked
              });
            }} />

          <span>末尾追加序号</span>
        </label>

        <div>
          <span>从</span>

          <input
            aria-label="起始序号"
            title="起始序号"
            disabled={!rule.numbered}
            value={rule.start}
            maxLength={9}
            aria-invalid={rule.numbered && !(/^\d{1,9}$/u).test(rule.start)}
            placeholder="起始序号"
            inputMode="numeric"
            onChange={event => {
              return update({
                ...rule,
                start: event.target.value
              });
            }} />

          <select
            aria-label="序号位数"
            title="序号位数"
            disabled={!rule.numbered}
            value={rule.digits}
            onChange={event => {
              return update({
                ...rule,
                digits: event.target.value
              });
            }}>
            {Array.from({
              length: 9
            }, (_value, index) => {
              const digits = index + 1;

              return (
                <option
                  key={digits}
                  value={digits}>
                  {`${digits} 位`}
                </option>
              );
            })}
          </select>
        </div>
      </div>
    </fieldset>
  );
}
