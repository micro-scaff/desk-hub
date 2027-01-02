/**
 * 取球和逗猫棒共享抛投与抓取逻辑，接触时刻和宠物往返时长保持一致。
 */
import {
  useState,
  useRef
} from "react";
import type {
  JSX
} from "react";

import {
  CircleDot,
  Feather
} from "lucide-react";

import t from "../../i18";
import type IRound from "./IRound";
import Field from "./Field";
import useGrip from "./useGrip";
import useDelays from "./useDelays";
import toyPosition from "./toyPosition";
import styles from "./toys.module.css";

/**
 * 拖动控制玩具，也可以点一下投向舞台另一侧。
 * @param props 本局选项。
 * @param props.round 角色与临时游戏状态。
 * @param props.feather 开启时连续扑羽毛，否则捡球送回。
 * @returns 玩具按钮、进度与往返动画。
 */
export default function PlayBall({
  round, feather
}: {round: IRound;
feather: boolean;}): JSX.Element {
  const {
    field, react, complete, reduced
  } = round;

  const start = toyPosition(field, {
    x: 0,
    y: 0
  });

  const [
    point,
    setPoint
  ] = useState(start);

  const [
    phase,
    setPhase
  ] = useState<"ready" | "pounce" | "return">("ready");

  const [
    count,
    setCount
  ] = useState(0);

  const later = useDelays();

  const alertRef = useRef(false);

  const grip = useGrip({

    /**
     * 羽毛刚被移动时宠物先伸爪试探，松手后再扑向最终位置。
     * @param offset 相对于按下位置的位移。
     * @returns {void} 无返回值。
     */
    move(offset) {
      setPoint(toyPosition(field, offset));

      if (feather && !alertRef.current) {
        alertRef.current = true;
        react("stretch", 550, field.direction * 14, 0);
      }
    },

    /**
     * 玩具被取消时回到初始位置。
     * @returns {void} 无返回值。
     */
    cancel() {
      alertRef.current = false;
      setPoint(start);
    },

    /**
     * 锁定一次投掷，等宠物捡回玩具后再开放下一回合。
     * @param offset 松手时的位移，点击时为空。
     * @returns {void} 无返回值。
     */
    release(offset) {
      alertRef.current = false;

      if (phase !== "ready") {
        return;
      }

      const target = toyPosition(field, offset, !feather);

      const duration = feather ? 1000 : 1600;

      const dx = target.x - field.origin.x;

      const dy = target.y - field.origin.y;

      setPoint(target);
      setPhase("pounce");
      react(reduced ? "stretch" : "run", duration, dx, dy);

      later(duration / 2, () => {
        setPhase("return");
        setPoint(feather ? start : field.snout);
        setCount(count + 1);
      });
      later(duration, () => {
        if (feather && count < 2) {
          setPhase("ready");

          return;
        }

        react("pet", 1200);
        complete(t(feather ? "pets:gameHub_caught" : "pets:gameHub_back"));
      });
    }
  });

  const scale = !feather && phase === "return" ? .55 : 1;

  const Toy = feather ? Feather : CircleDot;

  const label = t(feather ? "pets:gameHub_feather" : "pets:gameHub_fetch");

  let hint = t("pets:gameHub_throw");

  if (feather) {
    hint = t("pets:gameHub_lure", {
      count
    });
  } else if (phase !== "ready") {
    hint = t("pets:gameHub_chase");
  }

  return (
    <Field
      round={round}
      hint={hint}>
      <button
        type="button"
        className={styles.toy}
        data-phase={phase}
        data-feather={feather}
        aria-label={label}
        style={{
          transform: `translate(${point.x - 22}px, ${point.y - 22}px) scale(${scale})`
        }}
        disabled={phase !== "ready"}
        {...grip}>
        <Toy
          size={27}
          aria-hidden />
      </button>
    </Field>
  );
}
