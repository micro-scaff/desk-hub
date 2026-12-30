import {
  useRef,
  useState
} from "react";

import {
  CircleAlert,
  LayoutGrid,
  Search
} from "lucide-react";

import groupLabel from "@/i18/groupLabel";
import t from "@/i18";
import {
  filterTools
} from "@/shared/contracts/tools";

import type {
  ISettings
} from "../../schema";
import settings from "../../Settings.module.css";
import styles from "./ToolSettings.module.css";

interface IToolSettingsProps {
  enabled: ISettings["enabled"];
  busy: boolean;
  onChange: (value: Pick<ISettings, "enabled">) => Promise<boolean>;
}

/**
 * 按分类展示工具，支持搜索和切换启用状态。
 * @param props 工具可用性配置。
 * @param props.enabled 已启用的工具标识列表。
 * @param props.busy 是否正在保存设置。
 * @param props.onChange 提交工具启用状态变更的回调。
 * @returns 工具管理面板。
 */
export default function ToolSettings({
  enabled, busy, onChange
}: IToolSettingsProps): React.JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);

  const [
    search,
    setSearch
  ] = useState("");

  const query = search.trim();

  const groups = filterTools(query);

  const matches = groups.flatMap(group => {
    return group.ids;
  });

  const count = matches.filter(id => {
    return enabled[id];
  }).length;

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
            value1: String(matches.length),
            value2: String(count)
          }) : t("common:enabled", {
            value1: String(count),
            value2: String(matches.length)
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

      {!Object.values(enabled).some(Boolean) && (
        <p className={styles.notice}>
          <CircleAlert
            size={16}
            aria-hidden />

          {t("common:allToolsAreDisabledEnableAToolTo")}
        </p>
      )}

      <div
        key={query}
        className={settings.group}>
        {groups.length === 0 && (
          <div className={styles.empty}>
            <span>
              {t("common:noMatchingToolsFound2")}
            </span>

            <button onClick={clearSearch}>
              {t("common:clearSearch2")}
            </button>
          </div>
        )}

        {groups.map(({
          label, ids
        }) => {
          const active = ids.filter(id => {
            return enabled[id];
          }).length;

          return (
            <div
              key={label}
              className={styles.section}>
              <h3>
                {groupLabel(label)}

                <span>
                  {`${active} / ${ids.length}`}
                </span>
              </h3>

              {ids.map(id => {
                return (
                  <label
                    key={id}
                    className={styles.option}>
                    {t(`tools:${id}`)}

                    <input
                      type="checkbox"
                      role="switch"
                      aria-disabled={busy}
                      checked={enabled[id]}
                      onChange={event => {
                        if (busy) {
                          return;
                        }

                        return onChange({
                          enabled: {
                            ...enabled,
                            [id]: event.currentTarget.checked
                          }
                        });
                      }} />
                  </label>
                );
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
}
