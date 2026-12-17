import {
  useState,
  useLayoutEffect,
  useRef
} from "react";

import {
  Settings2,
  ChevronDown
} from "lucide-react";

import {
  filterTools,
  toolNames,
  toolGroups
} from "@/shared/contracts/tools";
import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

import Brand from "../Brand/Brand";
import icons from "../../../registry/icons";
import ToolSearch from "../ToolSearch/ToolSearch";
import styles from "./Sidebar.module.css";

interface ISidebarProps {
  visible: TToolId[];
  alternateSearch: boolean;
  page: TPage;
  navigate: (page: TPage) => void;
}

export default function Sidebar({
  visible, page, navigate, alternateSearch
}: ISidebarProps): React.JSX.Element {
  const navRef = useRef<HTMLElement>(null);

  const focusSelectionRef = useRef(false);

  const [
    search,
    setSearch
  ] = useState({
    page,
    query: ""
  });

  // 托盘和跨工具跳转时同步退出搜索。
  if (search.page !== page) {
    setSearch({
      page,
      query: ""
    });
  }

  const filtering = Boolean(search.query.trim());

  const home = visible.at(0);

  const groups = filterTools("", visible);

  useLayoutEffect(() => {
    if (filtering) {
      return;
    }

    const button = navRef.current?.querySelector<HTMLButtonElement>("button[aria-current]");

    const group = button?.closest("details");

    if (group && button) {
      group.open = true;
      button.scrollIntoView({
        block: "nearest"
      });

      if (focusSelectionRef.current) {
        button.focus();
      }
    }

    focusSelectionRef.current = false;
  }, [
    search,
    filtering
  ]);

  function select(next: TPage): void {
    focusSelectionRef.current = filtering;
    setSearch({
      page: next,
      query: ""
    });
    navigate(next);
  }

  return (
    <aside
      className={styles.sidebar}
      data-mac={window.deskHub.mac}>
      <Brand onHome={home ? () => {
        select(home);
      } : undefined} />

      <ToolSearch
        shift={alternateSearch}
        query={search.query}
        visible={visible}
        select={select}
        onSearch={query => {
          setSearch({
            page,
            query
          });
        }} />

      <nav
        ref={navRef}
        aria-label="工具"
        hidden={filtering}>
        {groups.map(({
          label, ids
        }) => {
          const selected = page !== "settings" && ids.includes(page);

          return (
            <details
              key={label}
              open={selected || (label === "日常办公" && page !== "settings" && toolGroups[0].ids.includes(page))}>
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
                      select(id);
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

        {groups.length === 0 && <p>请在设置中启用工具</p>}
      </nav>

      <footer>
        <button
          aria-current={page === "settings" ? "page" : undefined}
          onClick={() => {
            select("settings");
          }}>
          <Settings2 size={18} />
          设置
        </button>
      </footer>
    </aside>
  );
}
