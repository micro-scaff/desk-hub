/**
 * 构建和补齐离线字幕资源共用同一份多语言模型及其完整性校验值。
 */
const modelSource = {
  file: "ggml-base.bin",
  url: "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin",
  size: 147_951_465,
  sha256: "60ed5bc3dd14eea856493d334349b405782ddcaf0028d4b5df4088345fba2efe"
} as const;

export default modelSource;
