/** 在庭院中展示当前宠物、物种专属预览、互动反馈和桌面漫游开关。 */
import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Heart
} from "lucide-react";

import t from "@/i18";

import AvatarHost from "../../integration/AvatarHost";
import CatGarden from "../../model/cat/preview/CatGarden";
import useReaction from "../hooks/useReaction";
import usePetting from "../hooks/usePetting";
import type IGarden from "./IGarden";
import type IGardenPreview from "./IGardenPreview";
import RoamingControls from "./RoamingControls";
import styles from "./PetGarden.module.css";

const previews: Partial<Record<IGarden["kind"], (props: IGardenPreview) => JSX.Element>> = {
  cat: CatGarden
};

/**
 * 轻触宠物会显示爱心，试看年龄与真实成长和照顾反馈分开维护。
 * @param props 当前庭院与互动信息。
 * @returns 庭院和桌面开关。
 */
export default function PetGarden(props: IGarden): JSX.Element {
  const {
    kind, pet, stage, active, stageLabel
  } = props;

  const reaction = useReaction(kind, stageLabel);

  const Preview = previews[kind];

  const [
    error,
    setError
  ] = useState("");

  const [
    touch,
    petting
  ] = usePetting();

  /**
   * 保留统一的照顾反馈和漫游设置，允许物种覆盖当前显示参数。
   * @param display 专属预览传入的临时视图设置。
   * @returns 具有共同操作区的庭院。
   */
  const render: IGardenPreview["children"] = display => {
    const age = display?.stage ?? stage;

    // 实际像素模式需预留顶部工具栏和原有的 8% 脚底留白，高倍缩放时由页面滚动。
    const minimum = display?.width ? Math.max(250, Math.ceil((display.width + 64) / .92)) : undefined;

    const avatar = (
      <AvatarHost
        {...display?.input}
        overlay={display?.overlay}
        scene="garden"
        paused={!active}
        onError={setError}
        onReady={() => {
          setError("");
        }}
        selection={pet.avatar}
        kind={kind}
        stage={age}
        petting={touch > 0}
        pose={reaction?.pose ?? (touch ? "pet" : "idle")} />
    );

    return (
      <div
        ref={display?.gardenRef}
        className={styles.garden}
        style={{
          minHeight: minimum
        }}>
        {display?.controls}

        <RoamingControls
          {...props}
          previewing={Boolean(display?.previewing)} />

        <button
          ref={display?.petRef}
          className={styles.pet}
          type="button"
          aria-label={t("pets:pet", {
            value1: String(pet.name)
          })}
          data-stage={age}
          style={display?.previewing ? {
            width: display.width,
            maxWidth: "calc(92cqh - 64px)"
          } : undefined}
          onClick={petting}>
          {display?.decorate ? display.decorate(avatar) : avatar}

          {touch > 0 && (
            <span
              className={styles.hearts}
              key={touch}>
              <Heart />
              <Heart />
              <Heart />
            </span>
          )}
        </button>

        <span
          className={styles.bubble}
          role="status">
          {reaction?.message ?? error}
        </span>
      </div>
    );
  };

  return Preview ? (
    <Preview
      active={active}
      pet={pet}
      stage={stage}
      reacting={Boolean(reaction)}>
      {render}
    </Preview>
  ) : render();
}
