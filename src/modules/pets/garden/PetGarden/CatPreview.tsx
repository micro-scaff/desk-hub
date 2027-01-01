/** 奶糖原画试看的阶段选择、尺寸对照与临时桌面同步。 */
import {
  useEffect
} from "react";
import type {
  JSX
} from "react";

import {
  Check,
  Maximize2,
  Monitor,
  X
} from "lucide-react";

import t from "@/i18";

import catArt from "../../integration/catArt";
import type ICatPreview from "./ICatPreview";
import styles from "./CatPreview.module.css";

interface IProps {
  stage: ICatPreview["stage"];
  size: number;
  sync: boolean;
  preview?: ICatPreview;
  change: (next?: ICatPreview) => void;
}

/**
 * 进入时从猫咪当前年龄开始，切换阶段仅改变展示，离开庭院时收回桌面预览。
 * @param props 当前展示阶段、桌面像素尺寸、同步开关与试看状态。
 * @returns 入口按钮或阶段和尺寸选择器。
 */
export default function CatPreview(props: IProps): JSX.Element {
  const {
    stage, size, sync, preview, change
  } = props;

  const live = Boolean(preview && sync);

  useEffect(() => {
    if (live) {
      window.deskHub.pets.avatars.previewCat(stage);
    }
  }, [
    live,
    stage
  ]);
  useEffect(() => {
    if (live) {
      return () => {
        window.deskHub.pets.avatars.previewCat(null);
      };
    }
  }, [
    live
  ]);

  return (
    <>
      <button
        className={styles.toggle}
        type="button"
        data-coat-preview={preview ? undefined : true}
        data-coat-close={preview ? true : undefined}
        aria-expanded={Boolean(preview)}
        onClick={() => {
          change(preview ? undefined : {
            stage,
            actual: false
          });
        }}>
        {preview ? <X size={16} /> : (
          <img
            draggable={false}
            alt=""
            src={catArt[stage].src} />
        )}

        {t(preview ? "pets:closeCoatPreview" : "pets:coatPreview")}
      </button>

      {preview && (
        <>
          <div
            className={styles.stages}
            role="group"
            aria-label={t("pets:coatPreview")}>
            {catArt.map((art, index) => {
              return (
                <button
                  key={art.label}
                  type="button"
                  aria-pressed={stage === index}
                  data-coat-stage={index}
                  onClick={() => {
                    change({
                      ...preview,
                      stage: index as ICatPreview["stage"]
                    });
                  }}>
                  <img
                    draggable={false}
                    alt=""
                    src={art.src} />

                  {t(art.label)}
                  {stage === index && <Check size={14} />}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className={styles.size}
            data-coat-size
            onClick={() => {
              change({
                ...preview,
                actual: !preview.actual
              });
            }}>
            {preview.actual ? <Maximize2 size={16} /> : <Monitor size={16} />}

            {preview.actual ? t("pets:gardenSize") : t("pets:actualSize", {
              size
            })}
          </button>
        </>
      )}
    </>
  );
}
