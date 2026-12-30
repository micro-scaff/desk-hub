import {
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import schema from "@/modules/pets/species/config";

import type IAvatarSelection from "../contracts/IAvatarSelection";
import type IAvatarProps from "../contracts/IAvatarProps";
import catalog from "../species/catalog";
import mesh from "./mesh";
import images from "./images";
import resolveConfig from "./resolveConfig";

interface IProps {
  image: "avatar" | "preview";
  kind: IAvatarProps["kind"];
  selection?: IAvatarSelection;
  render: (source: Awaited<ReturnType<typeof mesh>>, props: IAvatarProps, crop?: typeof catalog[IAvatarProps["kind"]]["portrait"]) => Promise<string>;
}

interface IThumbnail {
  key: string;
  url: string;
}

// 每个物种最多保留一个头像和一张全身缩略图，避免重复打开图鉴时重新解码。
const cache = new Map<string, IThumbnail>();

/**
 * 图鉴只展示静态图片。保存过的外观按实际色区和种子单次生成，默认外观直接使用随包预览。
 * @param props 物种、外观和缩略图渲染函数。
 * @returns 不创建动画会话的图鉴预览。
 */
export default function StaticAvatar(props: IProps): JSX.Element {
  const {
    image, kind, render, selection
  } = props;

  const config = resolveConfig(schema, selection?.configs?.procedural2d);

  const parameters = config?.parameters;

  const key = JSON.stringify(parameters);

  const slot = `${kind}/${image}`;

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

    void mesh(kind).then(async source => {
      if (!active) {
        return;
      }

      const url = await render(source, {
        kind,
        pose: "idle",
        stage: 0,
        scene: "garden",
        reduced: true,
        parameters
      }, image === "avatar" ? catalog[kind].portrait : undefined);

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
    current,
    image,
    key,
    kind,
    parameters,
    render,
    slot
  ]);

  return (
    <img
      alt=""
      draggable={false}
      src={current && current.key === key ? current.url : images(kind, image)} />
  );
}
