/**
 * 提供搜索结果中相互独立的打开工具和收藏按钮。
 */
import t from "@/i18";
import FavoriteButton from "@/settings/favorites/FavoriteButton";
import type {
  TToolId
} from "@/shared/contracts/tools";

import type ISearchProps from "./ISearchPropsToolSearch";
import icons from "../../../registry/icons";
import styles from "./Matches.module.css";

interface IProps {
  id: TToolId;
  active: boolean;
  favorite: boolean;
  select: ISearchProps["select"];
  edit: (id: TToolId) => void;
}

/**
 * 显示工具图标、名称和星标状态。
 * @param props 当前工具、收藏状态和导航回调。
 * @returns 可打开和收藏的工具行。
 */
export default function ToolRow(props: IProps): React.JSX.Element {
  const {
    id, active, favorite, select, edit
  } = props;

  const name = t(`tools:${id}`);

  const Icon = icons[id];

  return (
    <div
      className={styles.row}
      data-row
      data-current={active}>
      <button
        data-open
        className={styles.open}
        aria-current={active ? "page" : undefined}
        onClick={() => {
          return select(id);
        }}>
        <Icon
          size={17}
          aria-hidden />

        {name}
      </button>

      <FavoriteButton
        id={id}
        favorite={favorite}
        className={styles.star}
        onClick={() => {
          return edit(id);
        }} />
    </div>
  );
}
