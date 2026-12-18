/**
 * 版本检查模块：对比本地版本与 GitHub Releases 的最新版本，
 * 发现新版本时弹出提示并引导用户前往发布页下载。
 *
 * 说明：
 * - 不依赖任何签名、公证或开发者账号，适用于个人 / 内部分发场景。
 * - 只做「提示 + 引导下载」，不做静默自动安装，因此无需 electron-updater。
 *
 * 数据源采用「Atom feed 为主、GitHub API 兜底」的双通道策略：
 * - 主通道 github.com 的 Atom feed：无需鉴权、不受 API 限流；
 * - 兜底通道 api.github.com：feed 失败（网络、超时或解析不到版本号）时启用，
 *   但对未认证请求有每小时 60 次的限流，共享出口 IP 可能返回 403。
 * 仅当两个通道都失败时才向用户报「检查失败」。
 */
import {
  app,
  dialog,
  ipcMain,
  shell
} from "electron";
import type {
  BrowserWindow
} from "electron";

import type {
  IUpdateInfo
} from "./IUpdateInfo";

/** 目标仓库的 owner/repo 形式，用于拼接 feed、API 与发布页地址。 */
const REPO = "micro-scaff/desk-hub";

/** 最新发布页地址，用户点击「前往下载」后在这里选择对应平台的安装包。 */
const RELEASES_URL = `https://github.com/${REPO}/releases/latest`;

/** 主数据源：GitHub Releases 的 Atom feed，无鉴权、不受 API 限流。 */
const FEED_URL = `https://github.com/${REPO}/releases.atom`;

/** 兜底数据源：GitHub 最新发布信息的 JSON 接口，未认证请求每小时限 60 次。 */
const API_URL = `https://api.github.com/repos/${REPO}/releases/latest`;

/** 单次网络请求的超时时间，避免网络异常时长时间挂起。 */
const REQUEST_TIMEOUT = 10_000;

/** 启动后延迟多久自动检查一次，避免与应用初始化抢占资源。 */
const AUTO_CHECK_DELAY = 5000;

/** 从任一数据源解析出的最新发布信息，尚未做版本高低判断。 */
interface IReleaseInfo {
  latest: string | null;
  url: string;
}

/**
 * 发起带超时的网络请求。
 *
 * @param url 请求地址。
 * @param headers 额外请求头，与固定的 User-Agent 合并。
 * @returns 响应对象，由调用方判断状态码并解析内容。
 */
async function request(url: string, headers: Record<string, string> = {}): Promise<Response> {
  const controller = new AbortController();

  const timer = setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT);

  try {
    return await fetch(url, {
      headers: {
        "User-Agent": "DeskHub",
        ...headers
      },
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 解析 Atom feed 中最新一条发布，提取版本号与发布页地址。
 *
 * feed 结构示例（仅示意关键部分）：
 *   <entry>
 *     <link rel="alternate" href="…/releases/tag/build-12-bb9d5255"/>
 *     <title>DeskHub 1.0.18</title>
 *   </entry>
 *
 * @param xml Atom feed 原始文本。
 * @returns 最新发布的版本号（解析不到时为 null）与发布页地址。
 */
function parseLatestRelease(xml: string): IReleaseInfo {

  // 只取第一个 <entry>，即时间上最新的一条发布。
  const entry = xml.match(/<entry\b[^>]*>([\s\S]*?)<\/entry>/);

  if (!entry) {
    return {
      latest: null,
      url: RELEASES_URL
    };
  }

  const [
    ,
    body
  ] = entry;

  const title = body.match(/<title>([^<]+)<\/title>/)?.[1];

  const link = body.match(/<link[^>]*href="([^"]+)"/)?.[1];

  return {
    latest: parseVersion(title),
    url: link || RELEASES_URL
  };
}

/**
 * 从发布标题中提取语义化版本号。
 *
 * 本项目 Releases 的 tag 是 “build-12-bb9d5255” 这类哈希格式，无法直接对比，
 * 而发布标题固定为 “DeskHub 1.0.18”，因此从标题里提取 “x.y.z” 作为版本依据。
 *
 * @param name 发布标题，可能为空。
 * @returns 提取到的版本号；标题为空或不含版本号时返回 null。
 */
function parseVersion(name: string | undefined): string | null {
  if (!name) {
    return null;
  }

  const match = name.match(/\d+\.\d+\.\d+/);

  return match ? match[0] : null;
}

/**
 * 判断远端版本是否高于当前版本。
 *
 * 逐段比较数字，而非整体字符串比较，避免 “1.0.9 > 1.0.10” 这类
 * 按字典序比较导致的误判。
 *
 * @param current 当前版本，如 “1.0.19”。
 * @param latest 远端版本，如 “1.0.20”。
 * @returns 远端高于当前时返回 true，相等或更低时返回 false。
 */
function isNewer(current: string, latest: string): boolean {
  const a = current.split(".").map(Number);

  const b = latest.split(".").map(Number);

  const length = Math.max(a.length, b.length);

  for (let i = 0; i < length; i += 1) {
    const x = a[i] || 0;

    const y = b[i] || 0;

    if (x > y) {
      return false;
    }

    if (x < y) {
      return true;
    }
  }

  return false;
}

/**
 * 主通道：从 Atom feed 获取最新发布。
 *
 * @returns 最新发布信息。
 * @throws 网络失败、响应非 200 时抛出。
 */
async function fetchFromFeed(): Promise<IReleaseInfo> {
  const response = await request(FEED_URL);

  if (!response.ok) {
    throw new Error(`检查更新失败：HTTP ${response.status}`);
  }

  const xml = await response.text();

  return parseLatestRelease(xml);
}

/**
 * 兜底通道：从 GitHub API 获取最新发布。
 *
 * @returns 最新发布信息。
 * @throws 网络失败、响应非 200 时抛出。
 */
async function fetchFromApi(): Promise<IReleaseInfo> {
  const response = await request(API_URL, {
    Accept: "application/vnd.github+json"
  });

  if (!response.ok) {
    throw new Error(`检查更新失败：HTTP ${response.status}`);
  }

  // JSON 字段是下划线命名（html_url），用宽松类型读取以规避 id-match 规则。
  const release = (await response.json()) as Record<string, unknown>;

  const latest = parseVersion(typeof release.name === "string" ? release.name : undefined);

  const htmlUrl = typeof release.html_url === "string" ? release.html_url : undefined;

  return {
    latest,
    url: htmlUrl || RELEASES_URL
  };
}

/**
 * 依次尝试 feed 与 API，任一通道成功即返回最新发布。
 *
 * @returns 最新发布信息。
 * @throws 两个通道都失败时抛出 API 通道的错误。
 */
async function fetchReleaseInfo(): Promise<IReleaseInfo> {
  try {
    const info = await fetchFromFeed();

    // feed 虽返回 200 但解析不到版本号时，同样视为失败，退回 API 再试一次。
    if (!info.latest) {
      throw new Error("Atom feed 未解析出版本号");
    }

    return info;
  } catch (error) {
    console.warn("Atom feed 检查失败，改用 GitHub API 兜底", error);

    return fetchFromApi();
  }
}

/**
 * 获取最新发布并计算是否有可用更新。
 *
 * @returns 版本对比结果；有更新时 latest 为新版本号，否则为 null。
 * @throws 两个数据源都失败时抛出。
 */
async function fetchLatest(): Promise<IUpdateInfo> {
  const current = app.getVersion();

  const info = await fetchReleaseInfo();

  return {
    current,
    latest: info.latest && isNewer(current, info.latest) ? info.latest : null,
    url: info.url
  };
}

/**
 * 弹出「发现新版本」对话框，用户确认后打开发布页。
 *
 * @param parent 弹出对话框所依附的主窗口。
 * @param info 版本信息，latest 已保证非空。
 * @returns 用户点击「前往下载」并成功唤起浏览器时返回 true。
 */
async function promptUpdate(parent: BrowserWindow, info: IUpdateInfo): Promise<boolean> {
  const {
    response
  } = await dialog.showMessageBox(parent, {
    type: "info",
    title: "发现新版本",
    message: `DeskHub ${info.latest} 已发布，当前版本为 ${info.current}。`,
    detail: "点击“前往下载”打开发布页面，下载新版安装包后覆盖安装即可，数据不会丢失。",
    buttons: [
      "前往下载",
      "暂不更新"
    ],
    defaultId: 0,
    cancelId: 1
  });

  if (response === 0) {
    await shell.openExternal(info.url);

    return true;
  }

  return false;
}

/**
 * 执行一次完整检查。有更新且窗口存活时弹窗提示。
 *
 * @param main 主窗口，用于弹出对话框。
 * @param silent 是否静默。自动检查为 true（失败不抛错），手动检查为 false（失败抛出）。
 * @returns 版本对比结果。
 */
async function checkNow(main: BrowserWindow, silent: boolean): Promise<IUpdateInfo> {
  try {
    const info = await fetchLatest();

    if (info.latest && !main.isDestroyed()) {
      await promptUpdate(main, info);
    }

    return info;
  } catch (error) {
    if (silent) {

      // 自动检查失败不影响使用，仅记录日志，避免打扰用户。
      console.warn("检查更新失败", error);

      return {
        current: app.getVersion(),
        latest: null,
        url: RELEASES_URL
      };
    }

    // 手动检查失败向上抛出，由渲染层展示「检查失败」。
    throw error;
  }
}

/**
 * 注册版本检查能力：
 * 1. 提供 `update:check` IPC 通道供渲染层手动触发；
 * 2. 应用启动后延时自动检查一次，有更新则弹窗提示。
 *
 * @param main 主窗口，用于弹出更新提示。
 */
export default function registerUpdater(main: BrowserWindow): void {

  // 防止自动检查与手动检查并发执行导致重复弹窗。
  let checking = false;

  ipcMain.handle("update:check", async (): Promise<IUpdateInfo> => {
    if (checking) {
      throw new Error("正在检查更新，请稍候。");
    }

    checking = true;

    try {
      return await checkNow(main, false);
    } finally {
      checking = false;
    }
  });

  const timer = setTimeout(() => {
    void (async () => {
      if (checking) {
        return;
      }

      checking = true;

      try {
        await checkNow(main, true);
      } finally {
        checking = false;
      }
    })();
  }, AUTO_CHECK_DELAY);

  app.on("will-quit", () => {
    clearTimeout(timer);
  });
}
