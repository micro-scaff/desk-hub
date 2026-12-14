import {
  Settings2
} from "lucide-react";

import {
  toolNames
} from "@/shared/contracts/tools";
import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

import {
  tools
} from "../../../registry/tools";
import styles from "./Sidebar.module.css";

interface ISidebarProps {
  visible: TToolId[];
  page: TPage;
  navigate: (page: TPage) => void;
}

export default function Sidebar({
  visible, page, navigate
}: ISidebarProps): React.JSX.Element {
  return (
    <aside
      className={styles.sidebar}
      data-mac={window.deskHub.mac}>
      <div className={styles.brand}>
        <svg
          width="36"
          height="38"
          viewBox="0 0 40 42"
          fill="none"
          aria-hidden="true">
          <path
            fill="currentColor"
            d="M9 4Q9 0 13 2L31 10Q38 13 38 22V28L9 15Z" />

          <path
            fill="currentColor"
            d="M9 14L21 18Q27 20 27 24T21 30L5 39H21Q38 39 38 23Q38 17 34 13L9 4Z" />

          <path
            fill="white"
            opacity=".25"
            d="M9 3Q9 0 13 2L31 10Q34 11 35 13L20 19L9 15Z" />

          <path
            fill="black"
            opacity=".25"
            d="M5 39L21 30Q29 30 32 36Q28 39 21 39Z" />

          <rect
            x="2"
            y="15"
            width="14"
            height="24"
            rx="3"
            fill="currentColor" />

          <path
            fill="white"
            opacity=".16"
            d="M2 36V18Q2 15 5 15H13Q16 15 16 18V28Z" />
        </svg>
        DeskHub
      </div>

      <nav aria-label="工具">
        {visible.map(id => {
          const Icon = tools[id].icon;

          return (
            <button
              key={id}
              aria-current={page === id ? "page" : undefined}
              onClick={() => {
                return navigate(id);
              }}>
              <Icon
                size={20}
                strokeWidth={1.8} />

              {toolNames[id]}
            </button>
          );
        })}
      </nav>

      <button
        className={styles.settings}
        aria-current={page === "settings" ? "page" : undefined}
        onClick={() => {
          return navigate("settings");
        }}>
        <Settings2 size={20} />
        设置
      </button>
    </aside>
  );
}
