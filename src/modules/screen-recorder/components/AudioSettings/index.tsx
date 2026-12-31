import {
  useState
} from "react";

import {
  AudioLines
} from "lucide-react";

import message from "../../utils/message";
import AudioCheck from "../AudioCheck";
import devices from "../../services/audio/devices";
import useAudioSettings from "../../hooks/useAudioSettings";
import SystemCheck from "./SystemCheck";
import styles from "./panel.module.css";

/**
 * 装配录音设备、扬声器与系统回环三项独立检查，录制时不允许检测声混入原片。
 * @returns 由应用层挂载到全局设置中的音频面板。
 */
export default function AudioSettings(): React.JSX.Element {
  const {
    micId, speakerId, ready, failed, occupied, echo, denoise
  } = useAudioSettings();

  const [
    testing,
    setTesting
  ] = useState(false);

  const [
    measuring,
    setMeasuring
  ] = useState(false);

  return (
    <section>
      <h2>
        <AudioLines
          size={18}
          aria-hidden />

        {message("audioSettings")}
      </h2>

      <div className={styles.scroll}>
        <p className={styles.intro}>
          {message(occupied ? "audioBusy" : "audioIntro")}
        </p>

        {failed && (
          <p role="alert">
            {message("audioSaveError")}
          </p>
        )}

        {!occupied && (
          <>
            <AudioCheck
              micId={micId}
              speakerId={speakerId}
              echo={echo}
              denoise={denoise}
              disabled={!ready || measuring}
              onBusyChange={setTesting}
              onChange={patch => {
                void devices.choose(patch);
              }} />

            <SystemCheck
              disabled={testing || !ready}
              busy={measuring}
              onBusy={setMeasuring} />
          </>
        )}
      </div>
    </section>
  );
}
