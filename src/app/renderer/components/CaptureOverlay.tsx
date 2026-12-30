import {
  ScrollSelection
} from "@/modules/scroll/components";
import type {
  ISettings
} from "@/settings/schema";
import {
  Overlay
} from "@/shared/capture/components";

/**
 * 两种截图共享待命浮层，滚动选区由滚动截图模块提供。
 * @param props 截图浮层配置。
 * @param props.prefs 当前生效的应用设置。
 * @returns 供普通截图和滚动截图使用的浮层。
 */
export default function CaptureOverlay({
  prefs
}: { prefs: ISettings }): React.JSX.Element {
  return (
    <Overlay
      prefs={prefs}
      ScrollSelection={ScrollSelection} />
  );
}
