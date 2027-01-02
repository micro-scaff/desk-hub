/**
 * 在庭院调整全部桌宠共用的主动互动频率。
 */
import {
  useState
} from "react";
import type {
  JSX
} from "react";

import bridge from "../ipc/bridge";
import t from "../i18";
import Select from "../components/Select";
import frequencies from "../interaction/memory/frequencies";
import type {
  IPetHome
} from "../types";
import styles from "./DesktopSize.module.css";

/**
 * 选择后等待主进程广播，写入失败时保留原有频率。
 * @param props 当前档案的频率设置。
 * @param props.frequency 未指定时默认自然互动。
 * @returns 带档位说明和保存反馈的选择器。
 */
export default function InteractionFrequency({
  frequency = "natural"
}: Pick<IPetHome, "frequency">): JSX.Element {
  const [
    busy,
    setBusy
  ] = useState(false);

  const [
    error,
    setError
  ] = useState(false);

  return (
    <>
      <div className={styles.size}>
        <label>
          {t("pets:frequency")}

          <Select
            label={t("pets:frequency")}
            value={frequency}
            disabled={busy}
            options={frequencies.map(value => {
              return {
                value,
                label: t(`pets:frequency_${value}`)
              };
            })}
            onChange={value => {
              setBusy(true);
              setError(false);
              void bridge.pets.interaction.frequency(value as typeof frequency).catch(() => {
                setError(true);
              }).finally(() => {
                setBusy(false);
              });
            }} />
        </label>
      </div>

      {error ? (
        <small role="alert">
          {t("pets:frequencyFailed")}
        </small>
      ) : (
        <small role="status">
          {t(`pets:frequencyDetail_${frequency}`)}
        </small>
      )}
    </>
  );
}
