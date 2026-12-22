import t from "@/i18";

interface IProps {
  close: () => void;
  save: () => void;
}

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
