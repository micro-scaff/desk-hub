import {
  execFileSync
} from "node:child_process";
import {
  createHash,
  randomUUID
} from "node:crypto";
import {
  createReadStream,
  existsSync,
  mkdirSync,
  renameSync,
  rmSync
} from "node:fs";
import {
  join,
  resolve
} from "node:path";

async function verify(path, hash) {
  const digest = createHash("sha256");

  for await (const chunk of createReadStream(path)) {
    digest.update(chunk);
  }

  if (digest.digest("hex") !== hash) {
    throw new Error(`LibreOffice 安装文件校验失败：${path}`);
  }
}

/** 开发仓库和 CI 只缓存官方原始包。每次打包都重新校验，再展开到应用资源目录。 */
export default async function downloadOffice({
  name, hash, urls
}, cache = resolve(".cache/libreoffice")) {
  mkdirSync(cache, {
    recursive: true
  });
  const path = join(cache, name);

  if (existsSync(path)) {
    await verify(path, hash);

    return path;
  }

  const temp = `${path}.${randomUUID()}.part`;

  const errors = [];

  for (const url of urls) {
    try {
      console.info(`下载构建依赖 ${url}`);
      execFileSync(process.platform === "win32" ? "curl.exe" : "curl", [
        "--proto",
        "=https",
        "--fail",
        "--silent",
        "--show-error",
        "--location",
        "--connect-timeout",
        "20",
        "--max-time",
        "900",
        "--retry",
        "2",
        "--output",
        temp,
        url
      ], {
        stdio: "inherit"
      });

      // eslint-disable-next-line no-await-in-loop -- 仅在第一个镜像失败时才从归档下载。
      await verify(temp, hash);
      renameSync(temp, path);

      return path;
    } catch (error) {
      errors.push(error);
    } finally {
      rmSync(temp, {
        force: true
      });
    }
  }

  throw new AggregateError(errors, `无法取得已校验的 ${name}，请检查网络或预先放入 ${cache}`);
}
