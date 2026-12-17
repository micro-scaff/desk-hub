import {
  useState,
  useRef,
  useEffect
} from "react";

import {
  History,
  Presentation
} from "lucide-react";

import type {
  TAnnotation
} from "../../utils/drawing";
import Whiteboard from "./Whiteboard";
import HistoryPanel from "./HistoryPanel";
import PinManager from "../PinManager/PinManager";
import styles from "./Workspace.module.css";

interface IProps {
  load: (input: Blob, options: undefined, initialMarks?: TAnnotation[]) => Promise<void>;
  disabled: boolean;
  compact?: boolean;
}

export default function Workspace({
  load, disabled, compact
}: IProps): React.JSX.Element {
  const [
    panel,
    setPanel
  ] = useState("");

  function close(): void {
    setPanel("");
  }

  const nextRef = useRef<
    | {
        file: Blob;
        marks?: TAnnotation[];
      }
    | undefined
  >(undefined);

  useEffect(() => {
    if (panel || !nextRef.current) {
      return;
    }

    const {
      file, marks
    } = nextRef.current;

    nextRef.current = undefined;
    void load(file, undefined, marks);
  }, [
    panel,
    load
  ]);

  function create(file: Blob, marks?: TAnnotation[]): void {
    nextRef.current = {
      file,
      marks
    };
    close();
  }

  return (
    <div
      className={styles.actions}
      data-compact={compact}>
      <button
        className={compact ? undefined : "btn"}
        title="白板"
        aria-label="白板"
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={() => {
          return setPanel("whiteboard");
        }}>
        <Presentation />
        <span>白板</span>
      </button>

      <button
        className={compact ? undefined : "btn"}
        title="历史"
        aria-label="历史"
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={() => {
          return setPanel("history");
        }}>
        <History />
        <span>历史</span>
      </button>

      <PinManager
        compact={compact}
        disabled={disabled} />

      {panel === "whiteboard" && (
        <Whiteboard
          close={close}
          create={create} />
      )}

      {panel === "history" && (
        <HistoryPanel
          close={close}
          create={create} />
      )}
    </div>
  );
}
