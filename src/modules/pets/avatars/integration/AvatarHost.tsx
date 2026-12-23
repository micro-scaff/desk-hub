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

import modelCat from "../../../../../resources/pets/3D/cat.png";
import modelDog from "../../../../../resources/pets/3D/dog.png";
import cat from "../../../../../resources/pets/2D/cat.png";
import dog from "../../../../../resources/pets/2D/dog.png";
import type IAvatarProps from "../contracts/IAvatarProps";
import type IAvatarSelection from "../contracts/IAvatarSelection";
import useModule from "./useModule";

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
  const type = selection?.active ?? "procedural2d";

  const api = useModule(type);

  const config = selection?.configs?.[type];

  const {
    kind, onError
  } = props;

  const parameters = useMemo(() => {
    if (!api) {
      return;
    }

    if (!config) {
      return api.defaults(kind);
    }

    return config.version === 1 && api.valid(config.parameters) ? config.parameters : undefined;
  }, [
    kind,
    config,
    api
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

  const message = api === null || (api && !parameters) ? t("pets:invalidAvatar")
    : (failure && failure.parameters === parameters ? failure.message : "");

  useEffect(() => {
    if (message) {
      onError?.(message);
    }
  }, [
    message,
    onError
  ]);

  if (!api || !parameters || message) {
    return (
      <img
        alt=""
        title={message}
        style={{
          width: "100%",
          display: "block"
        }}
        src={type === "model3d" ? (kind === "cat" ? modelCat : modelDog) : (kind === "cat" ? cat : dog)} />
    );
  }

  return (
    <api.Renderer
      {...props}
      parameters={parameters}
      onError={fail}
      paused={props.paused || hidden}
      reduced={reduced || props.reduced} />
  );
}
