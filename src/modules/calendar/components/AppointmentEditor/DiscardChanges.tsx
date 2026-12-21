interface IProps {
  leave: () => void;
  cancel: () => void;
}

export default function DiscardChanges({
  leave, cancel
}: IProps): React.JSX.Element {
  return (
    <footer>
      <span role="alert">放弃未保存的更改？</span>

      <button
        type="button"
        autoFocus
        className="btn"
        onClick={leave}>
        继续编辑
      </button>

      <button
        type="button"
        className="btn danger"
        onClick={cancel}>
        放弃更改
      </button>
    </footer>
  );
}
