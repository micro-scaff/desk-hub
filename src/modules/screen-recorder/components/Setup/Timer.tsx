import {
  Select
} from "@/shared/components";

import styles from "./setup.module.css";
import type {
  IControls
} from "../../types";
import message from "../../utils/message";

/**
 * 配置倒计时、预约开始、定时结束及悬浮控制。
 * @param props 录制参数、更新回调与开关构造方法。
 * @returns 配置倒计时、预约开始、定时结束及悬浮控制。
 */
export default function Timer(props:IControls): React.JSX.Element {
  const {
    value: v, change, check
  } = props;

  const modifier = window.deskHub.mac ? "⌘ ⇧ " : "Ctrl+Shift+";

  return (
    <>
      <label>
        {message("countdown")}

        <Select
          label={message("countdown")}
          value={v.countdown}
          options={[
            0,
            3,
            5,
            10
          ].map(value => {
            return {
              value,
              label: value ? `${value} s` : message("off")
            };
          })}
          onChange={value => {
            change({
              countdown: Number(value)
            });
          }} />
      </label>

      <label>
        {message("schedule")}

        <input
          type="datetime-local"
          value={v.schedule}
          onChange={e => {
            change({
              schedule: e.target.value
            });
          }} />
      </label>

      <label>
        {message("duration")}

        <input
          type="number"
          title={message("unlimited")}
          min="0"
          value={v.duration}
          onChange={e => {
            change({
              duration: Math.max(0, Number(e.target.value))
            });
          }} />
      </label>

      <div className={styles.checks}>
        {check("hideExtras")}
        {check("hideBar")}
      </div>

      <small>
        {message("dnd")}
        {" "}
        {message("warning")}
      </small>

      <div className={styles.shortcuts}>
        <strong>
          {message("keepShortcuts")}
        </strong>

        {[
          [
            "pause",
            "P"
          ],
          [
            "stop",
            "R"
          ],
          [
            "restore",
            "H"
          ],
          [
            "mic",
            "M"
          ],
          [
            "draw",
            "D"
          ]
        ].map(([
          name,
          key
        ]) => {
          return (
            <small key={key}>
              {message(name)}

              <kbd>
                {modifier}
                {key}
              </kbd>
            </small>
          );
        })}
      </div>
    </>

  );
}
