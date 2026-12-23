import {
  useCallback,
  useState
} from "react";
import type {
  JSX
} from "react";

import t from "@/i18";

import type {
  TPetKind
} from "../types";
import type IAvatarProps from "../avatars/contracts/IAvatarProps";
import type IAvatarSelection from "../avatars/contracts/IAvatarSelection";
import {
  petRules
} from "../domain";
import AvatarHost from "../avatars/integration/AvatarHost";
import styles from "./Dialog.module.css";

interface IPreview {
  kind: TPetKind;
  stage: IAvatarProps["stage"];
  pose: IAvatarProps["pose"];
  setPose: (pose:IAvatarProps["pose"])=>void;
  draft: IAvatarSelection;
  ready: (draft?: IAvatarSelection) => void;
}

/**
 * 动作、方向和成长阶段仅影响当前预览，不写入养成档案。
 * @param props 两种尺寸共用的草稿。
 * @returns 大图和实际桌面尺寸的动作对照。
 */
export default function Preview(props: IPreview): JSX.Element {
  const {
    kind, draft, ready, pose, setPose
  } = props;

  const [
    stage,
    setStage
  ] = useState(props.stage);

  const [
    left,
    setLeft
  ] = useState(false);

  const [
    error,
    setError
  ] = useState<{draft: IAvatarSelection;
message: string;}>();

  const loaded = useCallback(() => {
    ready(draft);
  }, [
    ready,
    draft
  ]);

  const fail = useCallback((message:string) => {
    setError({
      draft,
      message
    });
    ready();
  }, [
    draft,
    ready
  ]);

  const input: IAvatarProps = {
    preview: true,
    kind,
    stage,
    pose,
    facing: left ? "left" : "right",
    scene: "garden",
    onError: fail
  };

  const size = petRules.stages[stage].desktopSizePx;

  return (
    <div className={styles.preview}>
      <div className={styles.showcase}>
        <div className={styles.large}>
          <AvatarHost
            {...input}
            selection={draft}
            onReady={loaded} />
        </div>

        <div
          className={styles.actual}
          style={{
            width: size
          }}>
          <AvatarHost
            {...input}
            selection={draft}
            pose={draft.active === "image" ? "idle" : pose}
            scene="desktop" />
        </div>
      </div>

      <div className={styles.actions}>
        <select
          aria-label={t("pets:pose")}
          value={pose}
          onChange={event => {
            setPose(event.target.value as IAvatarProps["pose"]);
          }}>
          {[
            "idle",
            "run",
            "petting",
            "feed",
            "play",
            "rest",
            "stretch"
          ].map(action => {
            return (
              <option
                key={action}
                value={action === "petting" ? "pet" : action}>
                {t(`pets:${action}`)}
              </option>
            );
          })}
        </select>

        <select
          aria-label={t("pets:growth")}
          value={stage}
          onChange={event => {
            setStage(Number(event.target.value) as IAvatarProps["stage"]);
          }}>
          {[
            "youngStage",
            "growingStage",
            "adultStage"
          ].map((name, index) => {
            return (
              <option
                key={name}
                value={index}>
                {t(`pets:${name}`)}
              </option>
            );
          })}
        </select>

        <button
          type="button"
          className="btn"
          onClick={() => {
            setLeft(!left);
          }}>
          {t("pets:flip")}
        </button>
      </div>

      <small>
        {t("pets:previewNote", {
          size
        })}
      </small>

      {error?.draft === draft && (
        <p role="alert">
          {error.message}
        </p>
      )}
    </div>
  );
}
