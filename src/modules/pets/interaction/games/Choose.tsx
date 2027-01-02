/**
 * 猜盒子和藏松果共享两选一流程，观察阶段可见线索，揭晓后再结束游戏。
 */
import {
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Nut,
  Package,
  Star
} from "lucide-react";

import t from "../../i18";
import images from "../../renderer/assets/images";
import Field from "./Field";
import type IRound from "./IRound";
import styles from "./choose.module.css";
import useDelays from "./useDelays";

/**
 * 单宠猜盒子，双宠传松果，没有同伴时邀请松鼠玩偶加入。
 * @param props 本局选项。
 * @param props.round 游戏双方与可用动作。
 * @param props.pinecone 是否增加宠物之间的传递。
 * @returns 两个位置和可观察的传递线索。
 */
export default function Choose({
  round, pinecone
}: {round: IRound;
pinecone: boolean;}): JSX.Element {
  const {
    react, kind, friend, complete, reduced
  } = round;

  const [
    plan
  ] = useState(() => {
    return {
      start: Math.random() < .5 ? 0 : 1,
      passes: reduced && !pinecone ? 0 : (pinecone ? 2 : 1) + Math.floor(Math.random() * 3)
    };
  });

  const [
    step,
    setStep
  ] = useState(0);

  const [
    revealed,
    setRevealed
  ] = useState(false);

  const holder = (plan.start + Math.min(step, plan.passes)) % 2;

  const ready = step > plan.passes;

  const later = useDelays();

  const pair = [
    kind,
    friend ?? (kind === "squirrel" ? "hamster" : "squirrel")
  ];

  const Token = pinecone ? Nut : Star;

  useEffect(() => {
    if (ready) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (step < plan.passes) {
        react("stretch", 600, 0, 0, Boolean(pinecone && friend && holder === 0));
      }

      setStep(step + 1);
    }, step === 0 ? 1300 : 800);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    ready,
    friend,
    pinecone,
    holder,
    step,
    react,
    plan
  ]);

  const wait = !ready || revealed;

  const swapped = !pinecone && holder !== plan.start;

  const visible = revealed || step === 0 || (pinecone && !ready);

  const hint = pinecone ? "pets:gameHub_who" : "pets:gameHub_which";

  return (
    <Field
      round={round}
      hint={t(wait ? "pets:gameHub_watch" : hint)}>
      <div
        className={styles.pair}
        data-swapped={swapped}>
        {pair.map((id, index) => {
          const left = index === Number(swapped);

          const label = pinecone ? t(`pets:${id}`) : t(left ? "pets:gameHub_left" : "pets:gameHub_right");

          return (
            <button
              key={id}
              type="button"
              disabled={wait}
              onClick={() => {
                setRevealed(true);
                react("pet", 1300, 0, 0, Boolean(pinecone && friend && holder === 1));
                later(1100, () => {
                  complete(t(Number(!left) === holder ? "pets:gameHub_yes" : "pets:gameHub_no"));
                });
              }}>
              {pinecone ? (
                <img
                  draggable={false}
                  src={images(id, "avatar")}
                  alt="" />
              ) : (
                <Package size={34} />
              )}

              {label}
            </button>
          );
        })}

        {visible && (
          <div
            className={styles.token}
            data-right={holder === 1}>
            <Token size={26} />
          </div>
        )}
      </div>
    </Field>
  );
}
