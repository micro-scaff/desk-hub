import {
  useRef,
  useState
} from "react";

import {
  decodeImage,
  describeError
} from "@/shared/utils/image";

import {
  validateSource
} from "../utils/drawing";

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

/** 文本和图片分开保留，切换水印类型时不用重新输入或选文件。 */
export default function useWatermarkSource(): ISource {
  const [
    imageMode,
    setImageMode
  ] = useState(false);

  const [
    text,
    setText
  ] = useState("");

  const [
    color,
    setColor
  ] = useState("#ffffff");

  const [
    image,
    setImage
  ] = useState<HTMLCanvasElement>();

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
