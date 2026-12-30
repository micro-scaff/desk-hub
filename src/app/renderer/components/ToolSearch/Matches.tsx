import {
  useLayoutEffect,
  useRef
} from "react";

import {
  SearchX,
  Star
} from "lucide-react";

import groupLabel from "@/i18/groupLabel";
import t from "@/i18";
import type {
  TPage,
  TToolId,
  toolGroups
} from "@/shared/contracts/tools";

import type ISearchProps from "./ISearchPropsToolSearch";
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
  select: ISearchProps["select"];
  edit: (id: TToolId, step: -1 | 0 | 1) => void;
  reorder: (source: TToolId, target: TToolId) => void;
  browse: () => void;
  settings: () => void;
}

/**
 * 按分类显示工具搜索结果。
 * @param props 工具分组、搜索状态和收藏操作。
 * @returns 工具结果列表或无匹配提示。
 */
export default function Matches(props: IProps): React.JSX.Element {
  const {
    groups, page, favorites, manage, searching, empty, select, edit, reorder, settings, browse
  } = props;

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

  const message = empty ? t("common:noEnabledTools") : (t((searching) ? "common:noMatchingToolsFound" : "common:noFavoritesYet"));

  const hint = t((searching) ? "common:tryAnotherKeywordOrBrowseAllTools" : "common:clickTheStarBesideAToolToPin");

  return (
    <div
      ref={listRef}
      className={styles.results}
      id="tool-matches"
      aria-label={t("common:matchingTools")}
      role="region">
      {groups.map(({
        label, ids
      }) => {
        return (
          <section
            className={styles.group}
            key={label}
            aria-label={groupLabel(label)}
            data-single={manage}>
            <h3>
              {groupLabel(label)}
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
            {empty ? t("common:enableAToolInSettings") : hint}
          </p>

          <button onClick={empty ? settings : browse}>
            {t((empty) ? "common:goToToolManagement" : "common:browseAllTools")}
          </button>
        </div>
      )}
    </div>
  );
}
