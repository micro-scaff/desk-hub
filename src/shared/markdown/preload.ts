import {
  ipcRenderer
} from "electron";

/**
 * 渲染进程访问 Markdown 图片目录、本地图片和外部链接的预加载接口。
 */
const markdown = {

  /**
   * 请求在系统文件管理器中打开正文图片目录。
   * @returns {Promise<void>} 主进程处理打开目录请求后完成。
   */
  openImages: (): Promise<void> => {
    return ipcRenderer.invoke("markdown:open-images");
  },

  /**
   * 请求主进程校验并在默认浏览器中打开网页。
   * @param url 用户确认访问的网页地址。
   * @returns {Promise<void>} 系统接收打开链接请求后完成。
   */
  openLink: (url: string): Promise<void> => {
    return ipcRenderer.invoke("markdown:open-link", url);
  },

  /**
   * 请求主进程将导入的图片保存为本地 PNG 资源。
   * @param bytes 图片文件的原始字节。
   * @returns 可以写入 Markdown 正文的资源相对路径。
   */
  saveImage: (bytes: Uint8Array): Promise<string> => {
    return ipcRenderer.invoke("markdown:save-image", bytes);
  },

  /**
   * 请求主进程校验并读取正文中的本地图片。
   * @param path 图片在资源目录内的相对路径。
   * @returns 校验通过的 PNG 文件字节。
   */
  readImage: (path: string): Promise<Uint8Array> => {
    return ipcRenderer.invoke("markdown:read-image", path);
  }
};

export default markdown;
