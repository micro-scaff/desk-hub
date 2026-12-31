import speaker from "../../audio-settings/speaker";

/**
 * 为重新混音的两条独立音轨指定与原片相同的扬声器。
 * @param audio 编辑器音频上下文。
 * @returns 可连接的输出节点、设备切换及旧版环境释放操作。
 */
export default function mixOutput(audio: AudioContext): {
  destination: AudioNode;
  route: (id: string) => Promise<void>;
  close: () => void;
} {
  const context = audio as AudioContext & {
    setSinkId?: (id: string) => Promise<void>;
    sinkId?: string;
  };

  // 旧版 Chromium 仅支持在媒体元素上选择输出设备。
  const bridge = context.setSinkId ? undefined : audio.createMediaStreamDestination();

  const player = bridge ? new Audio() : undefined;

  if (bridge && player) {
    player.srcObject = bridge.stream;
  }

  return {
    destination: bridge ?? audio.destination,
    async route(id) {
      if (player) {
        await speaker(player, id);
        await player.play();
      } else if (id !== (context.sinkId ?? "")) {
        await context.setSinkId?.(id);
      }
    },
    close() {
      if (player) {
        player.pause();
        player.srcObject = null;
      }

      const tracks = bridge?.stream.getTracks() ?? [];

      for (const track of tracks) {
        track.stop();
      }
    }
  };
}
