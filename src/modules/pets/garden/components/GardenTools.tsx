/**
 * 管理庭院工具栏与其互斥的对话框。
 */
import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Gift,
  Palette,
  Settings2
} from "lucide-react";

import bridge from "../../ipc/bridge";
import t from "../../i18";
import type {
  IPetHome,
  TPetKind
} from "../../types";
import {
  getGrowth
} from "../../domain";
import PetSettings from "../../settings/PetSettings";
import MemoryBox from "../../interaction/memory/MemoryBox";
import useStatus from "../hooks/useStatus";
import AvatarEditor from "../editor/AvatarEditor";
import ui from "../../styles";
import styles from "../Dialog.module.css";

interface IProps {
  kind: TPetKind;
  home: IPetHome;
  active: boolean;
  busy: boolean;
  select: (kind: TPetKind) => void;
  interact: (action: "interaction" | "rightClickMove") => void;
}

/**
 * 庭院提供形象草稿、礼物收藏和陪伴设置，桌面主动导航时定位对应宠物。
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
  ] = useState<"settings" | "look" | "memory">();

  const status = useStatus(active, select);

  const ref = useRef<HTMLDialogElement>(null);

  const pet = home[kind];

  const api = bridge.pets;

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

  /**
   * 关闭工具面板，焦点交还给原按钮。
   * @returns {void} 无返回值。
   */
  const close = (): void => {
    setPanel(undefined);
  };

  return (
    <div className={styles.tools}>
      {status?.failed && (
        <button
          className={ui.button}
          type="button"
          onClick={() => {
            void api.quiet(false);
          }}>
          {t("pets:retryLayer")}
        </button>
      )}

      {Boolean(status?.until) && (
        <button
          className={ui.button}
          type="button"
          onClick={() => {
            void api.quiet(false);
          }}>
          {t("pets:resume")}
        </button>
      )}

      <button
        className={ui.button}
        type="button"
        onClick={() => {
          setPanel("look");
        }}>
        <Palette />
        {t("pets:editLook")}
      </button>

      <button
        className={ui.button}
        type="button"
        aria-label={t("pets:memoryBox")}
        aria-haspopup="dialog"
        title={t("pets:memoryBox")}
        onClick={() => {
          setPanel("memory");
        }}>
        <Gift />
      </button>

      <button
        className={ui.button}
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
        aria-label={t(panel === "look" ? "pets:editLook" : (panel === "memory" ? "pets:memoryBox" : "pets:preferences"))}
        onCancel={event => {
          event.preventDefault();

          if (!ref.current?.querySelector("[inert]")) {
            close();
          }
        }}>
        {panel === "look" && pet && (
          <AvatarEditor
            key={kind}
            kind={kind}
            pet={pet}
            stage={getGrowth(pet, home.usage).stage}
            close={close} />
        )}

        {panel === "memory" && (
          <MemoryBox
            home={home}
            kind={kind}
            close={close} />
        )}

        {panel === "settings" && (
          <PetSettings
            kind={kind}
            home={home}
            busy={busy}
            failed={status?.failed}
            until={status?.until}
            interact={interact}
            close={close} />
        )}
      </dialog>
    </div>
  );
}
