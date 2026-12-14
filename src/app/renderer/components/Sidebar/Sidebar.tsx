import {
  useState,
  useLayoutEffect,
  useRef
} from "react";

import {
  Settings2,
  Search,
  ChevronDown
} from "lucide-react";

import {
  toolNames,
  toolGroups
} from "@/shared/contracts/tools";
import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

import Brand from "../Brand/Brand";
import icons from "../../../registry/icons";
import styles from "./Sidebar.module.css";

interface ISidebarProps {
  visible: TToolId[];
  page: TPage;
  navigate: (page: TPage) => void;
}

export default function Sidebar({
  visible, page, navigate
}: ISidebarProps): React.JSX.Element {
  const [
    search,
    setSearch
  ] = useState("");

  const navRef = useRef<HTMLElement>(null);

  const filter = search.replaceAll(/\s/g, "").toLowerCase();

  const initialGroup = toolGroups[0].ids;

  const groups = toolGroups.
      map(({
        label, ids
      }) => {
        return {
          label,
          ids: ids.filter(id => {
            return visible.includes(id) && (label + toolNames[id]).replaceAll(/\s/g, "").toLowerCase().includes(filter);
          })
        };
      }).
      filter(group => {
        return group.ids.length > 0;
      });

  useLayoutEffect(() => {

    // 托盘跳转、跨工具识别后展开所在分组，避免选中的工具留在滚动区域之外。
    const button = navRef.current?.querySelector("button[aria-current]");

    const group = button?.closest("details");

    if (group) {
      group.open = true;
      button?.scrollIntoView({
        block: "nearest"
      });
    }
  }, [
    page,
    filter
  ]);

  return (
    <aside
      className={styles.sidebar}
      data-mac={window.deskHub.mac}>
      <Brand />

      <label className={styles.search}>
        <Search size={16} />

        <input
          type="search"
          placeholder="搜索工具"
          aria-label="搜索工具"
          value={search}
          onChange={event => {
            return setSearch(event.target.value);
          }}
          onKeyDown={event => {
            if (!(event.key === "Enter" && !event.nativeEvent.isComposing && groups.length > 0)) {
              return;
            }

            navigate(groups[0].ids[0]);
            setSearch("");
          }} />
      </label>

      <nav
        ref={navRef}
        aria-label="工具">
        {groups.map(({
          label, ids
        }) => {
          const selected = page !== "settings" && ids.includes(page);

          return (
            <details
              key={label + Boolean(filter)}
              open={selected || Boolean(filter) || (label === "日常办公" && page !== "settings" && initialGroup.includes(page))}>
              <summary>
                {label}
                <ChevronDown size={15} />
              </summary>

              {ids.map(id => {
                const Icon = icons[id];

                return (
                  <button
                    key={id}
                    aria-current={page === id ? "page" : undefined}
                    onClick={() => {
                      navigate(id);
                      setSearch("");
                    }}>
                    <Icon
                      size={17}
                      strokeWidth={1.8} />

                    {toolNames[id]}
                  </button>
                );
              })}
            </details>
          );
        })}

        {groups.length === 0 && (
          <p>
            {filter ? "未找到工具" : "请在设置中启用工具"}
          </p>
        )}
      </nav>

      <button
        className={styles.settings}
        aria-current={page === "settings" ? "page" : undefined}
        onClick={() => {
          setSearch("");
          navigate("settings");
        }}>
        <Settings2 size={18} />
        设置
      </button>
    </aside>
  );
}
