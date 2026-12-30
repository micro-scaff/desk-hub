import {
  useEffect,
  useRef
} from "react";
import type {
  JSX
} from "react";
import {
  createPortal
} from "react-dom";

import {
  X
} from "lucide-react";

import t from "@/i18";
import {
  ColorField,
  Select
} from "@/shared/components";

import type {
  IToolPickerProps
} from "../../types";
import PaletteTransfer from "./PaletteTransfer";
import hexAlpha from "../../utils/palette/hexAlpha";
import NumberField from "./NumberField";
import ColorRow from "./ColorRow";
import styles from "./PaletteDialog.module.css";

interface IProps extends IToolPickerProps {
  close: () => void;
}

/**
 * 集中编辑调色板和当前画笔的颜色。
 * @param props 绘图偏好、画笔样式和关闭操作。
 * @returns 调色板编辑对话框。
 */
export default function PaletteDialog(props: IProps): JSX.Element {
  const {
    prefs, savePrefs, ink, change, close
  } = props;

  const {
    colors, nibs
  } = prefs;

  const current = ink.color + hexAlpha(ink.opacity);

  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return createPortal(
      <dialog
        className={styles.dialog}
        ref={dialogRef}
        onClose={close}
        aria-label={t("common:annotationPalette")}>
        <header>
          <h2>
            {t("common:paletteAndNibs")}
          </h2>

          <button
            aria-label={t("common:closePalette")}
            className="btn"
            onClick={() => {
              return dialogRef.current?.close();
            }}>
            <X />
          </button>
        </header>

        <PaletteTransfer {...props} />

        <ColorRow
          {...props}
          all />

        <p>
          {t("common:dragOrUseArrowKeysToReorderScroll")}
        </p>

        <div>
          <ColorField
            label={t("common:customColor")}
            value={ink.color}
            onChange={color => {
              return change({
                color
              });
            }} />

          <NumberField
            label={t("common:opacity")}
            value={Math.round((ink.opacity ?? 1) * 100)}
            max={100}
            change={value => {
              return change({
                opacity: value / 100
              });
            }} />

          <button
            className="btn"
            disabled={colors.includes(current) || colors.length >= 24}
            onClick={() => {
              return savePrefs({
                colors: [
                  ...colors,
                  current
                ]
              });
            }}>
            {t("common:add")}
          </button>

          <button
            className="btn"
            disabled={!colors.includes(current) || colors.length <= 1}
            onClick={() => {
              return savePrefs({
                colors: colors.filter(color => {
                  return color !== current;
                })
              });
            }}>
            {t("common:remove")}
          </button>
        </div>

        <div>
          <label>
            <span>
              {t("common:numberOfNibs")}
            </span>

            <Select
              label={t("common:numberOfNibs")}
              value={nibs.length}
              options={Array.from({
                length: 5
              }, (_unused, i) => {
                return {
                  value: i + 1,
                  label: String(i + 1)
                };
              })}
              onChange={value => {
                savePrefs({
                  nibs: Array.from({
                    length: Number(value)
                  }, (_unused, i) => {
                    return nibs[i] ?? 2 ** i;
                  })
                });
              }} />
          </label>

          {nibs.map((value, i) => {
            const title = t("common:level", {
              value1: String(i + 1)
            });

            return (
              <NumberField
                key={title}
                label={title}
                value={value}
                min={0.5}
                step={0.5}
                max={80}
                change={n => {
                  return savePrefs({
                    nibs: nibs.map((v, j) => {
                      return i === j ? n : v;
                    })
                  });
                }} />
            );
          })}
        </div>
      </dialog>,
      document.body
  );
}
