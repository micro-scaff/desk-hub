import t from "@/i18";
import type {
  IImportPreview,
  TTransferKey
} from "@/shared/contracts/transfer";

import transferLabel from "./transferLabel";

interface IProps {
  item: IImportPreview["items"][number];
  enabled: boolean;
  applying: boolean;
  selected: boolean;
  toggle: (key: TTransferKey) => void;
}

/**
 * 展示单类数据的变更与待补齐图片，缺失或无变化的类别不可选择。
 * @param props 单个存档类别的预览信息。
 * @param props.item 该类别的数据变更统计。
 * @param props.enabled 是否允许导入该类别。
 * @param props.applying 是否正在提交所选数据。
 * @param props.selected 当前类别是否勾选。
 * @param props.toggle 切换该类别勾选状态的回调。
 * @returns 导入预览表格中的一行。
 */
export default function ImportRow({
  item, enabled, applying, selected, toggle
}: IProps): React.JSX.Element {
  const {
    key, total, added, updated, missing, images
  } = item;

  return (
    <tr data-enabled={enabled && !applying}>
      <th scope="row">
        <label>
          <input
            type="checkbox"
            disabled={!enabled || applying}
            checked={selected}
            onChange={() => {
              toggle(key);
            }} />

          {transferLabel(key)}
          {missing && `（${t("common:worksheetNotIncluded")}）`}

          {images && `（${t("common:imagesToRestore", {
            value1: String(images)
          })}）`}
        </label>
      </th>

      <td>
        {total}
      </td>

      <td>
        {added}
      </td>

      <td>
        {updated}
      </td>

      <td>
        {total - added - updated}
      </td>
    </tr>
  );
}
