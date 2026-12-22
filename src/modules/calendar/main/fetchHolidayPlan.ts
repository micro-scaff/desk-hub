import type IHolidayPlan from "../types/IHolidayPlan";
import parseHolidayPlan from "./parseHolidayPlan";
import requestHoliday from "./requestHoliday";
import calendarLog from "./calendarLog";

interface IDownload {
  data: unknown;
  plan: IHolidayPlan;
}

/**
 * 获取并校验年度公告，主接口异常时尝试备用源。
 * @param root 用户数据目录。
 * @param year 通知年份。
 * @param request 数据下载方法。
 * @returns 完整年度公告，未发布时返回 null。
 */
export default async function fetchHolidayPlan(root: string, year: number, request = requestHoliday): Promise<IDownload | null> {
  async function download(url: string): Promise<IDownload | null> {
    const body = await request(url);

    if (body === null) {
      return null;
    }

    const data: unknown = JSON.parse(body);

    if (data && typeof data === "object" && "year" in data && data.year === year && "papers" in data && Array.isArray(data.papers) && data.papers.length === 0 &&
      "days" in data && Array.isArray(data.days) && data.days.length === 0) {

      // 尚未发布年度通知时接口可能返回空对象，属于正常状态。
      return null;
    }

    const plan = parseHolidayPlan(data, year);

    if (!plan) {
      throw new Error("年度数据未通过完整性校验");
    }

    return {
      data,
      plan
    };
  }

  try {
    return await download(`https://raw.githubusercontent.com/NateScarlet/holiday-cn/master/${year}.json`);
  } catch (error) {
    await calendarLog(root, `${year} 年 GitHub 请求失败：${String(error)}`);

    return download(`https://cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master/${year}.json`);
  }
}
