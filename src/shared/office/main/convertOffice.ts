import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  writeFile
} from "node:fs/promises";
import {
  tmpdir
} from "node:os";
import {
  extname,
  join
} from "node:path";
import {
  pathToFileURL
} from "node:url";

import runOffice from "./runOffice";

// macOS 的无界面排版使用 Fontconfig，默认不会发现系统提供的中文字形。
const macFonts = `<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
  <dir>/System/Library/Fonts</dir>
  <dir>/Library/Fonts</dir>
  <dir>~/Library/Fonts</dir>
  <cachedir prefix="xdg">fontconfig</cachedir>
  <alias><family>sans-serif</family><prefer><family>PingFang SC</family><family>Hiragino Sans GB</family></prefer></alias>
</fontconfig>`;

const profile = `<?xml version="1.0" encoding="UTF-8"?>
<oor:items xmlns:oor="http://openoffice.org/2001/registry">
  <item oor:path="/org.openoffice.Office.Common/Security/Scripting">
    <prop oor:name="DisableMacrosExecution" oor:op="fuse"><value>true</value></prop>
    <prop oor:name="DisableActiveContent" oor:op="fuse"><value>true</value></prop>
    <prop oor:name="BlockUntrustedRefererLinks" oor:op="fuse"><value>true</value></prop>
  </item>
  <item oor:path="/org.openoffice.Office.Writer/Content/Update">
    <prop oor:name="Link" oor:op="fuse"><value>2</value></prop>
  </item>
</oor:items>`;

function validate(name: string, bytes: Uint8Array): string {
  const extension = typeof name === "string" ? extname(name).toLowerCase() : "";

  if (!(/^\.(?:docx?|pptx?)$/).test(extension) || !(bytes instanceof Uint8Array) || bytes.length === 0) {
    throw new Error("请添加有效的 DOC、DOCX、PPT 或 PPTX 文件。");
  }

  if (bytes.byteLength > 100 * 1024 * 1024) {
    throw new Error("单个文档不能超过 100 MB。");
  }

  const input = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  const ole = input.subarray(0, 8).toString("hex") === "d0cf11e0a1b11ae1";

  if (extension.endsWith("x")) {
    if (ole) {
      throw new Error("该文档可能已加密，请先解除密码保护或检查扩展名。");
    }

    const part = extension === ".docx" ? "word/document.xml" : "ppt/presentation.xml";

    if (input.length < 4 || input.readUInt32LE(0) !== 0x04_03_4B_50 || !input.includes(part)) {
      throw new Error("文档与扩展名不匹配，请使用有效的 DOCX 或 PPTX 文件。");
    }
  } else if (!ole) {
    throw new Error("文档格式无效，请用 Office 将文件另存为 DOCX 或 PPTX。");
  }

  return extension;
}

async function readPdf(path: string): Promise<Buffer> {
  const result = await stat(path).catch(() => {
    return undefined;
  });

  if (!result?.size) {
    throw new Error("未生成 PDF，请检查文件是否损坏、受密码保护，或 LibreOffice 是否完整安装。");
  }

  if (result.size > 256 * 1024 * 1024) {
    throw new Error("生成的 PDF 超过 256 MB，请减小原文件后重试。");
  }

  const pdf = await readFile(path);

  if (pdf.subarray(0, 5).toString() !== "%PDF-") {
    throw new Error("转换结果不是有效的 PDF，请检查文档。");
  }

  return pdf;
}

/**
 * 校验 Word 或 PPT 文件，在独立临时目录和配置下调用内置引擎排版。
 * @param executable 内置 LibreOffice 可执行文件路径。
 * @param name 原始文档名，用于校验扩展名和确定转换方式。
 * @param bytes 原始文档内容。
 * @param signal 中止写入与转换的取消信号。
 * @param cache macOS 字体缓存目录，省略时使用本次临时目录。
 * @returns 已校验文件头与大小的 PDF 字节。
 */
export default async function convertOffice(executable: string, name: string, bytes: Uint8Array, signal: AbortSignal, cache?: string): Promise<Uint8Array> {
  signal.throwIfAborted();
  const extension = validate(name, bytes);

  const directory = await mkdtemp(join(tmpdir(), "deskhub-office-"));

  try {
    const settings = join(directory, "profile");

    const source = join(directory, `document${extension}`);

    const filter = extension.startsWith(".ppt") ? "impress_pdf_Export" : "writer_pdf_Export";

    await mkdir(join(settings, "user"), {
      recursive: true
    });
    await writeFile(join(settings, "user", "registrymodifications.xcu"), profile);
    const env = {
      ...process.env
    };

    if (process.platform === "darwin") {
      env.FONTCONFIG_FILE = join(directory, "fonts.conf");
      env.XDG_CACHE_HOME = cache ?? directory;
      await writeFile(env.FONTCONFIG_FILE, macFonts);
    }

    await writeFile(source, bytes, {
      signal
    });
    await runOffice(executable, [
      `-env:UserInstallation=${pathToFileURL(settings).href}`,
      "--headless",
      "--norestore",
      "--nodefault",
      "--nofirststartwizard",
      "--convert-to",
      `pdf:${filter}`,
      "--outdir",
      directory,
      source
    ], directory, signal, env);
    signal.throwIfAborted();

    return await readPdf(join(directory, "document.pdf"));
  } finally {
    await rm(directory, {
      recursive: true,
      force: true,
      maxRetries: 3
    });
  }
}
