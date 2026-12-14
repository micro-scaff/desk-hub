import {
  processImage as recognize
} from "@/modules/ocr/services/engine";
import {
  processImage as cutout
} from "@/modules/id-photo/services/engine";

process.parentPort.on("message", async ({
  data
}) => {
  try {
    const run = data.tool === "ocr" ? recognize : cutout;

    const result = await run(data.bytes, data.modelDir);

    process.parentPort.postMessage({
      id: data.id,
      result
    });
  } catch (error) {
    console.error(error);
    process.parentPort.postMessage({
      id: data.id,
      error: "本地处理失败，请检查模型文件或尝试其他图片。"
    });
  }
});
