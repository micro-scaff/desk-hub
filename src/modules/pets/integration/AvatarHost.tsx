import {
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";
import type {
  JSX
} from "react";

import t from "@/i18";
import Fallback, {
  Layered,
  thumbnail
} from "@/shared/avatar2d";
import schema from "@/modules/pets/species/config";

import catalog from "../species/catalog";
import images from "./images";
import mesh from "./mesh";
import StaticAvatar from "./StaticAvatar";
import PixiAvatar from "../pixi/PixiAvatar";
import resolveConfig from "./resolveConfig";
import type IAvatarProps from "../contracts/IAvatarProps";
import type IAvatarSelection from "../contracts/IAvatarSelection";
import styles from "./AvatarHost.module.css";

interface IProps extends IAvatarProps {
  grouped?: boolean;
  selection?: IAvatarSelection;
  image?: "avatar" | "preview";
}

function View({
  grouped, selection, ...props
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

  const [
    media
  ] = useState(() => {
    return window.matchMedia("(prefers-reduced-motion: reduce)");
  });

  const [
    reduced,
    setReduced
  ] = useState(media.matches);

  useEffect(() => {
    const update = (): void => {
      return setReduced(media.matches);
    };

    media.addEventListener("change", update);

    return () => {
      return media.removeEventListener("change", update);
    };
  }, [
    media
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
          load={mesh}
          onError={() => {
            setEngine(catalog[kind].skeleton === "companion" ? "legacy" : "image");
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

      {message && (
        <img
          alt=""
          title={message}
          data-left={props.facing === "left"}
          src={images(kind, "preview")} />
      )}
    </span>
  );
}

/**
 * 统一庭院、头像、桌面和预览的渲染决策。切换物种重新探测，临时选择不进入存档。
 * @param props 旧版外观配置与当前动作意图。
 * @returns 一个活动渲染器或静态兜底图。
 */
export default function AvatarHost(props: IProps): JSX.Element {
  if (props.image) {
    return (
      <StaticAvatar
        key={props.kind}
        selection={props.selection}
        kind={props.kind}
        image={props.image}
        render={thumbnail} />
    );
  }

  return (
    <View
      key={props.kind}
      {...props} />
  );
}
