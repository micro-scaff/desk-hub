import {
  useRef
} from "react";

import {
  LayoutGrid,
  Plus
} from "lucide-react";

import type {
  ISettings
} from "@/settings/schema";
import {
  toolNames
} from "@/shared/contracts/tools";
import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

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

interface ISidebarProps {
  visible: TToolId[];
  prefs: ISettings;
  alternateSearch: boolean;
  update: boolean;
  page: TPage;
  navigate: (page: TPage, section?: "tools") => void;
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
}

export default function Sidebar({
  visible,
  prefs,
  page,
  navigate,
  alternateSearch,
  update,
  expanded,
  setExpanded
}: ISidebarProps): React.JSX.Element {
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
      aria-label="工具导航"
      data-expanded={expanded}
      data-mac={window.deskHub.mac}>
      <Brand onHome={home ? () => {
        return navigate(home);
      } : undefined} />

      <button
        type="button"
        className={styles.all}
        aria-label="全部工具"
        data-tip={`全部工具  ${label}`}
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

        <span className={styles.shortName}>全部</span>
        <span className={styles.name}>全部工具</span>
      </button>

      <span className={styles.divider}>
        <span className={styles.name}>我的收藏</span>
      </span>

      <nav
        aria-label="收藏的工具"
        onKeyDown={moveFavoriteFocus}>
        {shortcuts.map(id => {
          const Icon = icons[id];

          return (
            <button
              type="button"
              key={id}
              {...drag(id)}
              aria-label={toolNames[id]}
              data-tip={toolNames[id]}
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
                title={toolNames[id]}>
                {toolNames[id]}
              </span>
            </button>
          );
        })}

        {shortcuts.length === 0 && (
          <button
            type="button"
            className={styles.add}
            aria-label="添加收藏"
            data-tip="添加收藏"
            aria-haspopup="dialog"
            aria-expanded={expanded}
            onClick={toggle}>
            <Plus
              size={19}
              aria-hidden />

            <span className={styles.name}>添加收藏</span>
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
