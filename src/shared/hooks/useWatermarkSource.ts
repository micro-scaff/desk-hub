import {
  useRef,
  useState
} from "react";

import {
  decodeImage,
  validateSource,
  describeError
} from "@/shared/utils/image";

import type {
  IWatermark
} from "../utils/watermark";

interface ISource {
  imageMode: boolean;
  setImageMode: (mode: boolean) => void;
  text: string;
  setText: (value: string) => void;
  color: string;
  setColor: (value: string) => void;
  image?: HTMLCanvasElement;
  loading: boolean;
  error: string;
  load: (file: File) => Promise<void>;
  content: string | HTMLCanvasElement;
}

/**
 * 文本和图片分开保留，切换水印类型时不用重新输入或选文件。
 * @param initial 编辑已有水印时使用的初始值。
 * @returns 素材类型、文字与图片状态和更新方法。
 */
export default function useWatermarkSource(initial?: IWatermark): ISource {
  const content = initial?.content;

  const [
    imageMode,
    setImageMode
  ] = useState(typeof content === "object");

  const [
    text,
    setText
  ] = useState(typeof content === "string" ? content : "");

  const [
    color,
    setColor
  ] = useState(initial?.color ?? "#ffffff");

  const [
    image,
    setImage
  ] = useState<HTMLCanvasElement | undefined>(typeof content === "object" ? content : undefined);

  const [
    loading,
    setLoading
  ] = useState(false);

  const [
    message,
    setMessage
  ] = useState("");

  const sequenceRef = useRef(0);

  async function load(file: File): Promise<void> {
    const request = ++sequenceRef.current;

    setImageMode(true);
    setLoading(true);
    setMessage("");

    try {
      validateSource(file);

      const decoded = await decodeImage(file);

      // 连续拖入多个文件时，只采用最后一次选择的结果。
      if (request === sequenceRef.current) {
        setImage(decoded);
      }
    } catch (error) {
      if (request === sequenceRef.current) {
        setImage(undefined);
        setMessage(describeError(error));
      }
    } finally {
      if (request === sequenceRef.current) {
        setLoading(false);
      }
    }
  }

  return {
    imageMode,
    setImageMode,
    text,
    setText,
    color,
    setColor,
    image,
    loading,
    error: message,
    load,
    content: imageMode ? (loading ? "" : image ?? "") : text.trim()
  };
}
