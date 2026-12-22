import type {
  JSX
} from "react";

import {
  Check,
  Plus
} from "lucide-react";

import t from "@/i18";

import styles from "./TaskForm.module.css";

interface IProps {
  disabled: boolean;
  locked: boolean;
  discard: boolean;
  leave: () => void;
  cancel?: () => void;
}

export default function TaskActions({
  disabled, locked, discard, leave, cancel
}: IProps): JSX.Element {
  if (discard) {
    return (
      <div className={styles.confirm}>
        <span role="alert">
          {t("tasks:discardUnsavedChanges")}
        </span>

        <button
          type="button"
          className="btn"
          autoFocus
          onClick={leave}>
          {t("tasks:continueEditing")}
        </button>

        <button
          type="button"
          className="btn danger"
          onClick={cancel}>
          {t("tasks:discardChanges")}
        </button>
      </div>
    );
  }

  return (
    <>
      {cancel && (
        <button
          className="btn"
          type="button"
          disabled={locked}
          onClick={leave}>
          {t("tasks:cancel")}
        </button>
      )}

      <button
        className="btn primary"
        type="submit"
        disabled={disabled}>
        {cancel ? <Check aria-hidden /> : <Plus aria-hidden />}
        {t((cancel) ? "tasks:save" : "tasks:add")}
      </button>
    </>
  );
}
