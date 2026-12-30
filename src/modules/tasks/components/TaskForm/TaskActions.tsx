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

/**
 * 提供待办提交和取消操作，退出未保存的表单时提示确认。
 * @param props 表单状态与退出操作。
 * @param props.disabled 是否禁止提交。
 * @param props.locked 是否禁止退出编辑。
 * @param props.discard 是否正在确认放弃修改。
 * @param props.leave 切换退出确认状态。
 * @param props.cancel 确认放弃时退出编辑，新建时可省略。
 * @returns 待办操作栏或放弃修改确认栏。
 */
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
