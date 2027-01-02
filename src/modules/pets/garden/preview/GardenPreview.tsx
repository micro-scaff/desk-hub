/** 维护各物种的临时预览、指针追踪和骨架叠层。 */
import {
  useCallback,
  useMemo,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import type ICatInput from "../../model/cat/runtime/ICatInput";
import type IGardenPreview from "../components/PetGarden/IGardenPreview";
import petRules from "../../config/petRules";
import CatBones from "../../model/cat/preview/CatBones";
import modelArt from "../../renderer/assets/modelArt";
import styles from "./PreviewControls.module.css";
import CatIllustration from "../../model/cat/preview/CatIllustration";
import PreviewControls from "./PreviewControls";
import type IModelPreview from "./IModelPreview";
import useGardenGaze from "./useGardenGaze";

type TInspect = NonNullable<ICatInput["onCatFrame"]>;

/**
 * 随庭院的显示状态启动视线采样和桌面试放，照顾反馈优先于动作试播。
 * @param props 实际档案、可见性与庭院渲染入口。
 * @returns 使用阶段原画或可动模型的庭院。
 */
export default function GardenPreview(props: IGardenPreview): JSX.Element {
  const {
    kind, active, pet, reacting
  } = props;

  const [
    preview,
    setPreview
  ] = useState<IModelPreview>();

  const {
    gaze, petRef, gardenRef
  } = useGardenGaze(active && !preview?.art);

  const stage = preview?.stage ?? props.stage;

  const size = petRules.desktopSize(stage, pet.desktopScale);

  const action = reacting ? undefined : preview?.action;

  const debug = reacting ? undefined : preview?.debug;

  const bonesRef = useRef<TInspect>(null);

  const inspect = useCallback<TInspect>(parts => {
    bonesRef.current?.(parts);
  }, []);

  const refreshKey = useMemo(() => {
    return [
      action,
      debug
    ];
  }, [
    action,
    debug
  ]);

  /**
   * 保持真实模型的同一绘制会话，只有原画比对时才切换到静态图片。
   * @param avatar 庭院提供的完整模型。
   * @returns 加载成功的原画或真实模型。
   */
  function decorate(avatar: JSX.Element): JSX.Element {
    if (kind !== "cat") {
      return (
        <img
          alt=""
          data-model-art={stage}
          className={styles.original}
          draggable={false}
          src={modelArt[kind][stage].src} />
      );
    }

    return (
      <CatIllustration
        key={stage}
        stage={stage}>
        {avatar}
      </CatIllustration>
    );
  }

  return props.children({
    stage,
    gardenRef,
    petRef,
    previewing: Boolean(preview),
    width: preview?.actual ? size : undefined,
    decorate: preview?.art && !reacting ? decorate : undefined,
    overlay: debug?.rig ? <CatBones ref={bonesRef} /> : undefined,
    input: {
      gaze,
      action: kind === "cat" ? undefined : action,
      catAction: kind === "cat" ? action : undefined,
      catDebug: debug,
      onCatFrame: debug?.rig ? inspect : undefined,
      refreshKey
    },
    controls: (
      <PreviewControls
        kind={kind}
        preview={preview}
        stage={stage}
        active={active && !reacting}
        sync={active && pet.roaming}
        size={size}
        change={setPreview} />
    )
  });
}
