interface IProps {
  close: () => void;
  save: () => void;
}

export default function ConfirmDraft({
  close, save
}: IProps): React.JSX.Element {
  return (
    <>
      <p>退出 DeskHub 时会清除副本。副本保留选区底图和相交的完整标注，可能包含被遮挡的信息和选区外的标注内容。</p>

      <footer>
        <button
          className="btn"
          onClick={close}>
          取消
        </button>

        <button
          className="btn primary"
          onClick={save}>
          保存副本
        </button>
      </footer>
    </>
  );
}
