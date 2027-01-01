/**
 * 汇总全部工具、收藏顺序和已停用工具，提供分类搜索与管理操作。
 */
import {
  useRef,
  useState
} from "react";

import {
  CircleAlert,
  LayoutGrid,
  Search
} from "lucide-react";

import t from "@/i18";
import {
  Segments
} from "@/shared/components";
import {
  toolIds
} from "@/shared/contracts/tools";

import {
  useFavoriteActions
} from "../../favorites";
import type IToolSettingsProps from "./IToolSettingsProps";
import ToolList from "./ToolList";
import toolSections from "./toolSections";
import styles from "./ToolSettings.module.css";

/**
 * 按视图筛选工具，星标与排序共用侧栏的保存通道，启停使用全局设置。
 * @param props 工具可用性、导航、收藏和保存回调。
 * @returns 工具管理面板。
 */
export default function ToolSettings(props: IToolSettingsProps): React.JSX.Element {
  const {
    visible, favoriteState
  } = props.tools;

  const {
    favorites, change, error
  } = favoriteState;

  const inputRef = useRef<HTMLInputElement>(null);

  const [
    search,
    setSearch
  ] = useState("");

  const [
    view,
    setView
  ] = useState<Parameters<typeof toolSections>[0]>("all");

  const {
    edit, undo, reset, feedback
  } = useFavoriteActions(favorites, visible, change, error);

  const query = search.trim();

  const groups = toolSections(view, query, props.enabled, favorites);

  const matches = groups.flatMap(group => {
    return group.ids;
  });

  const count = matches.filter(id => {
    return props.enabled[id];
  }).length;

  const options = [
    {
      label: t("common:allTools"),
      value: "all"
    },
    {
      label: t("common:favorites"),
      value: "favorites"
    },
    {
      label: t("common:disabledTools"),
      value: "disabled"
    }
  ] as const;

  /**
   * 清空当前关键词并将输入焦点还给搜索框。
   * @returns {void} 无返回值。
   */
  function clearSearch(): void {
    setSearch("");
    inputRef.current?.focus();
  }

  return (
    <section>
      <div className={styles.heading}>
        <h2>
          <LayoutGrid
            size={18}
            aria-hidden />

          {t("common:toolManagement")}
        </h2>

        <span
          role="status"
          aria-atomic="true">
          {query ? t("common:matchesEnabled", {
            value1: matches.length,
            value2: count
          }) : t("common:enabled", {
            value1: visible.length,
            value2: toolIds.length
          })}
        </span>

        <label className={styles.search}>
          <Search
            size={16}
            aria-hidden />

          <input
            type="search"
            ref={inputRef}
            value={search}
            aria-label={t("common:searchToolsOrCategories")}
            placeholder={t("common:searchToolsOrCategories")}
            onChange={event => {
              setSearch(event.target.value);
              reset();
            }}
            onKeyDown={event => {
              if (event.key !== "Escape" || !search || event.nativeEvent.isComposing) {
                return;
              }

              event.preventDefault();
              clearSearch();
            }} />
        </label>
      </div>

      <div className={styles.filters}>
        <Segments
          className={styles.views}
          label={t("common:toolFilter")}
          hideLabel
          value={view}
          options={options}
          onChange={next => {
            setView(next);
            reset();
          }} />

        <span role="status">
          {feedback?.message ?? (groups.some(group => {
            return group.sortable;
          }) && t("common:dragToolsOrUseTheArrowsToReorder"))}
        </span>

        {feedback?.previous && (
          <button onClick={() => {
            undo();
            inputRef.current?.focus();
          }}>
            {t("common:undo")}
          </button>
        )}
      </div>

      {visible.length === 0 && (
        <p className={styles.notice}>
          <CircleAlert
            size={16}
            aria-hidden />

          {t("common:allToolsAreDisabledEnableAToolTo")}
        </p>
      )}

      <ToolList
        key={view + query}
        {...props}
        view={view}
        groups={groups}
        searching={Boolean(query)}
        edit={edit}
        browse={() => {
          if (!query) {
            setView("all");
          }

          clearSearch();
        }} />
    </section>
  );
}
