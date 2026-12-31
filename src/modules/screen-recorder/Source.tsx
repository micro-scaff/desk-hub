import {
  useState
} from "react";

import {
  AppWindow,
  Monitor,
  RefreshCw,
  Scan
} from "lucide-react";

import {
  Select
} from "@/shared/components";

import type {
  ISource
} from "./types";
import type ISetup from "./ISetup";
import message from "./message";
import styles from "./source.module.css";

interface IProps extends ISetup {
  sources: ISource[];
  reload: () => Promise<void>;
}

/**
 * 在取景器下方切换显示器、窗口或录制区域，切换源时清除旧的相对坐标。
 * @param props 当前来源、可用选项、更新和错误回调。
 * @returns 选源控件与刷新及区域选择入口。
 */
export default function Source(props: IProps): React.JSX.Element {
  const {
    value, change, warn, sources, reload
  } = props;

  const [
    loading,
    setLoading
  ] = useState(false);

  const options: {value: string;
label: string;
disabled?: boolean;}[] = sources.map(source => {
  return {
    value: source.id,
    label: source.name
  };
});

  if (!value.sourceId) {
    options.unshift({
      value: "",
      label: message("choose"),
      disabled: true
    });
  }

  const Icon = value.mode === "window" ? AppWindow : Monitor;

  async function refresh(): Promise<void> {
    setLoading(true);
    warn("");

    try {
      await reload();
    } catch (error) {
      warn(error);
    } finally {
      setLoading(false);
    }
  }

  async function region(): Promise<void> {
    const next = await window.deskHub.recorder.region(value.sourceId);

    if (next) {
      warn("");
      change({
        region: next,
        masks: []
      });
    }
  }

  return (
    <>
      <div className={styles.source}>
        <Icon
          size={16}
          aria-hidden />

        <Select
          label={message("source")}
          value={value.sourceId}
          disabled={loading || sources.length === 0}
          options={options}
          onChange={sourceId => {
            warn("");
            change({
              sourceId,
              region: undefined,
              masks: []
            });
          }} />
      </div>

      <button
        className={styles.refresh}
        type="button"
        disabled={loading}
        title={message("refresh")}
        aria-label={message("refresh")}
        onClick={() => {
          void refresh();
        }}>
        <RefreshCw
          size={15}
          aria-hidden />
      </button>

      {value.mode === "region" && (
        <button
          type="button"
          className={styles.area}
          disabled={!value.sourceId}
          onClick={() => {
            void region().catch(warn);
          }}>
          <Scan
            size={16}
            aria-hidden />

          {message(value.region ? "reselect" : "select")}
        </button>
      )}
    </>
  );
}
