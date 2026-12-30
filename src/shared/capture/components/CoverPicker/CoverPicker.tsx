import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  JSX
} from "react";

import {
  Image as ImageIcon
} from "lucide-react";

import t from "@/i18";
import {
  decodeImage,
  describeError
} from "@/shared/utils/image";

import type {
  IToolPickerProps
} from "../../types";
import {
  validateSource
} from "../../utils/drawing";

/**
 * 选好素材后直接在原图上拖框，可以连续遮挡多个区域。
 * @param props 遮挡素材与标注编辑状态。
 * @param props.tool 当前使用的工具。
 * @param props.setTool 切换遮挡工具的回调。
 * @param props.setNotice 展示素材读取提示的回调。
 * @param props.kind 当前编辑的标注种类。
 * @param props.objects 选中的标注。
 * @param props.marks 画板上的全部标注。
 * @param props.replace 提交替换后标注列表的回调。
 * @returns 遮挡素材选择与替换控件。
 */
export default function CoverPicker({
  tool, setTool, setNotice, kind, objects, marks, replace
}: IToolPickerProps): JSX.Element {
  const target = typeof kind === "object" && objects.length === 1 ? objects[0] : undefined;

  const label = target ? "替换遮挡图片" : "图片遮挡";

  const inputRef = useRef<HTMLInputElement>(null);

  const revisionRef = useRef({
    value: 0
  });

  useLayoutEffect(() => {
    const revision = revisionRef.current;

    return () => {

      // 加载较大的图片时切换工具，不能让之前的结果抢回焦点。
      revision.value++;
    };
  }, [
    tool,
    target,
    marks
  ]);

  async function choose(file: File): Promise<void> {
    const request = ++revisionRef.current.value;

    try {
      validateSource(file);
      const cover = await decodeImage(file);

      if (request === revisionRef.current.value) {
        if (target && target.tool !== "watermark") {
          replace(marks.map(mark => {
            return mark === target
              ? {
                ...target,
                tool: {
                  cover
                }
              }
              : mark;
          }));

          return;
        }

        setTool({
          cover
        });
        setNotice(t("common:dragWithinTheSelectionToCoverContentWith"));
      }
    } catch (error) {
      if (request === revisionRef.current.value) {
        setNotice(describeError(error));
      }
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        hidden
        type="file"
        accept="image/png,image/jpeg,image/webp"
        aria-label={t("common:selectCoverImage")}
        onChange={event => {
          const file = event.target.files?.item(0);

          event.target.value = "";

          if (file) {
            void choose(file);
          }
        }} />

      <button
        type="button"
        aria-label={label}
        aria-pressed={typeof tool === "object"}
        title={t((target) ? "common:replaceCoverImage" : "common:imageCoverSelectAnImageThenDragTo")}
        onClick={() => {
          return inputRef.current?.click();
        }}>
        <ImageIcon />
      </button>
    </>
  );
}
