/**
 * 展示工具管理分组、处理收藏拖放和列表变动后的焦点。
 */
import {
  useLayoutEffect,
  useRef
} from "react";

import t from "@/i18";

import {
  useFavoriteDrag
} from "../../favorites";
import type {
  useFavoriteActions
} from "../../favorites";
import settings from "../../Settings.module.css";
import type IToolSettingsProps from "./IToolSettingsProps";
import ToolOption from "./ToolOption";
import type toolSections from "./toolSections";
import styles from "./ToolSettings.module.css";

interface IProps extends IToolSettingsProps {
  groups: ReturnType<typeof toolSections>;
  view: Parameters<typeof toolSections>[0];
  searching: boolean;
  edit: ReturnType<typeof useFavoriteActions>["edit"];
  browse: () => void;
}

/**
 * 按当前视图显示工具。避免取消收藏或启用工具时键盘焦点随列表项消失。
 * @param props 分组、视图状态和工具操作。
 * @returns 可滚动的管理列表或空状态。
 */
export default function ToolList(props: IProps): React.JSX.Element {
  const {
    groups, view, searching, edit, browse, ...options
  } = props;

  const ref = useRef<HTMLDivElement>(null);

  const focusRef = useRef<{ element: HTMLElement;
    index: number; } | undefined>(undefined);

  const drag = useFavoriteDrag(groups.find(group => {
    return group.sortable;
  })?.ids ?? [], (source, target) => {
    edit(source, 0, target);
  });

  useLayoutEffect(() => {
    const previous = focusRef.current;

    const list = ref.current;

    if (!previous || !list) {
      return;
    }

    const {
      element, index
    } = previous;

    if (element.isConnected && !element.matches(":disabled")) {
      return;
    }

    focusRef.current = undefined;

    if (document.activeElement !== document.body && document.activeElement !== element) {
      return;
    }

    const rows = list.querySelectorAll("[data-option]");

    const row = element.closest("[data-option]");

    const next = row?.isConnected ? row : rows[Math.min(index, rows.length - 1)];

    const target = next?.querySelector<HTMLElement>(element.matches("input") ? "input" : "[data-star]");

    (target ?? list.querySelector("button"))?.focus();
  });

  const empty = view === "favorites" ? "common:noFavoritesYet" : "common:noDisabledTools";

  return (
    <div
      ref={ref}
      className={settings.group}
      onClickCapture={event => {
        const element = event.target instanceof Element ? event.target.closest<HTMLElement>("button, input") : null;

        const row = element?.closest("[data-option]");

        if (element && row) {
          focusRef.current = {
            element,
            index: [
              ...event.currentTarget.querySelectorAll("[data-option]")
            ].indexOf(row)
          };
        }
      }}>
      {groups.length === 0 && (
        <div className={styles.empty}>
          <span>
            {t(searching ? "common:noMatchingToolsFound2" : empty)}
          </span>

          <button onClick={browse}>
            {t(searching ? "common:clearSearch2" : "common:browseAllTools")}
          </button>
        </div>
      )}

      {groups.map(({
        title, ids, sortable
      }) => {
        const active = ids.filter(id => {
          return options.enabled[id];
        }).length;

        return (
          <div
            key={title}
            className={styles.section}
            data-single={view === "favorites"}>
            <h3>
              {title}

              <span>
                {view === "all" ? `${active} / ${ids.length}` : ids.length}
              </span>
            </h3>

            {ids.map((id, index) => {
              return (
                <ToolOption
                  key={id}
                  {...options}
                  id={id}
                  index={index}
                  count={ids.length}
                  drag={sortable ? drag(id) : undefined}
                  edit={edit} />
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
