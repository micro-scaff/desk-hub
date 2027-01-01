/**
 * 渲染工具搜索的分组结果和空状态。
 */
import {
  SearchX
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
import styles from "./Matches.module.css";

interface IProps {
  groups: typeof toolGroups;
  page: TPage;
  favorites: TToolId[];
  empty: boolean;
  select: ISearchProps["select"];
  edit: (id: TToolId) => void;
  browse: () => void;
}

/**
 * 区分未启用工具和无匹配结果，所有工具停用时由底部入口引导至设置。
 * @param props 工具分组、搜索状态和收藏操作。
 * @returns 工具结果列表或无匹配提示。
 */
export default function Matches(props: IProps): React.JSX.Element {
  const {
    groups, page, favorites, empty, select, edit, browse
  } = props;

  return (
    <div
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
            aria-label={groupLabel(label)}>
            <h3>
              {groupLabel(label)}
            </h3>

            {ids.map(id => {
              return (
                <ToolRow
                  key={id}
                  id={id}
                  active={id === page}
                  favorite={favorites.includes(id)}
                  select={select}
                  edit={edit} />
              );
            })}
          </section>
        );
      })}

      {groups.length === 0 && (
        <div className={styles.empty}>
          <SearchX
            size={28}
            aria-hidden />

          <strong>
            {t(empty ? "common:noEnabledTools" : "common:noMatchingToolsFound")}
          </strong>

          <p>
            {t(empty ? "common:enableAToolInSettings" : "common:tryAnotherKeywordOrBrowseAllTools")}
          </p>

          {!empty && (
            <button onClick={browse}>
              {t("common:clearSearch")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
