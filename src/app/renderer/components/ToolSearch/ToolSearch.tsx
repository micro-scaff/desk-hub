import {
  useState
} from "react";
import {
  createPortal
} from "react-dom";

import {
  CircleAlert,
  CircleCheck,
  Star
} from "lucide-react";

import {
  filterTools,
  toolNames
} from "@/shared/contracts/tools";
import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

import useToolDialog from "./useToolDialog";
import editFavorites from "./editFavorites";
import navigateResults from "./navigateResults";
import Matches from "./Matches";
import SearchHeader from "./SearchHeader";
import styles from "./ToolSearch.module.css";

interface ISearchProps {
  visible: TToolId[];
  favorites: TToolId[];
  page: TPage;
  select: (id: TToolId) => void;
  close: () => void;
  change: (next: TToolId[]) => void;
  shortcut: string;
  error?: string;
}

interface IFeedback {
  message: string;
  previous?: TToolId[];
}

export default function ToolSearch({
  visible,
  favorites,
  page,
  select,
  close,
  change,
  shortcut,
  error
}: ISearchProps): React.JSX.Element {
  const [
    query,
    setQuery
  ] = useState("");

  const [
    manage,
    setManage
  ] = useState(false);

  const [
    feedback,
    setFeedback
  ] = useState<IFeedback>();

  const groups = filterTools(query, visible);

  const enabled = favorites.filter(id => {
    return visible.includes(id);
  });

  const hits = groups.flatMap(group => {
    return group.ids;
  });

  const saved = enabled.filter(id => {
    return hits.includes(id);
  });

  const searching = Boolean(query.trim());

  const ordered = saved.length > 0 ? [
    {
      label: searching ? "搜索结果" : "侧边栏顺序",
      ids: saved
    }
  ] : [];

  if (error && feedback) {
    setFeedback(undefined);
  }

  const ref = useToolDialog(close, manage, query);

  function edit(id: TToolId, step: -1 | 0 | 1): void {
    const next = editFavorites(favorites, visible, id, step);

    const name = toolNames[id];

    const message = favorites.includes(id) ? `已取消收藏「${name}」` : `已收藏「${name}」`;

    setFeedback({
      previous: favorites,
      message: step ? `${name}已移至第 ${enabled.indexOf(id) + step + 1} 位` : message
    });
    change(next);
  }

  function view(next: boolean): void {
    setManage(next);
    setQuery("");
    setFeedback(undefined);
  }

  function undo(): void {
    if (!feedback?.previous) {
      return;
    }

    change(feedback.previous);
    setFeedback({
      message: "已撤销上一步"
    });
    ref.current?.querySelector("input")?.focus({
      preventScroll: true
    });
  }

  const info = manage ? "用上下箭头调整侧边栏顺序" : "点星标收藏，工具会出现在左侧";

  const hint = searching ? `找到 ${(manage ? saved : hits).length} 个工具` : info;

  const Status = error ? CircleAlert : (feedback ? CircleCheck : Star);

  return createPortal(
      <>
        <div
          className={styles.cover}
          aria-hidden
          onClick={close} />

        <dialog
          ref={ref}
          id="tool-library"
          className={styles.picker}
          aria-labelledby="library-title"
          onKeyDown={navigateResults}>
          <SearchHeader
            total={visible.length}
            count={enabled.length}
            shortcut={shortcut}
            query={query}
            manage={manage}
            setQuery={value => {
              setQuery(value);
              setFeedback(undefined);
            }}
            toggle={() => {
              return view(!manage);
            }}
            close={close} />

          <Matches
            groups={manage ? ordered : groups}
            page={page}
            favorites={favorites}
            manage={manage}
            searching={searching}
            empty={visible.length === 0}
            select={select}
            edit={edit}
            browse={() => {
              return view(false);
            }} />

          <footer className={styles.status}>
            <span
              role="status"
              data-error={Boolean(error)}>
              <Status
                size={16}
                aria-hidden />

              {error || feedback?.message || hint}
            </span>

            {!error && feedback?.previous && <button onClick={undo}>撤销</button>}
          </footer>
        </dialog>
      </>,
      document.body
  );
}
