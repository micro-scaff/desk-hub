import {
  useRef
} from "react";

import {
  LayoutGrid,
  Plus,
  Settings2
} from "lucide-react";

import {
  toolNames
} from "@/shared/contracts/tools";
import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

import icons from "../../../registry/icons";
import useSearchShortcut from "../../hooks/useSearchShortcut";
import Brand from "../Brand/Brand";
import ToolSearch from "../ToolSearch/ToolSearch";
import SidebarError from "./SidebarError";
import sidebarState from "./sidebarState";
import useFavorites from "./useFavorites";
import useSidebarFocus from "./useSidebarFocus";
import styles from "./Sidebar.module.css";

interface ISidebarProps {
  visible: TToolId[];
  saved: TToolId[];
  alternateSearch: boolean;
  page: TPage;
  navigate: (page: TPage) => void;
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
}

export default function Sidebar({
  visible,
  saved,
  page,
  navigate,
  alternateSearch,
  expanded,
  setExpanded
}: ISidebarProps): React.JSX.Element {
  const ref = useRef<HTMLElement>(null);

  const {
    favorites, error, change, dismissError
  } = useFavorites(saved);

  const {
    home, shortcuts, allCurrent
  } = sidebarState(visible, favorites, page);

  const focus = useSidebarFocus(ref, expanded, page, favorites);

  function toggle(): void {
    if (expanded) {
      focus.restore();
    } else {
      focus.remember();
    }

    setExpanded(!expanded);
  }

  const {
    label, keys
  } = useSearchShortcut(toggle, alternateSearch);

  function select(next: TPage): void {
    setExpanded(false);
    navigate(next);
  }

  return (
    <aside
      ref={ref}
      id="sidebar"
      className={styles.sidebar}
      aria-label="工具导航"
      data-expanded={expanded}
      data-mac={window.deskHub.mac}>
      <Brand onHome={home ? () => {
        return select(home);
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

      <span className={styles.divider} />

      <nav aria-label="收藏的工具">
        {shortcuts.map(id => {
          const Icon = icons[id];

          return (
            <button
              type="button"
              key={id}
              aria-label={toolNames[id]}
              data-tip={toolNames[id]}
              data-tool={id}
              aria-current={id === page ? "page" : undefined}
              onClick={() => {
                return select(id);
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

      <footer>
        <button
          type="button"
          aria-current={page === "settings" ? "page" : undefined}
          aria-label="设置"
          data-tip="设置"
          onClick={() => {
            return select("settings");
          }}>
          <Settings2
            size={21}
            strokeWidth={1.8}
            aria-hidden />

          <span className={styles.name}>设置</span>
        </button>
      </footer>

      {expanded && (
        <ToolSearch
          visible={visible}
          favorites={favorites}
          page={page}
          shortcut={label}
          change={change}
          select={select}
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
