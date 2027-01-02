/** 各物种单个动作试播和手动启动的循环巡演。 */
import {
  useEffect,
  useLayoutEffect,
  useRef
} from "react";
import type {
  Dispatch,
  JSX,
  SetStateAction
} from "react";

import {
  Pause,
  Play,
  SlidersHorizontal,
  X
} from "lucide-react";

import t from "../../i18";
import actions from "../../animation/actions";
import type IModelPreview from "./IModelPreview";
import CatParts from "../../model/cat/preview/CatParts";
import tourStep from "./tourStep";
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import profiles from "./profiles";
import styles from "./ActionPanel.module.css";

interface IProps {
  kind: IAvatarProps["kind"];
  active: boolean;
  preview: IModelPreview;
  change: Dispatch<SetStateAction<IModelPreview | undefined>>;
}

/**
 * 按模型的动作顺序轮播，单选动作或调试部位时停止切换。
 * @param props 庭院是否可见、当前模型状态和本地更新入口。
 * @returns 试播按钮和可切换的调试区。
 */
export default function ActionPanel(props: IProps): JSX.Element {
  const {
    kind, active, preview, change
  } = props;

  const {
    action, tour, debug
  } = preview;

  const selectedRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!active || !tour) {
      return;
    }

    const step = tourStep(kind, preview);

    const timer = window.setTimeout(() => {
      change(step.advance);
    }, step.delay);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    active,
    change,
    kind,
    preview,
    tour
  ]);

  useLayoutEffect(() => {
    const item = selectedRef.current;

    const list = item?.parentElement;

    if (!active || debug || !item || !list) {
      return;
    }

    // 只移动动作列表，避免巡演将正在浏览下方养成面板的用户带回页首。
    const button = item.getBoundingClientRect();

    const bounds = list.getBoundingClientRect();

    if (button.top < bounds.top) {
      list.scrollTop += button.top - bounds.top - 3;
    } else if (button.bottom > bounds.bottom) {
      list.scrollTop += button.bottom - bounds.bottom + 3;
    }

    // 翻到末行即收起提示，缩放窗口或切换语言时按最后一个按钮的位置重新判断。
    const observer = new IntersectionObserver(([
      last
    ]) => {
      list.toggleAttribute("data-more", last.intersectionRatio < .98);
    }, {
      root: list,
      threshold: .98
    });

    observer.observe(list.lastElementChild ?? item);

    return () => {
      observer.disconnect();
    };
  }, [
    active,
    action,
    debug
  ]);

  return (
    <div
      className={styles.panel}
      role="group"
      aria-label={t("pets:pose")}>
      <div className={styles.controls}>
        <button
          type="button"
          data-pet-tour
          data-cat-tour={kind === "cat" || undefined}
          aria-pressed={Boolean(tour)}
          onClick={() => {
            change({
              ...preview,
              debug: undefined,
              tour: !tour
            });
          }}>
          {tour ? <Pause size={15} /> : <Play size={15} />}
          {t(tour ? "pets:pauseCatTour" : "pets:catTour")}
        </button>

        {kind === "cat" && (
          <button
            type="button"
            data-cat-debug
            aria-expanded={Boolean(debug)}
            onClick={() => {
              change({
                ...preview,
                tour: false,
                debug: debug ? undefined : {}
              });
            }}>
            {debug ? <X size={15} /> : <SlidersHorizontal size={15} />}
            {t(debug ? "pets:catActions" : "pets:catDebug")}
          </button>
        )}
      </div>

      {debug ? (
        <CatParts
          debug={debug}
          change={next => {
            change({
              ...preview,
              debug: next
            });
          }} />
      ) : (
        <div
          className={styles.list}
          data-compact={kind === "cat" || undefined}>
          {actions.map(value => {
            return (
              <button
                type="button"
                key={value}
                data-pet-action={value}
                data-cat-action={kind === "cat" ? value : undefined}
                aria-pressed={action === value}
                ref={action === value ? selectedRef : undefined}
                onClick={() => {
                  change({
                    ...preview,
                    action: value,
                    tour: false
                  });
                }}>
                {t((kind === "cat" ? undefined : profiles[kind].labels[value]) ?? `pets:catAction_${value}`)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
