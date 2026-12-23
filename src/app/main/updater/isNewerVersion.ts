import parseReleaseVersion from "./parseReleaseVersion";

/**
 * 逐段比较正式版本号，与发布流程使用相同的数字排序规则。
 * @param current 当前应用版本
 * @param latest 远端发布版本
 * @returns 远端版本高于当前版本时返回真
 */
export default function isNewerVersion(current: string, latest: string): boolean {
  const local = parseReleaseVersion(current).split(".");

  const remote = parseReleaseVersion(latest).split(".");

  // 各段没有前导零，先比较位数，再按字典序比较即可避免整数精度损失。
  for (const [
    index,
    part
  ] of remote.entries()) {
    const installed = local[index];

    if (part !== installed) {
      return part.length === installed.length ? part > installed : part.length > installed.length;
    }
  }

  return false;
}
