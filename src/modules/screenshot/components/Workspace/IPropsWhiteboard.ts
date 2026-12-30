/**
 * 白板创建面板的显示方式、关闭操作与图片交付回调。
 */
interface IProps {
  inline: boolean;

  /**
   * 关闭新建白板面板并返回编辑器。
   * @returns {void} 无返回值。
   */
  close: () => void;

  /**
   * 将新生成的白板作为底图交给编辑器。
   * @param file 按指定尺寸和背景绘制的图片数据。
   * @returns {void} 无返回值。
   */
  create: (file: Blob) => void;
}

export type { IProps as default };
