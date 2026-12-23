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

import registry from "./registry";
import resolveFallback from "./resolveFallback";
import resolveConfig from "./resolveConfig";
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
  const type = selection?.active ?? registry.defaultId;

  const api = useModule(type);

  const config = selection?.configs?.[type];

  const {
    kind, onError
  } = props;

  const parameters = useMemo(() => {
    if (!api || !registry.has(type)) {
      return;
    }

    const schema = registry.configs[type];

    return config === undefined ? schema.defaults(kind) : resolveConfig(schema, config)?.parameters;
  }, [
    kind,
    type,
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

  const status = api?.availability();

  let message = failure?.parameters === parameters ? failure?.message : undefined;

  if (api === null || (api && parameters === undefined)) {
    message = t("pets:invalidAvatar");
  } else if (status && !status.available) {
    message = status.reason ?? t("pets:invalidAvatar");
  }

  useEffect(() => {
    if (message) {
      onError?.(message);
    }
  }, [
    message,
    onError
  ]);

  if (!api || parameters === undefined || message) {
    return (
      <img
        alt=""
        title={message}
        style={{
          width: "100%",
          display: "block"
        }}
        src={resolveFallback(type, kind)} />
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
