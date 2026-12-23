import {
  verify
} from "node:crypto";

import parseReleaseVersion from "./parseReleaseVersion";

declare const WINDOWS_UPDATE_KEY: string;

const pinnedKey = typeof WINDOWS_UPDATE_KEY === "string" ? WINDOWS_UPDATE_KEY : "";

const base = "https://github.com/micro-scaff/desk-hub/releases";

function decode(value: string): Buffer {
  // eslint-disable-next-line unicorn/prefer-uint8array-base64 -- Win7 的 Node 16 不提供 Uint8Array.fromBase64。
  return Buffer.from(value, "base64");
}

interface IAsset {
  name: string;
  url: string;
  size: number;
  sha256: string;
  notes: string;
}

/**
 * 按 Windows 内核版本选择本仓库的双架构安装包。代理返回的摘要必须有内置公钥背书。
 * @param data 最新正式版的 GitHub API 数据。
 * @param viaProxy 是否通过第三方代理获取元数据。
 * @param system Windows 内核版本。
 * @param key 构建时固定的 Ed25519 公钥，使用 Base64 编码的 SPKI。
 * @returns 经核对的附件，缺少可信信息或系统不支持时仅允许手动下载。
 */
export default function windowsAsset(data: Record<string, unknown>, viaProxy: boolean, system: string, key = pinnedKey): IAsset | undefined {
  const target = system.startsWith("10.") ? "10-11" : (system === "6.1.7601" ? "7-SP1" : undefined);

  const tag = data.tag_name;

  if (!target || data.draft !== false || data.prerelease !== false || typeof tag !== "string"
    || !(/^build-\d+-[a-f\d]{8}$/).test(tag) || data.html_url !== `${base}/tag/${tag}` || !Array.isArray(data.assets)) {
    return undefined;
  }

  const version = parseReleaseVersion(data.name);

  const name = `DeskHub-${version}-Windows-${target}.exe`;

  const url = `${base}/download/${tag}/${name}`;

  const asset = data.assets.find(item => {
    return item?.name === name;
  });

  const bytes = asset?.size;

  if (asset?.state !== "uploaded" || asset.browser_download_url !== url || !Number.isSafeInteger(bytes)
    || bytes <= 0 || bytes >= 2 ** 31 || typeof asset.digest !== "string" || !(/^sha256:[a-f\d]{64}$/).test(asset.digest)) {
    return undefined;
  }

  const sha256 = asset.digest.slice(7);

  const body = typeof data.body === "string" ? data.body : "";

  if (key) {
    const signature = body.split(`<!-- ${name} `)[1]?.split(" -->", 1)[0];

    try {
      if (!signature || !verify(null, Buffer.from(`${tag}\n${name}\n${asset.size}\n${sha256}`), {
        key: decode(key),
        type: "spki",
        format: "der"
      }, decode(signature))) {
        return undefined;
      }
    } catch {
      return undefined;
    }
  } else if (viaProxy) {
    return undefined;
  }

  return {
    name,
    size: asset.size,
    url,
    sha256,
    notes: viaProxy ? "" : body.replaceAll(/<!--[\s\S]*?-->/g, "").trim().slice(0, 1000)
  };
}
