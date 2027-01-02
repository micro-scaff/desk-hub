/**
 * 用户主动戳破第一个泡泡后，宠物加入并轮流帮忙。
 */
import {
  useEffect,
  useCallback,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Droplet,
  Sparkles
} from "lucide-react";

import t from "../../i18";
import Field from "./Field";
import type IRound from "./IRound";
import styles from "./toys.module.css";

const bubbles = [
  0,
  1,
  2,
  3,
  4,
  5
];

/**
 * 与宠物合作消除六个泡泡，最后一个留给玩家。
 * @param props 当前游戏。
 * @param props.round 角色响应和游戏结局。
 * @returns 六个可点击的泡泡与当前进度。
 */
export default function PopBubbles({
  round
}: {round: IRound}): JSX.Element {
  const [
    popped,
    setPopped
  ] = useState<number[]>([]);

  const {
    react, field, reduced, complete
  } = round;

  /**
   * 按列计算泡泡中心横坐标。
   * @param index 从零开始的泡泡索引。
   * @returns 舞台局部横坐标。
   */
  const x = useCallback((index: number): number => {
    return (index % 3 + .5) * field.width / 3;
  }, [
    field
  ]);

  /**
   * 按行计算泡泡中心纵坐标。
   * @param index 从零开始的泡泡索引。
   * @returns 舞台局部纵坐标。
   */
  const y = (index: number): number => {
    return index < 3 ? 30 : 90;
  };

  useEffect(() => {
    if (popped.length === 0 || popped.length >= bubbles.length - 1) {
      return;
    }

    const next = bubbles.find(index => {
      return !popped.includes(index);
    });

    if (next === undefined) {
      return;
    }

    const reach = window.setTimeout(() => {
      const dx = x(next) - field.origin.x;

      const dy = y(next) - field.origin.y;

      react(reduced ? "stretch" : "run", 760, dx, dy);
    }, 550);

    const pop = window.setTimeout(() => {
      setPopped([
        ...popped,
        next
      ]);
    }, 930);

    return () => {
      window.clearTimeout(reach);
      window.clearTimeout(pop);
    };
  }, [
    popped,
    x,
    react,
    field,
    reduced
  ]);

  return (
    <Field
      round={round}
      hint={t("pets:gameHub_pop", {
        count: popped.length
      })}>
      {bubbles.map(index => {
        const gone = popped.includes(index);

        const Symbol = gone ? Sparkles : Droplet;

        return (
          <button
            key={index}
            type="button"
            className={styles.bubble}
            style={{
              left: x(index) - 22,
              top: y(index) - 22,
              animationDelay: `-${index * 0.45}s`
            }}
            aria-label={t("pets:gameHub_one", {
              number: index + 1
            })}
            disabled={gone}
            onClick={() => {
              if (popped.length === bubbles.length - 1) {
                react("play", 1200);
                complete(t("pets:gameHub_clean"));
              } else {
                setPopped([
                  ...popped,
                  index
                ]);
              }
            }}>
            <Symbol size={18} />
          </button>
        );
      })}
    </Field>
  );
}
