import {
  Search,
  X
} from "lucide-react";

import t from "@/i18";

import styles from "./ToolSearch.module.css";

interface IProps {
  shortcut: string;
  query: string;
  manage: boolean;
  setQuery: (value: string) => void;
  close: () => void;
}

export default function SearchHeader({
  shortcut, query, manage, setQuery, close
}: IProps): React.JSX.Element {
  return (
    <header className={styles.header}>
      <h2 id="library-title">
        {t("common:toolbox")}
      </h2>

      <div className={styles.search}>
        <Search
          size={18}
          aria-hidden />

        <input
          type="text"
          role="searchbox"
          aria-label={t("common:searchTools")}
          aria-controls="tool-matches"
          placeholder={t((manage) ? "common:searchFavoriteTools" : "common:searchAllToolsOrCategories")}
          autoComplete="off"
          value={query}
          onChange={event => {
            return setQuery(event.target.value);
          }} />

        {query ? (
          <button
            title={t("common:clearSearch")}
            aria-label={t("common:clearSearch")}
            onClick={() => {
              return setQuery("");
            }}>
            <X
              size={15}
              aria-hidden />
          </button>
        ) : (
          <kbd>
            {shortcut}
          </kbd>
        )}
      </div>

      <button
        title={t("common:closeEsc")}
        aria-label={t("common:closeAllTools")}
        onClick={close}>
        <X
          size={19}
          aria-hidden />
      </button>
    </header>
  );
}
