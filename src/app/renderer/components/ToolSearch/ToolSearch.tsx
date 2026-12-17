import {
  useLayoutEffect,
  useRef,
  useState
} from "react";
import type {
  KeyboardEvent as KeyEvent
} from "react";

import {
  Search,
  X
} from "lucide-react";

import {
  filterTools,
  toolNames
} from "@/shared/contracts/tools";
import type {
  TToolId
} from "@/shared/contracts/tools";

import useSearchShortcut from "../../hooks/useSearchShortcut";
import icons from "../../../registry/icons";
import styles from "./ToolSearch.module.css";

interface ISearchProps {
  visible: TToolId[];
  shift: boolean;
  select: (id: TToolId) => void;
  query: string;
  onSearch: (value: string) => void;
}

export default function ToolSearch({
  visible, select, query, onSearch, shift
}: ISearchProps): React.JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);

  const previousRef = useRef<HTMLElement | null>(null);

  const [
    cursor,
    setCursor
  ] = useState(0);

  const {
    label, keys
  } = useSearchShortcut(inputRef, shift);

  const filter = query.trim();

  const matches = filterTools(filter, visible).flatMap(group => {
    return group.ids;
  });

  const current = filter ? (matches[cursor] ?? matches[0]) : undefined;

  function search(value: string): void {
    onSearch(value);
    setCursor(0);
  }

  useLayoutEffect(() => {
    if (current) {
      document.querySelector(`#match-${current}`)?.scrollIntoView({
        block: "nearest"
      });
    }
  }, [
    current
  ]);

  function keyDown(event: KeyEvent<HTMLInputElement>): void {
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      search("");
      const target = previousRef.current;

      inputRef.current?.blur();

      // 等搜索结果收起，原先隐藏的导航按钮才可重新获取焦点。
      window.requestAnimationFrame(() => {
        target?.focus();
      });
    } else if (current && event.key === "Enter") {
      event.preventDefault();
      select(current);
    } else if (current && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;

      setCursor((matches.indexOf(current) + matches.length + step) % matches.length);
    }
  }

  return (
    <>
      <div className={styles.search}>
        <label>
          <Search
            size={16}
            aria-hidden />

          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-label="搜索工具"
            aria-expanded={Boolean(filter)}
            aria-controls={filter ? "tool-matches" : undefined}
            aria-activedescendant={current && `match-${current}`}
            aria-keyshortcuts={keys}
            placeholder="搜索工具"
            value={query}
            onFocus={event => {
              if (event.relatedTarget instanceof HTMLElement && !event.relatedTarget.closest(`.${styles.search}`)) {
                previousRef.current = event.relatedTarget;
              }
            }}
            onChange={event => {
              search(event.target.value);
            }}
            onKeyDown={keyDown} />

          {!query && (
            <kbd>
              {label}
            </kbd>
          )}
        </label>

        {query && (
          <button
            aria-label="清空工具搜索"
            onClick={() => {
              inputRef.current?.focus();
              search("");
            }}>
            <X size={15} />
          </button>
        )}
      </div>

      {filter && (
        <div className={styles.results}>
          <p role="status">
            {matches.length > 0 ? `找到 ${matches.length} 个工具` : "未找到匹配的工具"}
          </p>

          <div
            role="listbox"
            id="tool-matches"
            aria-label="匹配的工具">
            {matches.map(id => {
              const Icon = icons[id];

              return (
                <button
                  key={id}
                  role="option"
                  tabIndex={-1}
                  id={`match-${id}`}
                  aria-selected={current === id}
                  onClick={() => {
                    select(id);
                  }}>
                  <Icon size={17} />
                  {toolNames[id]}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
