/**
 * 滚动截图页面的激活状态及可选的长图文字识别回调。
 */
interface IProps {
  active: boolean;

  /**
   * 将滚动截图结果交给应用执行文字提取。
   * @param blob 需要识别的长图数据。
   * @returns {void} 无返回值。
   */
  onExtractText?: (blob: Blob) => void;
}

export type { IProps as default };
