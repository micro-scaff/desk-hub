/** 同步编辑器中的庭院大图和桌面实际尺寸预览。 */
import {
  useMemo,
  useState
} from "react";
import type {
  JSX
} from "react";

import t from "../../i18";
import Select from "../../components/Select";
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import type IAvatarSelection from "../../types/avatar/IAvatarSelection";
import previewPoses from "../../animation/previewPoses";
import {
  petRules
} from "../../domain";
import AvatarHost from "../../renderer/components/AvatarHost";
import atlasStage from "../../renderer/assets/modelStage";
import poseLabel from "../preview/poseLabel";
import ui from "../../styles";
import styles from "../Dialog.module.css";

interface IPreview {
  kind: IAvatarProps["kind"];
  stage: IAvatarProps["stage"];
  desktopScale?: number;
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
    kind, draft, ready
  } = props;

  const [
    pose,
    setPose
  ] = useState<IAvatarProps["pose"]>("idle");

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
stage: IAvatarProps["stage"];
message: string;}>();

  const modelStage = atlasStage(kind, stage);

  const report = useMemo(() => {
    const views = new Set<IAvatarProps["scene"] | "failed">();

    const loaded = (scene: IAvatarProps["scene"]): void => {
      views.add(scene);

      if (!views.has("failed") && views.size === 2) {
        ready(draft);
      }
    };

    return {
      garden: () => {
        return loaded("garden");
      },
      desktop: () => {
        return loaded("desktop");
      },
      fail: (message: string) => {
        views.add("failed");
        setError({
          draft,
          stage: modelStage,
          message
        });
        ready();
      }
    };
  }, [
    draft,
    modelStage,
    ready
  ]);

  const input: IAvatarProps = {
    preview: true,
    kind,
    stage,
    pose,
    facing: left ? "left" : "right",
    scene: "garden",
    onError: report.fail
  };

  const size = petRules.desktopSize(stage, props.desktopScale);

  return (
    <div className={styles.preview}>
      <div className={styles.showcase}>
        <div className={styles.large}>
          <AvatarHost
            {...input}
            selection={draft}
            onReady={report.garden} />
        </div>

        <div
          className={styles.actual}
          style={{
            width: size
          }}>
          <AvatarHost
            {...input}
            selection={draft}
            scene="desktop"
            onReady={report.desktop} />
        </div>
      </div>

      <div className={styles.actions}>
        <Select
          label={t("pets:pose")}
          value={pose}
          options={previewPoses.map(value => {
            return {
              value,
              label: poseLabel(kind, value)
            };
          })}
          onChange={value => {
            setPose(value as IAvatarProps["pose"]);
          }} />

        <Select
          label={t("pets:growth")}
          value={stage}
          options={[
            "youngStage",
            "growingStage",
            "adultStage"
          ].map((name, value) => {
            return {
              value,
              label: t(`pets:${name}`)
            };
          })}
          onChange={value => {
            const next = Number(value) as IAvatarProps["stage"];

            if (atlasStage(kind, next) !== modelStage) {
              ready();
              setError(undefined);
            }

            setStage(next);
          }} />

        <button
          type="button"
          className={ui.button}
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

      {error?.draft === draft && error.stage === modelStage && (
        <p role="alert">
          {error.message}
        </p>
      )}
    </div>
  );
}
