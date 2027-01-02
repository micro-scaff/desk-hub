/** 从系统可录制来源生成选项，保留同一应用的多个窗口及各自的预览图。 */
import {
  desktopCapturer,
  nativeImage
} from "electron";
import type {
  DesktopCapturerSource
} from "electron";

import needsScreenPermission from "@/platform/screens/needsScreenPermission";
import readShareableWindows from "@/platform/screens/readShareableWindows";

/**
 * 按系统窗口编号合并来源，媒体 ID 末尾的进程标识不参与去重。
 * @param sources Electron 提供的可选窗口。
 * @param mainId 需要排除的主窗口媒体标识。
 * @param extra macOS 允许共享的普通应用窗口，包含其他桌面空间中的窗口。
 * @returns 保留 Electron 缩略图，缺失的系统窗口追加到末尾。
 */
function mergeWindows(
    sources: DesktopCapturerSource[],
    mainId: string,
    extra: Awaited<ReturnType<typeof readShareableWindows>>
): DesktopCapturerSource[] {
  const [
    , main
  ] = mainId.split(":", 2);

  const windows = new Map<string, DesktopCapturerSource>();

  for (const source of sources) {
    const [
      , id
    ] = source.id.split(":", 2);

    if (id !== main && !windows.has(id)) {
      windows.set(id, source);
    }
  }

  for (const item of extra) {
    const id = String(item.id);

    if (id === main || !Number.isSafeInteger(item.id) || item.id <= 0) {
      continue;
    }

    const source = windows.get(id);

    const title = item.title.trim() || source?.name.trim();

    const app = item.app.trim();

    const name = app && title && app !== title ? `${app} · ${title}` : title || app;

    if (name) {
      windows.set(id, source ? {
        ...source,
        name
      } : {
        id: `window:${id}:0`,
        name,
        appIcon: nativeImage.createEmpty(),
        thumbnail: nativeImage.createEmpty(),
        display_id: ""
      });
    }
  }

  // 同名窗口都保留，给重名项加上系统编号，避免没有缩略图时无法区分。
  const names = new Set<string>();

  const duplicates = new Set<string>();

  for (const source of windows.values()) {
    if (names.has(source.name)) {
      duplicates.add(source.name);
    }

    names.add(source.name);
  }

  return Array.from(windows, ([
    id,
    source
  ]) => {
    return source.name && duplicates.has(source.name) ? {
      ...source,
      name: `${source.name} (#${id})`
    } : source;
  });
}

/**
 * 先让 Electron 处理首次录屏授权。未授权时不能将仅含自身进程的列表当作全部窗口。
 * @param windows 是否请求应用窗口，传 false 时只列出显示器。
 * @param mainId DeskHub 主窗口媒体标识。
 * @returns 可用于本轮选择的系统来源，未授权时窗口列表为空。
 */
export default async function listSources(windows: boolean, mainId: string): Promise<DesktopCapturerSource[]> {
  const request = desktopCapturer.getSources({
    types: [
      windows ? "window" : "screen"
    ],
    thumbnailSize: {
      width: 900,
      height: 540
    }
  });

  if (!windows) {
    return request;
  }

  if (process.platform !== "darwin") {
    return mergeWindows(await request, mainId, []);
  }

  let failure: unknown;

  const sources = await request.catch((error: unknown) => {
    failure = error;

    return [];
  });

  if (needsScreenPermission()) {
    return [];
  }

  const extra = await readShareableWindows();

  if (needsScreenPermission()) {
    return [];
  }

  if (failure && extra.length === 0) {
    throw failure;
  }

  return mergeWindows(sources, mainId, extra);
}
