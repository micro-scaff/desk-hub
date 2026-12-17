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
        data-editor-palette
        className={styles.dialog}
        ref={dialogRef}
        onClose={close}
        aria-label="标注调色板">
        <header>
          <h2>调色板与笔尖</h2>

          <button
            aria-label="关闭调色板"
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

        <p>拖动或用左右键排序，滚轮调整不透明度。最多 24 色。</p>

        <div>
          <input
            aria-label="自定义颜色"
            type="color"
            value={ink.color}
            onChange={e => {
              return change({
                color: e.target.value
              });
            }} />

          <NumberField
            label="不透明度 %"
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
          添加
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
          移除
          </button>
        </div>

        <div>
          <label>
            <span>笔尖数量</span>

            <select
              value={nibs.length}
              onChange={e => {
                savePrefs({
                  nibs: Array.from(
                      {
                        length: Number(e.target.value)
                      },
                      (_unused, i) => {
                        return nibs[i] ?? 2 ** i;
                      }
                  )
                });
              }}>
              {[
                1,
                2,
                3,
                4,
                5
              ].map(n => {
                return (
                  <option key={n}>
                    {n}
                  </option>
                );
              })}
            </select>
          </label>

          {nibs.map((value, i) => {
            const title = `第 ${i + 1} 档`;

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
