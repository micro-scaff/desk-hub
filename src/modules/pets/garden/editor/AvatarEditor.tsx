/** 管理宠物外观编辑、效果预览与草稿保存。 */
import type {
  JSX
} from "react";

import {
  X
} from "lucide-react";

import t from "../../i18";
import type {
  IPet,
  TPetKind
} from "../../types";
import useAvatarDraft from "./useAvatarDraft";
import CoatEditor from "./CoatEditor/CoatEditor";
import Preview from "./Preview";
import ui from "../../styles";
import styles from "../Dialog.module.css";

interface IProps {
  kind: TPetKind;
  pet: IPet;
  stage: 0 | 1 | 2;
  close: () => void;
}

/**
 * 调整卡通宠物的外观草稿，两种尺寸均已绘制并保存成功后关闭。
 * @param props 当前宠物和窗口操作。
 * @param props.kind 宠物身份。
 * @param props.pet 已保存档案。
 * @param props.stage 成长阶段。
 * @param props.close 退出编辑。
 * @returns 形象编辑内容。
 */
export default function AvatarEditor({
  kind, pet, stage, close
}:IProps): JSX.Element {
  const {
    reset, draft, config, busy, error, ready, change, save, setReady
  } = useAvatarDraft(kind, pet.avatar, close);

  return (
    <>
      <header>
        <h2>
          {`${t("pets:editLook")} · ${pet.name}`}
        </h2>

        <button
          type="button"
          disabled={busy}
          aria-label={t("pets:cancelLook")}
          onClick={close}>
          <X size={18} />
        </button>
      </header>

      <div
        className={styles.body}
        inert={busy}>
        <Preview
          kind={kind}
          desktopScale={pet.desktopScale}
          stage={stage}
          draft={draft}
          ready={setReady} />

        <div className={styles.options}>
          {config ? (
            <CoatEditor
              kind={kind}
              parameters={config.parameters}
              change={change} />
          ) : (
            <p role="alert">
              {t("pets:invalidAvatar")}
            </p>
          )}
        </div>
      </div>

      {error && (
        <p role="alert">
          {error}
        </p>
      )}

      <footer>
        <button
          type="button"
          disabled={busy}
          className={ui.button}
          onClick={reset}>
          {t("pets:resetLook")}
        </button>

        <button
          type="button"
          disabled={busy}
          className={ui.button}
          onClick={close}>
          {t("pets:cancelLook")}
        </button>

        <button
          type="button"
          disabled={!config || busy || ready !== draft}
          className={styles.save}
          onClick={save}>
          {t("pets:saveLook")}
        </button>
      </footer>
    </>
  );
}
