import t from "@/i18";

interface IProps {
  close: () => void;
  save: () => void;
}

/**
 * 在暂存可编辑副本前说明保留期限并请求确认。
 * @param props 副本确认操作。
 * @param props.close 取消并关闭提示的回调。
 * @param props.save 确认保存副本的回调。
 * @returns 保存副本的说明与操作按钮。
 */
export default function ConfirmDraft({
  close, save
}: IProps): React.JSX.Element {
  return (
    <>
      <p>
        {t("common:copiesAreRemovedWhenDeskHubExitsTheyRetain")}
      </p>

      <footer>
        <button
          className="btn"
          onClick={close}>
          {t("common:cancel")}
        </button>

        <button
          className="btn primary"
          onClick={save}>
          {t("common:saveCopy")}
        </button>
      </footer>
    </>
  );
}
