/**
 * 在首页入口下展示可排序的收藏，底部固定搜索和设置。
 */
import {
  useRef
} from "react";

import {
  Plus
} from "lucide-react";

import t from "@/i18";
import {
  reorderFavorites,
  useFavoriteDrag
} from "@/settings/favorites";

import type ISidebarProps from "./ISidebarPropsSidebar";
import icons from "../../../registry/icons";
import useSearchShortcut from "../../hooks/useSearchShortcut";
import Brand from "../Brand/Brand";
import ToolSearch from "../ToolSearch/ToolSearch";
import SidebarFooter from "./SidebarFooter";
import moveFavoriteFocus from "./moveFavoriteFocus";
import SidebarError from "./SidebarError";
import sidebarState from "./sidebarState";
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
    visible, favoriteState, page, navigate,
    alternateSearch, update, expanded, setExpanded
  } = props;

  const ref = useRef<HTMLElement>(null);

  const {
    favorites, error, change, dismissError
  } = favoriteState;

  const {
    home, shortcuts, searchCurrent
  } = sidebarState(visible, favorites, page);

  const focus = useSidebarFocus(ref, expanded, page, favorites);

  const drag = useFavoriteDrag(shortcuts, (source, target) => {
    return change(reorderFavorites(favorites, visible, source, target));
  });

  /**
   * 打开搜索前记住触发位置，主动关闭时将焦点还给原控件。
   * @returns {void} 无返回值。
   */
  function toggle(): void {
    const updateFocus = expanded ? focus.restore : focus.remember;

    updateFocus();
    setExpanded(!expanded);
  }

  /**
   * 所有工具停用时，添加收藏与管理入口均直接定位到全量列表。
   * @returns {void} 无返回值。
   */
  function manageTools(): void {
    navigate("settings", "tools");
  }

  const shortcut = useSearchShortcut(toggle, alternateSearch);

  return (
    <aside
      ref={ref}
      id="sidebar"
      className={`${styles.sidebar} ${tooltip.tips}`}
      aria-label={t("common:toolNavigation")}
      data-expanded={expanded}
      data-mac={window.deskHub.mac}>
      <Brand onHome={home ? () => {
        navigate(home);
      } : undefined} />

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
            aria-haspopup={home ? "dialog" : undefined}
            aria-expanded={home ? expanded : undefined}
            aria-controls={home && expanded ? "tool-library" : undefined}
            onClick={home ? toggle : manageTools}>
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
        shortcut={shortcut}
        searchCurrent={searchCurrent}
        expanded={expanded}
        toggle={toggle}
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
          shortcut={shortcut.label}
          change={change}
          select={navigate}
          settings={manageTools}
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
