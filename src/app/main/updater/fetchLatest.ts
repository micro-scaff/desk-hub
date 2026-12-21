import type {
  IUpdateInfo
} from "./IUpdateInfo";
import readRelease from "./readRelease";

const repo = "micro-scaff/desk-hub";

const releases = `https://github.com/${repo}/releases`;

// 发布流程使用流水号作为 tag，版本号在标题中。没有版本号的响应不能当作已是最新。
function version(title: unknown): string {
  const value = typeof title === "string" ? title.match(/\d+\.\d+\.\d+/)?.[0] : undefined;

  if (!value) {
    throw new Error("无法读取最新发布版本。");
  }

  return value;
}

function newer(current: string, latest: string): boolean {
  const local = current.split(".").map(Number);

  for (const [
    index,
    part
  ] of latest.split(".").entries()) {
    const difference = Number(part) - (local[index] ?? 0);

    if (difference !== 0) {
      return difference > 0;
    }
  }

  return false;
}

function releaseUrl(input: unknown): string {
  const prefix = `${releases}/tag/`;

  if (typeof input === "string" && input.startsWith(prefix) && (/^[\w.-]+$/).test(input.slice(prefix.length))) {
    return input;
  }

  return `${releases}/latest`;
}

export default async function fetchLatest(current: string, request = readRelease): Promise<IUpdateInfo> {
  let value: string;

  let url: string;

  try {
    const xml = await request(`${releases}.atom`, "application/atom+xml");

    const entry = xml.match(/<entry\b[^>]*>([\s\S]*?)<\/entry>/)?.[1];

    value = version(entry?.match(/<title\b[^>]*>([^<]+)<\/title>/)?.[1]);
    url = releaseUrl(entry?.match(/<link\b[^>]+\bhref="([^"]+)"/)?.[1]);
  } catch {
    const data = await request(`https://api.github.com/repos/${repo}/releases/latest`, "application/vnd.github+json");

    const release: Record<string, unknown> = JSON.parse(data);

    value = version(release?.name);
    url = releaseUrl(release?.html_url);
  }

  return {
    current,
    latest: newer(current, value) ? value : null,
    url
  };
}
