/**
 * 渲染录制来源缩略图，用完整图像尺寸标识遮挡框的坐标依据。
 */
import {
  useState
} from "react";
import type {
  CSSProperties,
  SyntheticEvent
} from "react";

import {
  Camera
} from "lucide-react";

import type {
  IBox,
  IOptions,
  ISource,
  ISetup
} from "../../types";
import message from "../../utils/message";
import maskIssue from "../../utils/setup/maskIssue";
import styles from "./preview.module.css";
import useOverlayDrag from "../../hooks/useOverlayDrag";

interface IProps extends ISetup {
  source: ISource;
  mask: boolean;
}

function layout({
  x, y, width, height
}:IBox):CSSProperties {
  return {
    left: `${x * 100}%`,
    top: `${y * 100}%`,
    width: `${width * 100}%`,
    height: `${height * 100}%`
  };
}

function cameraRect(box:IBox, aspect:number):IBox {
  const diameter = Math.min(box.width * aspect, box.height);

  const width = diameter / aspect;

  return {
    x: box.x + (box.width - width) / 2,
    y: box.y + (box.height - diameter) / 2,
    width,
    height: diameter
  };
}

/**
 * 按原图宽高比渲染裁剪区，摄像头和水印可使用鼠标拖动或方向键调整。
 * @param props 源信息、遮挡模式与更新入口。
 * @returns 原图缩略图及可编辑的覆盖层。
 */
export default function SourceFrame(props:IProps):React.JSX.Element {
  const {
    value: v, source, mask
  } = props;

  const [
    loaded,
    setLoaded
  ] = useState<{
    image: string;
    size: NonNullable<IOptions["maskSource"]>;
  }>();

  const size = loaded?.image === source.image ? loaded.size : undefined;

  const ratio = size ? size.width / size.height : 16 / 9;

  const {
    events, box, moveByKey
  } = useOverlayDrag(props, mask, size);

  /**
   * 使用图像原始大小，缩放预览或裁剪选区不改变遮挡的来源标识。
   * @param event 来源缩略图加载事件。
   * @returns {void} 无返回值。
   */
  function load(event: SyntheticEvent<HTMLImageElement>): void {
    const {
      naturalWidth: width, naturalHeight: height
    } = event.currentTarget;

    const next = {
      id: source.id,
      width,
      height
    };

    const issue = maskIssue(v, next);

    if (issue) {
      props.warn(message(issue));
    }

    setLoaded(width && height ? {
      image: source.image,
      size: next
    } : undefined);
  }

  const region = v.region ?? {
    x: 0,
    y: 0,
    width: 1,
    height: 1
  };

  const aspect = ratio * region.width / region.height;

  const masks = new Map(v.masks.map(rect => {
    return [
      JSON.stringify(rect),
      rect
    ];
  }));

  return (
    <div
      className={styles.crop}
      style={{
        aspectRatio: aspect,
        width: `min(100%, ${aspect * 100}cqh)`
      }}
      data-mask={mask}
      {...events}>
      <img
        alt={source.name}
        draggable={false}
        src={source.image}
        onLoad={load}
        style={layout({
          x: -region.x / region.width,
          y: -region.y / region.height,
          width: 1 / region.width,
          height: 1 / region.height
        })} />

      {v.camera && (
        <button
          title={message("move")}
          type="button"
          aria-label={message("camera")}
          data-move="cameraBox"
          data-circle={v.circle}
          onKeyDown={moveByKey("cameraBox")}
          style={layout(v.circle ? cameraRect(v.cameraBox, aspect) : v.cameraBox)}>
          <Camera size={20} />
        </button>
      )}

      {(v.watermark || v.watermarkImage || v.watermarkTime) && (
        <button
          type="button"
          title={message("move")}
          aria-label={message("watermark")}
          data-move="watermarkBox"
          onKeyDown={moveByKey("watermarkBox")}
          style={layout(v.watermarkBox)}>
          {v.watermarkImage && (
            <img
              src={v.watermarkImage}
              draggable={false}
              alt="" />
          )}

          {v.watermark}
          {" "}
          {v.watermarkTime && message("watermarkTime")}
        </button>
      )}

      {Array.from(masks, ([
        id,
        rect
      ]) => {
        return (
          <i
            key={id}
            style={layout(rect)} />
        );
      })}

      {box && <i style={layout(box)} />}
    </div>
  );
}
