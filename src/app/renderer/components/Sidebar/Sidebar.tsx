import {
  useRef
} from "react";

import {
  LayoutGrid,
  Plus
} from "lucide-react";

import t from "@/i18";

import type ISidebarProps from "./ISidebarPropsSidebar";
import icons from "../../../registry/icons";
import useSearchShortcut from "../../hooks/useSearchShortcut";
import useFavoriteDrag from "../../hooks/useFavoriteDrag";
import reorderFavorites from "../../hooks/reorderFavorites";
import Brand from "../Brand/Brand";
import ToolSearch from "../ToolSearch/ToolSearch";
import SidebarFooter from "./SidebarFooter";
import moveFavoriteFocus from "./moveFavoriteFocus";
import SidebarError from "./SidebarError";
import sidebarState from "./sidebarState";
import useFavorites from "./useFavorites";
import useSidebarFocus from "./useSidebarFocus";
import styles from "./Sidebar.module.css";
import tooltip from "./Tooltip.module.css";

/**
 * 组合首页入口、工具搜索、收藏和设置导航。
 * @param props 侧栏配置和交互回调。
 * @returns 主窗口侧栏。
 */
export default function Sidebar(props: ISidebarProps): React.JSX.Element {
  const {
    visible, prefs, page, navigate, onReplay,
    alternateSearch, update, expanded, setExpanded
  } = props;

  const ref = useRef<HTMLElement>(null);

  const {
    favorites, error, change, dismissError
  } = useFavorites(prefs.favorites);

  const {
    home, shortcuts, allCurrent
  } = sidebarState(visible, favorites, page);

  const focus = useSidebarFocus(ref, expanded, page, favorites);

  const drag = useFavoriteDrag(shortcuts, (source, target) => {
    return change(reorderFavorites(favorites, visible, source, target));
  });

  function toggle(): void {
    const updateFocus = expanded ? focus.restore : focus.remember;

    updateFocus();
    setExpanded(!expanded);
  }

  const {
    label, keys
  } = useSearchShortcut(toggle, alternateSearch);

  return (
    <aside
      ref={ref}
      id="sidebar"
      className={`${styles.sidebar} ${tooltip.tips}`}
      aria-label={t("common:toolNavigation")}
      data-expanded={expanded}
      data-mac={window.deskHub.mac}>
      <Brand
        home={home}
        page={page}
        navigate={navigate}
        onReplay={onReplay} />

      <button
        type="button"
        className={styles.all}
        aria-label={t("common:allTools")}
        data-tip={t("common:allTools2", {
          value1: String(label)
        })}
        aria-haspopup="dialog"
        aria-expanded={expanded}
        aria-controls={expanded ? "tool-library" : undefined}
        aria-current={allCurrent ? "location" : undefined}
        aria-keyshortcuts={keys}
        onClick={toggle}>
        <LayoutGrid
          size={21}
          strokeWidth={1.8}
          aria-hidden />

        <span className={styles.shortName}>
          {t("common:all")}
        </span>

        <span className={styles.name}>
          {t("common:allTools")}
        </span>
      </button>

      <span className={styles.divider}>
        <span className={styles.name}>
          {t("common:myFavorites")}
        </span>
      </span>

      <nav
        aria-label={t("common:favoriteTools")}
        onKeyDown={moveFavoriteFocus}>
        {shortcuts.map(id => {
          const Icon = icons[id];

          return (
            <button
              type="button"
              key={id}
              {...drag(id)}
              aria-label={t(`tools:${id}`)}
              data-tip={t(`tools:${id}`)}
              data-tool={id}
              aria-current={id === page ? "page" : undefined}
              onClick={() => {
                return navigate(id);
              }}>
              <Icon
                size={21}
                strokeWidth={1.8}
                aria-hidden />

              <span
                className={styles.name}
                title={t(`tools:${id}`)}>
                {t(`tools:${id}`)}
              </span>
            </button>
          );
        })}

        {shortcuts.length === 0 && (
          <button
            type="button"
            className={styles.add}
            aria-label={t("common:addFavorite")}
            data-tip={t("common:addFavorite")}
            aria-haspopup="dialog"
            aria-expanded={expanded}
            onClick={toggle}>
            <Plus
              size={19}
              aria-hidden />

            <span className={styles.name}>
              {t("common:addFavorite")}
            </span>
          </button>
        )}
      </nav>

      <SidebarFooter
        update={update}
        current={page === "settings"}
        open={() => {
          return navigate("settings");
        }} />

      {expanded && (
        <ToolSearch
          visible={visible}
          favorites={favorites}
          page={page}
          shortcut={label}
          change={change}
          select={navigate}
          settings={() => {
            navigate("settings", "tools");
          }}
          close={toggle}
          error={error} />
      )}

      {error && !expanded && (
        <SidebarError
          error={error}
          dismiss={dismissError} />
      )}
    </aside>
  );
}
