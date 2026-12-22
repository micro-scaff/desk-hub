import type {
  JSX
} from "react";

import {
  RotateCcw,
  SlidersHorizontal
} from "lucide-react";

import t from "@/i18";
import {
  Select
} from "@/shared/components";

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

const digits = Array.from({
  length: 9
}, (_value, index) => {
  return {
    value: String(index + 1),
    label: t("rename:digits", {
      value1: String(index + 1)
    })
  };
});

const fields = [
  [
    "base",
    t("rename:unifiedName"),
    t("rename:keepName")
  ],
  [
    "find",
    t("rename:find"),
    t("rename:originalText")
  ],
  [
    "replacement",
    t("rename:replaceWith"),
    t("rename:removeMatchingText")
  ],
  [
    "prefix",
    t("rename:prefix"),
    t("rename:prefixExample")
  ],
  [
    "suffix",
    t("rename:suffix"),
    t("rename:suffixExample")
  ]
] as const;

export default function RenameRules({
  rule, busy, reset, update
}: IProps): JSX.Element {
  return (
    <fieldset
      className={styles.grid}
      disabled={busy}
      aria-label={t("rename:namingRules")}>
      <div className={styles.top}>
        <SlidersHorizontal
          size={16}
          aria-hidden />

        <h2>
          {t("rename:namingRules")}
        </h2>

        <button
          onClick={reset}
          disabled={!reset}>
          <RotateCcw
            size={14}
            aria-hidden />

          {t("rename:resetRules")}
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
              placeholder={disabled ? t("rename:disabledWhenUsingAUnifiedName") : placeholder}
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

          <span>
            {t("rename:appendSequenceNumber")}
          </span>
        </label>

        <div>
          <span>
            {t("rename:from")}
          </span>

          <input
            aria-label={t("rename:startingNumber")}
            title={t("rename:startingNumber")}
            disabled={!rule.numbered}
            value={rule.start}
            maxLength={9}
            aria-invalid={rule.numbered && !(/^\d{1,9}$/u).test(rule.start)}
            placeholder={t("rename:startingNumber")}
            inputMode="numeric"
            onChange={event => {
              return update({
                ...rule,
                start: event.target.value
              });
            }} />

          <Select
            label={t("rename:numberOfDigits")}
            disabled={busy || !rule.numbered}
            value={rule.digits}
            options={digits}
            onChange={value => {
              update({
                ...rule,
                digits: value
              });
            }} />
        </div>
      </div>
    </fieldset>
  );
}
