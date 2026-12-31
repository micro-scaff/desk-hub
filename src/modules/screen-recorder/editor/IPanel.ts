import type IEdits from "./IEdits";
import type IPlayer from "./player/IPlayer";

/**
 * 编辑面板共享的素材与原片播放位置。
 */
interface IPanel {
  edits: IEdits;
  player: IPlayer;
}

export default IPanel;
