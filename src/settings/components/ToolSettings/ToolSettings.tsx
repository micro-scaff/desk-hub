import {
  useRef,
  useState
} from "react";

import {
  CircleAlert,
  LayoutGrid,
  Search
} from "lucide-react";

import {
  filterTools,
  toolNames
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
          工具管理
        </h2>

        <span
          role="status"
          aria-atomic="true">
          {query ? `匹配 ${matches.length} 项，已启用 ${count} 项` : `已启用 ${count} / ${matches.length}`}
        </span>

        <label className={styles.search}>
          <Search
            size={16}
            aria-hidden />

          <input
            type="search"
            ref={inputRef}
            value={search}
            aria-label="搜索工具或分类"
            placeholder="搜索工具或分类"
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

          所有工具均已停用。启用任意工具后，即可返回工作区。
        </p>
      )}

      <div
        key={query}
        className={settings.group}>
        {groups.length === 0 && (
          <div className={styles.empty}>
            <span>未找到匹配的工具</span>

            <button onClick={clearSearch}>
              清除搜索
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
                {label}

                <span>
                  {`${active} / ${ids.length}`}
                </span>
              </h3>

              {ids.map(id => {
                return (
                  <label
                    key={id}
                    className={styles.option}>
                    {toolNames[id]}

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
