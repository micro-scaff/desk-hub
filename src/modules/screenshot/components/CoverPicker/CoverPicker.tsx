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

/** 选好素材后直接在原图上拖框，可以连续遮挡多个区域。 */
export default function CoverPicker({
  tool, setTool, setNotice
}: Pick<IToolPickerProps, "tool" | "setTool" | "setNotice">): JSX.Element {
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
    tool
  ]);

  async function choose(file: File): Promise<void> {
    const request = ++revisionRef.current.value;

    try {
      validateSource(file);
      const cover = await decodeImage(file);

      if (request === revisionRef.current.value) {
        setTool({
          cover
        });
        setNotice("在选区内拖动，用图片遮挡内容");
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
        aria-label="选择遮挡图片"
        onChange={event => {
          const file = event.target.files?.item(0);

          event.target.value = "";

          if (file) {
            void choose(file);
          }
        }} />

      <button
        type="button"
        aria-label="图片遮挡"
        aria-pressed={typeof tool === "object"}
        title="图片遮挡（选择图片后拖动框选）"
        onClick={() => {
          return inputRef.current?.click();
        }}>
        <ImageIcon />
      </button>
    </>
  );
}
