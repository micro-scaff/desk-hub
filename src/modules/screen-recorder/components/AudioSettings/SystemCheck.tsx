import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";

import {
  MonitorSpeaker
} from "lucide-react";

import message from "../../utils/message";
import styles from "../AudioCheck/audioCheck.module.css";
import probe from "../../services/audio/probe";

interface IProps {
  disabled: boolean;
  busy: boolean;
  onBusy: (value: boolean) => void;
}

/**
 * 在独立的系统回环测试中显示输入信号，退出设置和隐藏主窗口时立即释放。
 * @param props 其他检测项是否占用设备及互斥状态。
 * @param props.busy 当前是否正在检测系统声音。
 * @param props.disabled 其他检测期间不允许切换音源。
 * @param props.onBusy 通知其他检测暂停。
 * @returns 系统声音检测卡片。
 */
export default function SystemCheck({
  busy, disabled, onBusy
}: IProps): React.JSX.Element {
  const requestRef = useRef<AbortController | undefined>(undefined);

  const [
    result,
    setResult
  ] = useState("probeHelp");

  const [
    progress,
    setProgress
  ] = useState({
    level: 0,
    seconds: 0
  });

  const stop = useCallback(() => {
    requestRef.current?.abort();
    requestRef.current = undefined;
    onBusy(false);
    setResult("probeHelp");
  }, [
    onBusy
  ]);

  useEffect(() => {
    function hide(): void {
      if (document.hidden && requestRef.current) {
        stop();
      }
    }

    document.addEventListener("visibilitychange", hide);

    return () => {
      document.removeEventListener("visibilitychange", hide);
      requestRef.current?.abort();
      onBusy(false);
    };
  }, [
    stop,
    onBusy
  ]);

  async function test(): Promise<void> {
    if (requestRef.current) {
      stop();

      return;
    }

    const control = new AbortController();

    requestRef.current = control;
    onBusy(true);
    setProgress({
      level: 0,
      seconds: 0
    });
    setResult("probeStarting");

    try {
      const detected = await probe(control.signal, (level, seconds) => {
        setProgress({
          level,
          seconds
        });
        setResult("probeListening");
      });

      if (!control.signal.aborted) {
        setResult(detected ? "probeSuccess" : "probeSilent");
      }
    } catch {
      if (!control.signal.aborted) {
        setResult("probeFailed");
      }
    } finally {
      if (!control.signal.aborted) {
        requestRef.current = undefined;
        onBusy(false);
      }
    }
  }

  return (
    <section
      aria-label={message("system")}
      className={styles.block}>
      <h3 className={styles.heading}>
        <MonitorSpeaker
          size={18}
          aria-hidden />

        {message("system")}

        {busy && progress.seconds > 0 && (
          <span className={styles.count}>
            {progress.seconds}
            {message("editSeconds")}
          </span>
        )}
      </h3>

      <div className={styles.controls}>
        <div className={styles.select}>
          <meter
            className={styles.meter}
            value={busy ? progress.level : 0}
            min={0}
            max={1}
            aria-label={message("system")} />
        </div>

        <button
          type="button"
          className={`btn ${styles.button}`}
          disabled={disabled}
          onClick={() => {
            void test();
          }}>
          {message(busy ? "probeStop" : "systemProbe")}
        </button>
      </div>

      <p
        role="status"
        className={result === "probeFailed" || result === "probeSilent" ? styles.error : styles.hint}>
        {message(result)}
      </p>
    </section>
  );
}
