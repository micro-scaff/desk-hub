import type {
  ReactElement
} from "react";

interface IProps {
  purpose: string;
  update: (value: string) => void;
}

export default function CardOptions({
  purpose, update
}: IProps): ReactElement {
  return (
    <>
      <h2>正反面排版</h2>
      <p>两张照片按顺序排在一张 A4 纸上。请先裁去证件外的背景，避免打印后尺寸偏小。</p>

      <label>
        <span>用途水印（可选）</span>

        <input
          type="text"
          maxLength={32}
          value={purpose}
          placeholder="例如「仅用于入职登记」"
          onChange={event => {
            update(event.target.value);
          }} />
      </label>

      <p>卡片框为 85.6 × 54 mm，等比适应。打印 PDF 时请选择实际大小。</p>
    </>
  );
}
