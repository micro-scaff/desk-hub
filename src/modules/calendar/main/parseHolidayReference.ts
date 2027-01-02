/** 校验月度日期节点，仅采纳真实属性中的节假日参考标记。 */
import type IHolidayMonth from "../types/IHolidayMonth";

/**
 * 提取万年历月度页面的日期标记，只读取标签属性，不执行网页内容。
 * @param html 接口响应。
 * @param year 请求年份。
 * @param month 请求月份。
 * @returns 完整月份中的明确放假及补班标记，页面格式异常时返回 null。
 */
export default function parseHolidayReference(html: string, year: number, month: number): IHolidayMonth["reference"] | null {
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const prefix = `${year}-${String(month).padStart(2, "0")}-`;

  const seen = new Set<string>();

  const marks: NonNullable<IHolidayMonth["reference"]> = {};

  // 属性名前要求空白，避免把 data-id、data-class 等扩展字段当成真实标记。
  for (const match of html.matchAll(/<a(?=\s)[^>]*\sid="wnrl_riqi_id_\d+"[^>]*>/gi)) {
    const [
      tag
    ] = match;

    const key = tag.match(/\sonclick="[^"<>]*(\d{4}-\d{2}-\d{2})[^"<>]*"/i)?.[1];

    if (!key?.startsWith(prefix) || Number(key.slice(-2)) < 1 || Number(key.slice(-2)) > count || seen.has(key)) {
      return null;
    }

    seen.add(key);
    const classes = tag.match(/\sclass="([^"]*)"/i)?.[1].split(/\s+/) ?? [];

    if (classes.includes("wnrl_riqi_xiu") && classes.includes("wnrl_riqi_ban")) {
      return null;
    }

    if (classes.includes("wnrl_riqi_xiu")) {
      marks[key] = "休";
    } else if (classes.includes("wnrl_riqi_ban")) {
      marks[key] = "班";
    }
  }

  return seen.size === count ? marks : null;
}
