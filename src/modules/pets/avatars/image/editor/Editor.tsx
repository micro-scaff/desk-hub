import {
  useState
} from "react";
import type {
  ComponentProps,
  JSX
} from "react";

import t from "@/i18";
import {
  Select
} from "@/shared/components";

import type IAvatarModule from "../../contracts/IAvatarModule";
import valid from "../config/valid";
import type IPhoto from "../config/IPhoto";
import Upload from "./Upload";
import styles from "./Editor.module.css";

type TSlot = keyof IPhoto["slots"];

/**
 * 每个动作独立调整比例和脚底位置，异步导入仅接受最近一次请求。
 * @param props 图片草稿和更新回调。
 * @param props.parameters 当前配置。
 * @param props.onPending 通知外部图片正在加载。
 * @param props.previewPose 同步试播当前动作。
 * @param props.change 提交有效的临时编辑。
 * @returns 图片预设与文件编辑器。
 */
export default function Editor({
  parameters, change, onPending, previewPose
}: ComponentProps<IAvatarModule["Editor"]>): JSX.Element | null {
  const [
    key,
    setKey
  ] = useState<TSlot>("idle");

  if (!valid(parameters)) {
    return null;
  }

  const {
    slots, preset
  } = parameters;

  const target = slots.idle ? key : "idle";

  const slot = slots[target];

  const update = (next: typeof slot): void => {
    const changed = {
      ...slots
    };

    if (next) {
      changed[target] = next;
    } else {
      change({
        preset: "custom",
        slots: Object.fromEntries(Object.entries(slots).filter(([
          name
        ]) => {
          return name !== target;
        }))
      });

      return;
    }

    change({
      preset: "custom",
      slots: changed
    });
  };

  return (
    <fieldset
      className={styles.panel}>
      <label>
        {t("pets:pictureStyle")}

        <Select
          label={t("pets:pictureStyle")}
          value={preset}
          options={[
            "soft",
            "classic",
            ...slots.idle ? [
              "custom"
            ] : []
          ].map(value => {
            return {
              value,
              label: t(value === "custom" ? "pets:myPhoto" : `pets:${value}`)
            };
          })}
          onChange={value => {
            change({
              ...parameters,
              preset: value
            });
          }} />
      </label>

      <label>
        {t("pets:actionFile")}

        <Select
          label={t("pets:actionFile")}
          disabled={!slots.idle}
          value={target}
          options={[
            "idle",
            "run",
            "feed",
            "play",
            "rest"
          ].map(value => {
            const action = t(`pets:${value}`);

            return {
              value,
              label: Object.hasOwn(slots, value) ? t("pets:configuredAction", {
                action
              }) : action
            };
          })}
          onChange={value => {
            setKey(value as TSlot);
            previewPose?.(value as TSlot);
          }} />
      </label>

      <Upload
        key={target}
        onPending={onPending}
        previous={slot?.id}
        submit={update} />

      {slot && preset === "custom" && (
        <>
          <label>
            {t("pets:circle")}

            <input
              type="checkbox"
              checked={slot.circle}
              onChange={() => {
                update({
                  ...slot,
                  circle: !slot.circle
                });
              }} />
          </label>

          {([
            "scale",
            "x",
            "y"
          ] as const).map(field => {
            const zoom = field === "scale";

            return (
              <label key={field}>
                {t(`pets:adjust${field}`)}

                <input
                  type="range"
                  value={slot[field]}
                  min={zoom ? 0.5 : -45}
                  max={zoom ? 3 : 45}
                  step={zoom ? 0.01 : 1}
                  onChange={event => {
                    update({
                      ...slot,
                      [field]: event.target.valueAsNumber
                    });
                  }} />
              </label>
            );
          })}

          {target !== "idle" && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                update(undefined);
              }}>
              {t("pets:reuseIdle")}
            </button>
          )}
        </>
      )}
    </fieldset>
  );
}
