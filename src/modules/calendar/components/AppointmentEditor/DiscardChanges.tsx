import t from "@/i18";

interface IProps {
  leave: () => void;
  cancel: () => void;
}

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
