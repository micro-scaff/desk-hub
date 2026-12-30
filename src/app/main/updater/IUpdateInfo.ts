/**
 * 版本检查结果，由主进程返回、渲染页面消费。
 *
 * 该类型定义在 updater 目录下，通过 index.ts 统一转出，
 * 供 preload 与设置页共用，保证字段含义一致。
 */
export interface IUpdateInfo {

  /**
   * 当前运行版本号，例如 “1.0.19”。
   */
  current: string;

  /**
   * 远端最新版本号，无可用更新时为 null。
   */
  latest: string | null;

  /**
   * 发布页地址，用户可点击前往下载。
   */
  url: string;

  /**
   * 本次检查成功使用的代理域名，直连时省略。
   */
  proxyHost?: string;

  /**
   * 官方接口可用但发布页无法访问时，仅下载使用的代理域名。
   */
  downloadProxyHost?: string;

  /**
   * Windows 可安装更新的公开状态。安装地址、校验值和本地路径只在主进程保存。
   */
  windows?: {
    phase: "available" | "downloading" | "ready" | "installing" | "failed";
    percent: number;
    notes?: string;
    error?: "download" | "install" | "verification";
  };
}
