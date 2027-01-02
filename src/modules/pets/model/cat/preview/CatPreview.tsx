/** 奶糖的临时模型预览、原画对照和桌面阶段同步。 */
import {
  useEffect
} from "react";
import type {
  Dispatch,
  JSX,
  SetStateAction
} from "react";

import {
  Check,
  Image,
  Maximize2,
  Monitor,
  X
} from "lucide-react";

import t from "@/i18";

import catArt from "../runtime/catArt";
import CatActions from "./CatActions";
import type ICatPreview from "./ICatPreview";
import styles from "./CatPreview.module.css";

interface IProps {
  stage: ICatPreview["stage"];
  size: number;
  active: boolean;
  sync: boolean;
  preview?: ICatPreview;
  change: Dispatch<SetStateAction<ICatPreview | undefined>>;
}

/**
 * 从成长期开始试播，年龄只覆盖当前展示，离开庭院时收回桌面预览。
 * @param props 当前年龄、桌面像素尺寸、可见性、同步开关与试看状态。
 * @returns 入口或阶段、尺寸、原画、动作和部位调试控件。
 */
export default function CatPreview(props: IProps): JSX.Element {
  const {
    stage, size, active, sync, preview, change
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
      <div className={styles.toolbar}>
        <button
          className={styles.toggle}
          type="button"
          data-coat-preview={preview ? undefined : true}
          data-coat-close={preview ? true : undefined}
          aria-expanded={Boolean(preview)}
          onClick={() => {
            change(preview ? undefined : {
              stage: 1,
              action: "idle",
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
            <button
              type="button"
              className={styles.size}
              data-coat-art
              aria-pressed={Boolean(preview.art)}
              onClick={() => {
                change({
                  ...preview,
                  tour: false,
                  art: !preview.art
                });
              }}>
              <Image size={16} />
              {t(preview.art ? "pets:showCatModel" : "pets:showCatArt")}
            </button>

            <button
              type="button"
              className={styles.size}
              data-coat-size
              aria-pressed={preview.actual}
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
      </div>

      {preview && (
        <>
          <div
            className={styles.stages}
            role="group"
            aria-label={t("pets:catStage")}>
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
                      tour: false,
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

          {!preview.art && (
            <CatActions
              active={active}
              preview={preview}
              change={change} />
          )}
        </>
      )}
    </>
  );
}
