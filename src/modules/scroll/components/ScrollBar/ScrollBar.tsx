import {
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import t from "@/i18";

import styles from "./ScrollBar.module.css";

/** 控制条不占用目标应用的滚轮事件，用户可在原窗口中自由滚动。 */
export default function ScrollBar(): JSX.Element {
  const [
    status,
    setStatus
  ] = useState("手动向下滚动，每次约半页");

  const api = window.deskHub.capture;

  useEffect(() => {
    return api.onProgress(setStatus);
  }, [
    api
  ]);

  return (
    <div className={styles.bar}>
      <span role="status">
        {status}
      </span>

      <button
        className="btn"
        onClick={() => {
          return api.stopScroll(false);
        }}>
        {t("scroll:cancel")}
      </button>

      <button
        className="btn primary"
        onClick={() => {
          return api.stopScroll(true);
        }}>
        {t("scroll:done")}
      </button>
    </div>
  );
}
