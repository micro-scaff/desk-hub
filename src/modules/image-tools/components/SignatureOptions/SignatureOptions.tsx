import type {
  ReactElement
} from "react";

import type {
  IFilterProps
} from "../../types";

export default function SignatureOptions({
  options, update
}: IFilterProps): ReactElement {
  return (
    <>
      <h2>提取笔迹</h2>

      <label>
        {`提取阈值 · ${options.threshold}`}

        <input
          type="range"
          min={30}
          max={255}
          value={options.threshold}
          onChange={event => {
            update({
              ...options,
              threshold: event.target.valueAsNumber
            });
          }} />
      </label>

      <p>笔画太淡时调高阈值，背景有杂点时调低阈值。</p>

      <label>
        <span>笔迹颜色</span>

        <select
          value={options.ink}
          onChange={event => {
            update({
              ...options,
              ink: event.target.value
            });
          }}>
          <option value="">保留原色</option>
          <option value="#101010">黑色</option>
          <option value="#113c91">蓝色</option>
        </select>
      </label>

      <label>
        <input
          type="checkbox"
          checked={options.trim}
          onChange={event => {
            update({
              ...options,
              trim: event.target.checked
            });
          }} />

        <span>自动裁去周围空白</span>
      </label>

      <p>棋盘格表示透明区域，导出为透明 PNG。</p>
    </>
  );
}
