import {
  useState,
  useRef,
  useEffect
} from "react";

import {
  History,
  PanelsTopLeft,
  Pin,
  Presentation
} from "lucide-react";

import type {
  TAnnotation
} from "@/shared/capture/utils/drawing";
import page from "@/shared/capture/page.module.css";

import Whiteboard from "./Whiteboard";
import HistoryPanel from "./HistoryPanel";
import PinManager from "../PinManager/PinManager";
import styles from "./Workspace.module.css";

interface IProps {
  load: (input: Blob, options: undefined, initialMarks?: TAnnotation[]) => Promise<void>;
  disabled: boolean;
  compact?: boolean;
  children?: React.ReactNode;
}

export default function Workspace({
  load, disabled, compact, children
}: IProps): React.JSX.Element {
  const [
    panel,
    setPanel
  ] = useState("");

  const openerRef = useRef<HTMLButtonElement>(null);

  function close(): void {
    setPanel("");
    openerRef.current?.focus({
      preventScroll: true
    });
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

  const buttons = [
    {
      key: "whiteboard",
      label: "新建白板",
      short: "白板",
      icon: Presentation
    },
    {
      key: "history",
      label: "截图历史",
      short: "历史",
      icon: History
    },
    {
      key: "pins",
      label: "贴图管理",
      short: "贴图管理",
      icon: compact ? PanelsTopLeft : Pin
    }
  ];

  const actions = (
    <div
      className={styles.actions}
      data-compact={compact}>
      {buttons.map(({
        key, label, short, icon
      }) => {
        const Icon = icon;

        const name = compact ? short : label;

        return (
          <button
            key={key}
            type="button"
            className={compact ? undefined : "btn"}
            title={label}
            aria-label={name}
            aria-haspopup={compact ? "dialog" : undefined}
            aria-expanded={panel === key}
            disabled={disabled}
            onClick={event => {
              openerRef.current = event.currentTarget;
              setPanel(panel === key ? "" : key);
            }}>
            <Icon aria-hidden />

            <span>
              {name}
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      {compact ? actions : (
        <header className={page.header}>
          <h1>屏幕截图</h1>
          {actions}
        </header>
      )}

      {!panel && children}

      {panel === "pins" && (
        <PinManager
          inline={!compact}
          close={close} />
      )}

      {panel === "whiteboard" && (
        <Whiteboard
          inline={!compact}
          close={close}
          create={create} />
      )}

      {panel === "history" && (
        <HistoryPanel
          inline={!compact}
          close={close}
          create={create} />
      )}
    </>
  );
}
