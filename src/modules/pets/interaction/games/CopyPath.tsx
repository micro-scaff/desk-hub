/**
 * 宠物依次示范路线，允许一笔划过目标或逐个点击完成。
 */
import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Check,
  PawPrint
} from "lucide-react";

import t from "../../i18";
import type IPoint from "../../types/geometry/IPoint";
import Field from "./Field";
import type IRound from "./IRound";
import copyRoute from "./copyRoute";
import useGrip from "./useGrip";
import styles from "./copy.module.css";

/**
 * 每次只推进正确的下一步，绕路和暂停不会清空已经走过的点。
 * @param props 本次游戏。
 * @param props.round 角色反馈与舞台尺寸。
 * @returns 动态示范和可拖动的路线点。
 */
export default function CopyPath({
  round
}: {round: IRound}): JSX.Element {
  const {
    field, react, complete, reduced
  } = round;

  const [
    route
  ] = useState(() => {
    return copyRoute(field.width, Math.random());
  });

  const [
    sample,
    setSample
  ] = useState(0);

  const [
    progress,
    setProgress
  ] = useState(0);

  const [
    first
  ] = route;

  const startRef = useRef(first);

  const demo = sample < route.length;

  useEffect(() => {
    if (!demo) {
      return;
    }

    const point = route[sample];

    react(reduced ? "stretch" : "run", 630, point.x - field.origin.x, point.y - field.origin.y);

    const timer = window.setTimeout(() => {
      setSample(sample + 1);
    }, 660);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    demo,
    field,
    sample,
    route,
    react,
    reduced
  ]);

  /**
   * 在手势命中下一点时立即点亮它。
   * @param point 相对舞台左上角的指针位置。
   * @returns {void} 无返回值。
   */
  function mark(point: IPoint): void {
    const goal = route[progress];

    if (demo || !goal || Math.hypot(point.x - goal.x, point.y - goal.y) > 26) {
      return;
    }

    if (progress + 1 === route.length) {
      react("pet", 1100);
      complete(t("pets:gameHub_copyDone"));
    } else {
      setProgress(progress + 1);
    }
  }

  /**
   * 拖动期间基于按下的目标换算轨迹。
   * @param offset 从按下位置开始的偏移。
   * @returns {void} 无返回值。
   */
  function trace(offset?: IPoint): void {
    if (offset) {
      mark({
        x: startRef.current.x + offset.x,
        y: startRef.current.y + offset.y
      });
    }
  }

  const grip = useGrip({
    move: trace,
    release: trace,
    cancel() {
      startRef.current = first;
    }
  });

  return (
    <Field
      round={round}
      hint={t(`pets:gameHub_${demo ? "demo" : "copy"}`)}>
      <svg
        aria-hidden
        className={styles.trail}>
        <polyline points={route.map(point => {
          return `${point.x},${point.y}`;
        }).join(" ")} />
      </svg>

      {route.map((point, index) => {
        const active = (demo ? sample : progress) === index;

        return (
          <button
            type="button"
            key={`${point.x}:${point.y}`}
            className={styles.dot}
            disabled={demo}
            aria-label={t("pets:gameHub_step", {
              number: index + 1
            })}
            data-next={active}
            data-done={progress > index}
            style={{
              left: point.x - 22,
              top: point.y - 22
            }}
            {...grip}
            onPointerDownCapture={event => {
              if (!(event.isPrimary && event.button === 0)) {
                return;
              }

              startRef.current = point;
              mark(point);
            }}
            onClick={event => {
              if (event.detail === 0) {
                mark(point);
              }
            }}>
            {demo && active ? <PawPrint size={20} /> : (progress > index ? <Check size={18} /> : index + 1)}
          </button>
        );
      })}
    </Field>
  );
}
