/** 统一真实模型的动画、静态缩略图与兼容降级。 */
import {
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";
import type {
  JSX
} from "react";

import t from "../../i18";
import Fallback, {
  Layered,
  thumbnail
} from "../canvas2d";
import schema from "../../species/config";
import catalog from "../../species/catalog";
import images from "../assets/images";
import mesh from "../assets/mesh";
import StaticAvatar from "./StaticAvatar";
import modelStage from "../assets/modelStage";
import useMotionSettings from "../hooks/useMotionSettings";
import PixiAvatar from "../pixi/PixiAvatar";
import resolveConfig from "../../config/resolveConfig";
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import type IAvatarSelection from "../../types/avatar/IAvatarSelection";
import styles from "./AvatarHost.module.css";

interface IProps extends IAvatarProps {
  grouped?: boolean;
  overlay?: JSX.Element;
  selection?: IAvatarSelection;
  image?: "avatar" | "preview";
}

/**
 * 依次尝试图形加速、二维和静态渲染。
 * @param props 宠物档案及当前姿态。
 * @param props.grouped 是否与其他桌宠共用绘制调度。
 * @param props.overlay 与模型共用同一坐标范围的调试图层。
 * @param props.selection 已保存或正在调整的外观。
 * @returns 当前可用的渲染表面。
 */
function View({
  grouped, selection, overlay, ...props
}: IProps): JSX.Element {
  const {
    kind, onReady, onError
  } = props;

  const config = selection?.configs?.procedural2d;

  const parameters = useMemo(() => {
    return config === undefined ? schema.defaults(kind) : resolveConfig(schema, config)?.parameters;
  }, [
    kind,
    config
  ]);

  const [
    engine,
    setEngine
  ] = useState<"pixi" | "fallback" | "legacy" | "image">("pixi");

  const [
    loading,
    setLoading
  ] = useState(true);

  const {
    reduced, refreshKey
  } = useMotionSettings(props);

  const stage = modelStage(kind, props.stage);

  const load = useCallback((id: IAvatarProps["kind"]) => {
    return mesh(id, stage);
  }, [
    stage
  ]);

  const ready = useCallback(() => {
    setLoading(false);
    onReady?.();
  }, [
    onReady
  ]);

  const message = parameters === undefined ? t("pets:invalidAvatar") : (engine === "image" ? t("pets:avatarArt_canvas") : undefined);

  useEffect(() => {
    if (message) {
      onError?.(message);
    }
  }, [
    message,
    onError
  ]);

  const input = {
    ...props,
    parameters,
    reduced: props.reduced || reduced,
    onReady: ready
  };

  return (
    <span
      className={styles.host}
      aria-busy={!message && loading}>
      {!message && engine === "pixi" && (
        <PixiAvatar
          grouped={grouped}
          {...input}
          loading={() => {
            return setLoading(true);
          }}
          onError={() => {
            setLoading(true);
            setEngine("fallback");
          }} />
      )}

      {!message && engine === "fallback" && (
        <Layered
          {...input}
          load={load}
          refreshKey={refreshKey}
          onError={() => {
            setEngine(kind === "dog" ? "legacy" : "image");
          }} />
      )}

      {!message && engine === "legacy" && (
        <Fallback
          {...input}
          kind={catalog[kind].anatomy}
          onError={() => {
            return setEngine("image");
          }} />
      )}

      {!message && overlay}

      {message && (
        <img
          alt=""
          title={message}
          data-left={props.facing === "left"}
          src={images(kind, "preview", stage)} />
      )}
    </span>
  );
}

/**
 * 切换物种或年龄时重新绑定图集与骨架，同一阶段内复用绘制会话。
 * @param props 外观、成长阶段、动作及临时对照设置。
 * @returns 一个活动渲染器或静态兜底图。
 */
export default function AvatarHost(props: IProps): JSX.Element {
  const key = `${props.kind}/${modelStage(props.kind, props.stage)}`;

  if (props.image) {
    return (
      <StaticAvatar
        key={key}
        {...props}
        image={props.image}
        render={thumbnail} />
    );
  }

  return (
    <View
      key={key}
      {...props} />
  );
}
