/**
 * 汇总单只桌宠显示选项与庭院共用的互动和提醒设置。
 */
import type {
  JSX
} from "react";

import {
  X
} from "lucide-react";

import bridge from "../ipc/bridge";
import t from "../i18";
import type {
  IPetHome,
  TPetKind
} from "../types";
import {
  hasRoaming
} from "../domain";
import DesktopSize from "./DesktopSize";
import InteractionFrequency from "./InteractionFrequency";
import ReminderSettings from "./ReminderSettings";
import ui from "../styles";
import styles from "./PetSettings.module.css";

interface IProps {
  kind: TPetKind;
  home: IPetHome;
  busy: boolean;
  failed?: boolean;
  until?: number;
  interact: (action: "interaction" | "rightClickMove") => void;
  close: () => void;
}

/**
 * 组合当前宠物的互动、桌面大小、提醒和临时静音设置。
 * @param props 档案、桌面状态和设置操作。
 * @returns 陪伴设置对话框内容。
 */
export default function PetSettings(props: IProps): JSX.Element | null {
  const {
    kind, home, busy, failed, until, interact, close
  } = props;

  const pet = home[kind];

  if (!pet) {
    return null;
  }

  return (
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
          onChange={() => {
            interact("interaction");
          }} />

        {t("pets:interaction", {
          name: pet.name
        })}
      </label>

      <small>
        {t("pets:menuHint")}
      </small>

      <label className={styles.check}>
        <input
          type="checkbox"
          disabled={busy}
          checked={Boolean(pet.rightClickMove)}
          onChange={() => {
            interact("rightClickMove");
          }} />

        {t("pets:rightClickMove", {
          name: pet.name
        })}
      </label>

      <small>
        {t("pets:rightClickHint")}
      </small>

      <DesktopSize
        key={kind}
        kind={kind}
        pet={pet} />

      <InteractionFrequency frequency={home.frequency} />
      <ReminderSettings roaming={hasRoaming(home) && !failed && !until} />

      <button
        type="button"
        className={ui.button}
        onClick={() => {
          void bridge.pets.quiet(!until);
        }}>
        {t(until ? "pets:resume" : "pets:silence")}
      </button>
    </>
  );
}
