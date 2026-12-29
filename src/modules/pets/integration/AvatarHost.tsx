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

import cat from "../assets/2D/cat.png";
import dog from "../assets/2D/dog.png";
import {
  Cartoon
} from "../procedural2d";
import schema from "../procedural2d/config";
import resolveConfig from "./resolveConfig";
import type IAvatarProps from "../contracts/IAvatarProps";
import type IAvatarSelection from "../contracts/IAvatarSelection";

type TProps = IAvatarProps & { selection?: IAvatarSelection };

/**
 * 每个实例独立监听动态偏好和可见性，加载失败暂用静态图，保留配置。
 * @param props 形象选择、姿态和预览回调。
 * @param props.selection 已保存外观或预览草稿。
 * @returns 当前形象或随包静态兜底图。
 */
export default function AvatarHost({
  selection, ...props
}: TProps): JSX.Element {
  const config = selection?.configs?.procedural2d;

  const {
    kind, onError
  } = props;

  const parameters = useMemo(() => {
    return config === undefined ? schema.defaults(kind) : resolveConfig(schema, config)?.parameters;
  }, [
    kind,
    config
  ]);

  const [
    failure,
    setFailure
  ] = useState<{parameters: unknown;
message: string;}>();

  const [
    reduced,
    setReduced
  ] = useState(() => {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  const [
    hidden,
    setHidden
  ] = useState(document.hidden);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");

    const refresh = (): void => {
      setReduced(media.matches);
      setHidden(document.hidden);
    };

    media.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      media.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const fail = useCallback((message:string) => {
    setFailure({
      parameters,
      message
    });
  }, [
    parameters
  ]);

  let message = failure?.parameters === parameters ? failure?.message : undefined;

  if (parameters === undefined) {
    message = t("pets:invalidAvatar");
  } else if (typeof CanvasRenderingContext2D === "undefined") {
    message = t("pets:avatarArt_canvas");
  }

  useEffect(() => {
    if (message) {
      onError?.(message);
    }
  }, [
    message,
    onError
  ]);

  if (message) {
    return (
      <img
        alt=""
        title={message}
        style={{
          width: "100%",
          display: "block"
        }}
        src={kind === "cat" ? cat : dog} />
    );
  }

  return (
    <Cartoon
      {...props}
      parameters={parameters}
      onError={fail}
      paused={props.paused || hidden}
      reduced={reduced || props.reduced} />
  );
}
