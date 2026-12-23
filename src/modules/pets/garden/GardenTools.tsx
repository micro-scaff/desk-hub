import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Palette,
  Settings2,
  X
} from "lucide-react";

import t from "@/i18";

import type {
  IPetHome,
  TPetKind
} from "../types";
import {
  getGrowth
} from "../domain";
import {
  ReminderSettings
} from "../reminders";
import useStatus from "./hooks/useStatus";
import AvatarEditor from "./AvatarEditor";
import DesktopSize from "./DesktopSize";
import styles from "./Dialog.module.css";

interface IProps {
  kind: TPetKind;
  home: IPetHome;
  active: boolean;
  busy: boolean;
  select: (kind: TPetKind) => void;
  interact: () => void;
}

/**
 * 庭院提供形象草稿与提醒设置，桌面主动导航时定位对应宠物。
 * @param props 宠物档案和交互入口。
 * @returns 工具按钮和独立对话框。
 */
export default function GardenTools(props:IProps): JSX.Element {
  const {
    kind, home, active, busy, select, interact
  } = props;

  const [
    panel,
    setPanel
  ] = useState<"settings" | "look">();

  const status = useStatus(active, select);

  const ref = useRef<HTMLDialogElement>(null);

  const pet = home[kind];

  const api = window.deskHub.pets;

  useEffect(() => {
    if (panel && active) {
      ref.current?.showModal();
    } else {
      ref.current?.close();
    }
  }, [
    panel,
    active
  ]);

  const close = (): void => {
    setPanel(undefined);
  };

  return (
    <div className={styles.tools}>
      {status?.failed && (
        <button
          className="btn"
          type="button"
          onClick={() => {
            void api.quiet(false);
          }}>
          {t("pets:retryLayer")}
        </button>
      )}

      {Boolean(status?.until) && (
        <button
          className="btn"
          type="button"
          onClick={() => {
            void api.quiet(false);
          }}>
          {t("pets:resume")}
        </button>
      )}

      <button
        className="btn"
        type="button"
        onClick={() => {
          setPanel("look");
        }}>
        <Palette />
        {t("pets:editLook")}
      </button>

      <button
        className="btn"
        type="button"
        aria-label={t("pets:preferences")}
        title={t("pets:preferences")}
        onClick={() => {
          setPanel("settings");
        }}>
        <Settings2 />
      </button>

      <dialog
        className={styles.dialog}
        data-panel={panel}
        ref={ref}
        aria-label={t(panel === "look" ? "pets:editLook" : "pets:preferences")}
        onCancel={event => {
          event.preventDefault();

          if (!ref.current?.querySelector("[inert]")) {
            close();
          }
        }}>
        {panel === "look" && (
          <AvatarEditor
            key={kind}
            kind={kind}
            pet={pet}
            stage={getGrowth(pet, home.usage).stage}
            close={close} />
        )}

        {panel === "settings" && (
          <>
            <header>
              <h2>
                {t("pets:preferences")}
              </h2>

              <button
                type="button"
                aria-label={t("pets:closePanel")}
                onClick={close}>
                <X size={18} />
              </button>
            </header>

            <label className={styles.check}>
              <input
                type="checkbox"
                disabled={busy}
                checked={Boolean(pet.interaction)}
                onChange={interact} />

              {t("pets:interaction", {
                name: pet.name
              })}
            </label>

            <small>
              {t("pets:menuHint")}
            </small>

            <DesktopSize
              key={kind}
              kind={kind}
              pet={pet} />

            <ReminderSettings catRoaming={home.cat.roaming && !status?.failed && !status?.until} />

            <button
              type="button"
              className="btn"
              onClick={() => {
                void api.quiet(!status?.until);
              }}>
              {t(status?.until ? "pets:resume" : "pets:silence")}
            </button>
          </>
        )}
      </dialog>
    </div>
  );
}
