import {
  useLayoutEffect,
  useRef
} from "react";

import {
  SearchX,
  Star
} from "lucide-react";

import type {
  TPage,
  TToolId,
  toolGroups
} from "@/shared/contracts/tools";

import ToolRow from "./ToolRow";
import useFavoriteDrag from "../../hooks/useFavoriteDrag";
import styles from "./Matches.module.css";

interface IProps {
  groups: typeof toolGroups;
  page: TPage;
  favorites: TToolId[];
  manage: boolean;
  searching: boolean;
  empty: boolean;
  select: (id: TToolId) => void;
  edit: (id: TToolId, step: -1 | 0 | 1) => void;
  reorder: (source: TToolId, target: TToolId) => void;
  browse: () => void;
  settings: () => void;
}

export default function Matches({
  groups,
  page,
  favorites,
  manage,
  searching,
  empty,
  select,
  edit,
  reorder,
  settings,
  browse
}: IProps): React.JSX.Element {
  const listRef = useRef<HTMLDivElement>(null);

  const focusRef = useRef<number | undefined>(undefined);

  const drag = useFavoriteDrag(manage && !searching ? groups.flatMap(group => {
    return group.ids;
  }) : [], reorder);

  useLayoutEffect(() => {
    const position = focusRef.current;

    const list = listRef.current;

    if (position === undefined || !list) {
      return;
    }

    focusRef.current = undefined;
    const stars = list.querySelectorAll<HTMLButtonElement>("[data-star]");

    const fallback = stars[Math.min(position, stars.length - 1)] ?? list.querySelector("button");

    const button = list.querySelector<HTMLButtonElement>("button:focus") ?? fallback;

    button?.focus({
      preventScroll: true
    });
    button?.scrollIntoView({
      block: "nearest"
    });
  });

  const Blank = searching || empty ? SearchX : Star;

  const message = empty ? "暂无已启用的工具" : (searching ? "没有找到匹配的工具" : "还没有收藏工具");

  const hint = searching ? "换个关键词，或查看全部工具。" : "点击工具右侧的星标，即可固定到侧边栏。";

  return (
    <div
      ref={listRef}
      className={styles.results}
      id="tool-matches"
      aria-label="匹配的工具"
      role="region">
      {groups.map(({
        label, ids
      }) => {
        return (
          <section
            className={styles.group}
            key={label}
            aria-label={label}
            data-single={manage}>
            <h3>
              {label}
            </h3>

            {ids.map((id, index) => {
              return (
                <ToolRow
                  key={id}
                  id={id}
                  active={id === page}
                  favorite={favorites.includes(id)}
                  position={index}
                  count={ids.length}
                  sortable={manage && !searching}
                  drag={manage && !searching ? drag(id) : undefined}
                  select={select}
                  edit={step => {
                    if (manage) {

                      // 取消收藏或把工具移至首尾后，原按钮可能被移除或禁用。
                      focusRef.current = index + step;
                    }

                    edit(id, step);
                  }} />
              );
            })}
          </section>
        );
      })}

      {groups.length === 0 && (
        <div className={styles.empty}>
          <Blank
            size={28}
            aria-hidden />

          <strong>
            {message}
          </strong>

          <p>
            {empty ? "请在设置中启用工具。" : hint}
          </p>

          <button onClick={empty ? settings : browse}>
            {empty ? "前往工具管理" : "浏览全部工具"}
          </button>
        </div>
      )}
    </div>
  );
}
