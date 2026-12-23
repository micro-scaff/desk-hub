import type {
  IUpdateInfo
} from "./IUpdateInfo";
import isNewerVersion from "./isNewerVersion";
import parseReleaseVersion from "./parseReleaseVersion";
import readRelease from "./readRelease";

interface IRelease {
  value: string;
  url: string;
}

const repo = "micro-scaff/desk-hub";

const releases = `https://github.com/${repo}/releases`;

const latestPage = `${releases}/latest`;

const latestApi = `https://api.github.com/repos/${repo}/releases/latest`;

const proxy = "https://gh-proxy.com/";

const proxyHost = new URL(proxy).hostname;

// 代理网页通过哈希接收仓库地址，查询接口则直接拼接完整的 API 地址。
const proxyPage = `${proxy}#${releases}`;

const directTimeout = 3000;

function tagPage(input: unknown): string | undefined {
  const prefix = `${releases}/tag/`;

  if (typeof input === "string" && input.startsWith(prefix) && (/^[\w-][\w.-]*$/).test(input.slice(prefix.length))) {
    return input;
  }

  return undefined;
}

async function readFeed(request: typeof readRelease, tag: string, timeoutMs: number): Promise<string> {
  const xml = await request(`${releases}.atom`, "application/atom+xml", {
    timeoutMs
  });

  // 发布流水号不含版本，且新公开的构建不一定被标为 Latest。
  for (const entry of xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/g)) {
    const link = entry[1].match(/<link\b[^>]+\bhref="([^"]+)"/)?.[1];

    if (link === tag) {
      return parseReleaseVersion(entry[1].match(/<title\b[^>]*>([^<]+)<\/title>/)?.[1]);
    }
  }

  throw new Error("订阅源中没有与最新发布匹配的版本。");
}

async function readApi(request: typeof readRelease, useProxy: boolean): Promise<IRelease> {
  const data = await request(useProxy ? `${proxy}${latestApi}` : latestApi, "application/vnd.github+json", {
    timeoutMs: useProxy ? 10_000 : directTimeout
  });

  const release: Record<string, unknown> = JSON.parse(data);

  if (release?.draft || release?.prerelease) {
    throw new Error("无法使用草稿或预发布版本。");
  }

  return {
    value: parseReleaseVersion(release?.name),
    url: useProxy ? proxyPage : tagPage(release.html_url) ?? latestPage
  };
}

/**
 * 优先通过官网定位最新正式版，再尝试官方接口，最后使用代理。
 * @param current 当前应用版本
 * @param request 读取发布信息的请求函数
 * @returns 版本比较结果、发布页及本次使用的代理信息
 */
export default async function fetchLatest(current: string, request = readRelease): Promise<IUpdateInfo> {
  const deadline = Date.now() + directTimeout;

  let tag: string | undefined;

  let release: IRelease;

  let viaProxy = false;

  try {
    tag = tagPage(await request(latestPage, "text/html", {
      locationOnly: true,
      timeoutMs: directTimeout
    }));

    const remaining = deadline - Date.now();

    if (!tag || remaining <= 0) {
      throw new Error("无法确认最新发布标签。");
    }

    release = {
      value: await readFeed(request, tag, remaining),
      url: tag
    };
  } catch {
    try {
      release = await readApi(request, false);
    } catch {
      release = await readApi(request, true);
      viaProxy = true;
    }
  }

  const latest = isNewerVersion(current, release.value) ? release.value : null;

  // 官网和 API 可能只有后者可达。此时检查仍是直连，点击下载才访问代理。
  const proxyDownload = latest !== null && !tag && !viaProxy;

  return {
    current,
    latest,
    url: proxyDownload ? proxyPage : release.url,
    ...viaProxy && {
      proxyHost
    },
    ...proxyDownload && {
      downloadProxyHost: proxyHost
    }
  };
}
