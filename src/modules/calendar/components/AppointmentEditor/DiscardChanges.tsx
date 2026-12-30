import t from "@/i18";

interface IProps {
  leave: () => void;
  cancel: () => void;
}

/**
 * 提示日程草稿尚未保存，让用户决定是否放弃修改。
 * @param props 未保存草稿的处理操作。
 * @param props.leave 关闭确认提示并继续编辑。
 * @param props.cancel 丢弃当前修改并退出编辑。
 * @returns 带继续编辑和放弃修改按钮的确认栏。
 */
export default function DiscardChanges({
  leave, cancel
}: IProps): React.JSX.Element {
  return (
    <footer>
      <span role="alert">
        {t("calendar:discardUnsavedChanges")}
      </span>

      <button
        type="button"
        autoFocus
        className="btn"
        onClick={leave}>
        {t("calendar:continueEditing")}
      </button>

      <button
        type="button"
        className="btn danger"
        onClick={cancel}>
        {t("calendar:discardChanges")}
      </button>
    </footer>
  );
}
