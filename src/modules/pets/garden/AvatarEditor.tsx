import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  X
} from "lucide-react";

import t from "@/i18";

import type {
  IPet,
  TPetKind
} from "../types";
import type IAvatarProps from "../avatars/contracts/IAvatarProps";
import useDraft from "./hooks/useDraft";
import Preview from "./Preview";
import styles from "./Dialog.module.css";

interface IProps {
  kind: TPetKind;
  pet: IPet;
  stage: 0 | 1 | 2;
  close: () => void;
}

/**
 * 切换类型只改独立草稿，预览成功且资源和档案已写入后才关闭。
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
    active, draft, api, config, valid, busy, error, ready, change, save, setReady, choose
  } = useDraft(kind, pet.avatar, close);

  const [
    pending,
    setPending
  ] = useState(false);

  const [
    pose,
    setPose
  ] = useState<IAvatarProps["pose"]>("idle");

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
          pose={pose}
          setPose={setPose}
          draft={draft}
          ready={setReady} />

        <div className={styles.options}>
          <div className={styles.tabs}>
            {([
              "procedural2d",
              "image",
              "model3d"
            ] as const).map(id => {
              return (
                <button
                  type="button"
                  key={id}
                  aria-pressed={active === id}
                  onClick={() => {
                    choose(id);
                  }}>
                  {t(`pets:${id}`)}
                </button>
              );
            })}
          </div>

          {valid && api && config && (
            <api.Editor
              kind={kind}
              parameters={config.parameters}
              onPending={setPending}
              previewPose={setPose}
              change={change} />
          )}

          {active === "model3d" && (
            <small>
              {t("pets:gpuNote")}
            </small>
          )}

          {api && !valid && config && (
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
          disabled={!api || busy || pending}
          className="btn"
          onClick={() => {
            change(api?.defaults(kind));
          }}>
          {t("pets:resetLook")}
        </button>

        <button
          type="button"
          disabled={busy}
          className="btn"
          onClick={close}>
          {t("pets:cancelLook")}
        </button>

        <button
          type="button"
          disabled={!valid || pending || busy || ready !== draft}
          className={styles.save}
          onClick={save}>
          {t("pets:saveLook")}
        </button>
      </footer>
    </>
  );
}
