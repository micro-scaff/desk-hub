import {
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import t from "@/i18";
import {
  describeError
} from "@/shared/utils/image";

import type {
  INote
} from "../../types";
import StickyEditor from "./StickyEditor";
import styles from "./StickyWindow.module.css";

export default function StickyWindow(): JSX.Element {
  const [
    note,
    setNote
  ] = useState<INote>();

  const [
    message,
    setMessage
  ] = useState("");

  const [
    attempt,
    setAttempt
  ] = useState(0);

  useEffect(() => {
    let active = true;

    void window.deskHub.notes.
        read().
        then(item => {
          if (active) {
            setNote(item);
          }
        }).
        catch(error => {
          if (active) {
            setMessage(describeError(error));
          }
        });

    return () => {
      active = false;
    };
  }, [
    attempt
  ]);

  if (note) {
    return <StickyEditor initial={note} />;
  }

  return (
    <div className={styles.loading}>
      <p role="status">
        {message || "读取中…"}
      </p>

      {message && (
        <div>
          <button
            className="btn"
            onClick={window.deskHub.notes.close}>
            {t("notes:close")}
          </button>

          <button
            className="btn primary"
            onClick={() => {
              setMessage("");
              setAttempt(attempt + 1);
            }}>
            {t("notes:reload")}
          </button>
        </div>
      )}
    </div>
  );
}
