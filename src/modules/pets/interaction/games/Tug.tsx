/**
 * 拔河以持绳端的位移控制进度，间歇松手时宠物会把绳子拉回。
 */
import {
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  HandFist
} from "lucide-react";

import t from "../../i18";
import Field from "./Field";
import type IRound from "./IRound";
import useGrip from "./useGrip";
import ropePull from "./ropePull";
import styles from "./tug.module.css";

/**
 * 从宠物嘴边向外拖动绳结或反复点按完成拔河。
 * @param props 单局选项。
 * @param props.round 舞台位置与角色反馈。
 * @returns 绳结、操作进度与拉力提示。
 */
export default function Tug({
  round
}: {round: IRound}): JSX.Element {
  const {
    field, react, complete
  } = round;

  const {
    direction, width, snout
  } = field;

  const [
    tension,
    setTension
  ] = useState(0);

  const [
    preview,
    setPreview
  ] = useState<number>();

  const score = preview ?? tension;

  const grip = useGrip({
    move(offset) {
      setPreview(ropePull(tension, direction, offset.x));
    },
    cancel() {
      setPreview(undefined);
    },
    release(offset) {
      const next = ropePull(tension, direction, offset?.x);

      if (next === 100) {
        react("pet", 1200);
        complete(t("pets:gameHub_won"));

        return;
      }

      setPreview(undefined);
      setTension(next);
      react("stretch", 500, direction * 12, 0);
    }
  });

  useEffect(() => {
    if (preview !== undefined || tension === 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      setTension(Math.max(0, tension - 9));
      react("stretch", 650, -direction * 7, 0);
    }, 1400);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    tension,
    preview,
    react,
    direction
  ]);

  const reach = 54 + Math.max(0, width - 80) * score / 100;

  const x = direction > 0 ? reach : width - reach;

  const dx = x - snout.x;

  const dy = 60 - snout.y;

  const angle = Math.atan2(dy, dx);

  const hint = direction > 0 ? "pets:gameHub_pullRight" : "pets:gameHub_pullLeft";

  return (
    <Field
      round={round}
      hint={t(hint, {
        score
      })}>
      <div
        aria-hidden
        className={styles.rope}
        style={{
          left: snout.x,
          top: snout.y - 5,
          width: Math.hypot(dx, dy),
          transform: `rotate(${angle}rad)`
        }} />

      <button
        type="button"
        className={styles.grip}
        style={{
          left: x - 24
        }}
        aria-label={t("pets:gameHub_tug")}
        {...grip}>
        <HandFist
          aria-hidden
          size={25} />
      </button>
    </Field>
  );
}
