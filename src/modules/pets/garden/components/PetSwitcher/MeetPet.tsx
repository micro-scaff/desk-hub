/** 展示待领养宠物的介绍、原画与领养操作。 */
import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Plus
} from "lucide-react";

import t from "../../../i18";
import {
  petRules
} from "../../../domain";
import AvatarHost from "../../../renderer/components/AvatarHost";
import type {
  TPetKind
} from "../../../types";
import actions from "../../../animation/previewPoses";
import poseLabel from "../../preview/poseLabel";
import styles from "./MeetPet.module.css";

interface IProps {
  kind: TPetKind;
  busy: boolean;
  error: string;
  confirm: () => Promise<void>;
}

/**
 * 领养前在庭院预览动作，试播不会产生进度或扣减状态。
 * @param props 预览物种与确认领养的异步操作。
 * @param props.kind 预览物种。
 * @param props.busy 是否正在保存。
 * @param props.error 领养失败提示。
 * @param props.confirm 确认领养。
 * @returns 新宠物的互动预览和确认入口。
 */
export default function MeetPet({
  kind, busy, error, confirm
}: IProps): JSX.Element {
  const [
    pose,
    setPose
  ] = useState<typeof actions[number]>("idle");

  return (
    <div className={styles.meet}>
      <div className={styles.scene}>
        <AvatarHost
          kind={kind}
          pose={pose}
          stage={0}
          scene="garden"
          preview />
      </div>

      <div className={styles.detail}>
        <h3>
          {petRules.names[kind]}
          {" "}

          <small>
            {t(`pets:${kind}`)}
          </small>
        </h3>

        <p>
          {t(`pets:intro_${kind}`)}
        </p>

        <div
          className={styles.actions}
          role="group"
          aria-label={t("pets:pose")}>
          {actions.map(action => {
            return (
              <button
                key={action}
                type="button"
                aria-pressed={pose === action}
                onClick={() => {
                  setPose(action);
                }}>
                {poseLabel(kind, action)}
              </button>
            );
          })}
        </div>

        {error && (
          <span role="alert">
            {error}
          </span>
        )}

        <button
          className={styles.adopt}
          type="button"
          disabled={busy}
          onClick={() => {
            void confirm();
          }}>
          <Plus size={17} />

          {t("pets:adoptName", {
            name: petRules.names[kind]
          })}
        </button>
      </div>
    </div>
  );
}
