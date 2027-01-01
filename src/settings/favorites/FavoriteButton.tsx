/**
 * 工具管理与快速搜索共用的星标按钮。
 */
import {
  Star
} from "lucide-react";

import t from "@/i18";
import type {
  TToolId
} from "@/shared/contracts/tools";

interface IProps {
  id: TToolId;
  favorite: boolean;
  className: string;
  onClick: () => void;
}

/**
 * 展示收藏状态，点击只切换星标，不打开或启停工具。
 * @param props 工具编号、收藏状态、样式和操作回调。
 * @returns 可由键盘独立操作的星标按钮。
 */
export default function FavoriteButton(props: IProps): React.JSX.Element {
  const {
    id, favorite, className, onClick
  } = props;

  const label = t(favorite ? "common:unfavoriteTool" : "common:favoriteTool", {
    value1: t(`tools:${id}`)
  });

  return (
    <button
      type="button"
      data-star
      className={className}
      title={label}
      aria-label={label}
      aria-pressed={favorite}
      onClick={onClick}>
      <Star
        size={16}
        fill={favorite ? "currentColor" : "none"}
        aria-hidden />
    </button>
  );
}
