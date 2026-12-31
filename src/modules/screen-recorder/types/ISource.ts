/**
 * 显示器或窗口的预览信息。
 */
interface ISource {
  id: string;
  name: string;
  appSupported: boolean;
  image: string;
  displayId: string;
}

export default ISource;
