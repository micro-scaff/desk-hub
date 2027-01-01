/**
 * 为隐私遮挡记录当前录制来源的完整缩略图尺寸。
 */
import {
  useState
} from "react";
import type {
  SyntheticEvent
} from "react";

import type {
  IMaskEditor,
  IOptions,
  ISetup,
  ISource
} from "../types";
import message from "../utils/message";
import maskIssue from "../utils/setup/maskIssue";

/**
 * 来源或缩略图变化时，等新图像加载完毕再允许添加遮挡。
 * @param setup 录制配置与错误提示方法。
 * @param source 正在显示的录制来源。
 * @returns 已加载缩略图的尺寸及图片加载回调。
 */
export default function useSourceSize(setup: ISetup, source?: ISource): Pick<IMaskEditor, "size" | "load"> {
  const {
    value, warn
  } = setup;

  const [
    loaded,
    setLoaded
  ] = useState<{
    image: string;
    size: NonNullable<IOptions["maskSource"]>;
  }>();

  const size = loaded && loaded.image === source?.image && loaded.size.id === source.id ? loaded.size : undefined;

  /**
   * 保存已解码的完整缩略图尺寸，确保按钮添加和拖动框选的坐标依据一致。
   * @param event 来源缩略图加载事件。
   * @returns {void} 无返回值。
   */
  function load(event: SyntheticEvent<HTMLImageElement>): void {
    if (!source) {
      return;
    }

    const {
      naturalWidth: width, naturalHeight: height
    } = event.currentTarget;

    const next = {
      id: source.id,
      width,
      height
    };

    const issue = maskIssue(value, next);

    if (issue) {
      warn(message(issue));
    }

    setLoaded(width && height ? {
      image: source.image,
      size: next
    } : undefined);
  }

  return {
    size,
    load
  };
}
