/**
 * 音频检测的可选设备与互斥控制。设备编号为空时使用系统默认配置。
 */
interface IAudioCheck {
  micId: string;
  speakerId: string;
  active?: boolean;
  disabled?: boolean;
  echo?: boolean;
  denoise?: boolean;
  onChange: (patch: {
    micId?: string;
    speakerId?: string;
  }) => void;
  onBusyChange?: (busy: boolean) => void;
}

export default IAudioCheck;
