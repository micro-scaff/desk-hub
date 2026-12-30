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
import Fallback from "@/shared/avatar2d";
import schema from "@/shared/avatar/config";

import cat from "../assets/2D/cat.png";
import dog from "../assets/2D/dog.png";
import LiveAvatar from "../live2d/LiveAvatar";
import resolveConfig from "./resolveConfig";
import type IAvatarProps from "../contracts/IAvatarProps";
import type IAvatarSelection from "../contracts/IAvatarSelection";
import styles from "./AvatarHost.module.css";

type TProps = IAvatarProps & { selection?: IAvatarSelection };

function View({
  selection, ...props
}: TProps): JSX.Element {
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
  ] = useState<"live" | "fallback" | "image">("live");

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
      {!message && engine === "live" && (
        <LiveAvatar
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
        <Fallback
          {...input}
          onError={() => {
            return setEngine("image");
          }} />
      )}

      {(message || loading) && (
        <img
          alt=""
          title={message}
          data-left={props.facing === "left"}
          src={kind === "cat" ? cat : dog} />
      )}
    </span>
  );
}

/**
 * 统一庭院、头像、桌面和预览的渲染决策。切换物种重新探测，临时选择不进入存档。
 * @param props 旧版外观配置与当前动作意图。
 * @returns 一个活动渲染器或静态兜底图。
 */
export default function AvatarHost(props: TProps): JSX.Element {
  return (
    <View
      key={props.kind}
      {...props} />
  );
}
