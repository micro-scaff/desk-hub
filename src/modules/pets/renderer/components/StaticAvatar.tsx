/** 按物种、阶段和外观缓存静态预览及头像，不挂载实时绘制会话。 */
import {
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import schema from "../../species/config";
import type IAvatarSelection from "../../types/avatar/IAvatarSelection";
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import catalog from "../../species/catalog";
import mesh from "../assets/mesh";
import modelArt from "../assets/modelArt";
import modelStage from "../assets/modelStage";
import images from "../assets/images";
import resolveConfig from "../../config/resolveConfig";

interface IProps {
  image: "avatar" | "preview";
  kind: IAvatarProps["kind"];
  stage: IAvatarProps["stage"];
  selection?: IAvatarSelection;
  render: (source: Awaited<ReturnType<typeof mesh>>, props: IAvatarProps, crop?: typeof catalog[IAvatarProps["kind"]]["portrait"]) => Promise<string>;
}

interface IThumbnail {
  key: string;
  url: string;
}

// 每个阶段仅保留最近一次外观，避免重复打开图鉴时重新解码。
const cache = new Map<string, IThumbnail>();

/**
 * 只有实绘原画和自定义外观需要渲染离线缩略图。
 * @param props 物种、外观和缩略图渲染函数。
 * @returns 不创建动画会话的图鉴预览。
 */
export default function StaticAvatar(props: IProps): JSX.Element {
  const {
    image, kind, render, selection
  } = props;

  const stage = modelStage(kind, props.stage);

  const config = resolveConfig(schema, selection?.configs?.procedural2d);

  const parameters = config?.parameters;

  const art = modelArt[kind][stage];

  const key = JSON.stringify(parameters) ?? (kind === "cat" ? "default" : undefined);

  const slot = `${kind}/${stage}/${image}`;

  const [
    current,
    setCurrent
  ] = useState(() => {
    return cache.get(slot);
  });

  useEffect(() => {
    if (!key || current?.key === key) {
      return;
    }

    let active = true;

    void mesh(kind, stage).then(async source => {
      if (!active) {
        return;
      }

      const {
        portrait
      } = art;

      const url = await render(source, {
        kind,
        pose: "idle",
        stage,
        scene: "garden",
        reduced: true,
        parameters
      }, image === "avatar" ? portrait : undefined);

      if (active) {
        const result = {
          key,
          url
        };

        cache.set(slot, result);
        setCurrent(result);
      }
    }).catch(() => {

      // 设备无法生成缩略图时继续保留离线预览。
    });

    return () => {
      active = false;
    };
  }, [
    art,
    current,
    image,
    key,
    kind,
    parameters,
    render,
    slot,
    stage
  ]);

  return (
    <img
      alt=""
      draggable={false}
      src={current && current.key === key ? current.url : images(kind, image, stage)} />
  );
}
