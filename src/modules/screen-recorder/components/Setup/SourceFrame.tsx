/**
 * 渲染录制来源缩略图，用完整图像尺寸标识遮挡框的坐标依据。
 */
import {
  useRef
} from "react";

import {
  Camera
} from "lucide-react";

import type {
  IBox,
  ISource,
  ISetup,
  IMaskEditor
} from "../../types";
import boxStyle from "../../utils/setup/boxStyle";
import message from "../../utils/message";
import MaskLayer from "./MaskLayer";
import styles from "./preview.module.css";
import useOverlayDrag from "../../hooks/useOverlayDrag";

interface IProps extends ISetup {
  source: ISource;
  editor: IMaskEditor;
}

/**
 * 将相对取景器的画中画矩形换算为内切圆的外框。
 * @param box 画中画矩形。
 * @param aspect 取景器宽高比。
 * @returns 居中圆形摄像头的相对位置。
 */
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
 * 按原图宽高比渲染裁剪区，摄像头和水印可在预览画面上拖动定位。
 * @param props 源信息、遮挡模式与更新入口。
 * @returns 原图缩略图及可编辑的覆盖层。
 */
export default function SourceFrame(props:IProps):React.JSX.Element {
  const {
    value: v, source, editor
  } = props;

  const imageRef = useRef<HTMLImageElement>(null);

  const {
    active: mask, size, load
  } = editor;

  const ratio = size ? size.width / size.height : 16 / 9;

  const {
    events, box, editing
  } = useOverlayDrag(props, mask, size, editor);

  const region = v.region ?? {
    x: 0,
    y: 0,
    width: 1,
    height: 1
  };

  const aspect = ratio * region.width / region.height;

  const masks = [
    ...v.masks
  ];

  if (mask && box) {
    masks[editing ?? masks.length] = box;
  }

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
        ref={imageRef}
        alt={source.name}
        draggable={false}
        src={source.image}
        onLoad={load}
        style={boxStyle({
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
          disabled={mask}
          data-circle={v.circle}
          style={boxStyle(v.circle ? cameraRect(v.cameraBox, aspect) : v.cameraBox)}>
          <Camera size={20} />
        </button>
      )}

      {(v.watermark || v.watermarkImage || v.watermarkTime) && (
        <button
          type="button"
          title={message("move")}
          aria-label={message("watermark")}
          data-move="watermarkBox"
          disabled={mask}
          style={boxStyle(v.watermarkBox)}>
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

      {masks.length > 0 && (
        <MaskLayer
          editor={editor}
          masks={masks}
          region={region}
          image={imageRef} />
      )}
    </div>
  );
}
