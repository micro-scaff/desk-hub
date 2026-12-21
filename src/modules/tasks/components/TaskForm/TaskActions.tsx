import type {
  JSX
} from "react";

import {
  Check,
  Plus
} from "lucide-react";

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
        <span role="alert">放弃未保存的更改？</span>

        <button
          type="button"
          className="btn"
          autoFocus
          onClick={leave}>
          继续编辑
        </button>

        <button
          type="button"
          className="btn danger"
          onClick={cancel}>
          放弃更改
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
          取消
        </button>
      )}

      <button
        className="btn primary"
        type="submit"
        disabled={disabled}>
        {cancel ? <Check aria-hidden /> : <Plus aria-hidden />}
        {cancel ? "保存" : "添加"}
      </button>
    </>
  );
}
