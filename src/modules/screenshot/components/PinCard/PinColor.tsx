import {
  useState
} from "react";
import type {
  JSX
} from "react";

import t from "@/i18";
import {
  ColorField
} from "@/shared/components";
import addPaletteColor from "@/shared/capture/utils/palette/addPaletteColor";

import parsePinColor from "../../utils/pin/parsePinColor";
import styles from "./PinCard.module.css";

interface IProps {
  value: string;
  update: (value: string) => void;
  notice: (value: string) => void;
}

export default function PinColor({
  value, update, notice
}: IProps): JSX.Element {
  const [
    hex,
    setHex
  ] = useState(value);

  const channels = [
    1,
    3,
    5,
    7
  ].map(i => {
    return Number.parseInt(value.slice(i, i + 2), 16);
  });

  function change(color: string): void {
    setHex(color);
    const next = parsePinColor(color);

    if (next) {
      update(next);
    }
  }

  return (
    <div
      className={styles.color}
      data-control="true">
      <div className={styles.row}>
        <ColorField
          label={t("screenshot:color")}
          value={value.slice(0, 7)}
          onChange={color => {
            change(color + value.slice(-2));
          }} />

        <span
          className={styles.patch}
          title={t("screenshot:colorPreviewWithTransparency")}
          aria-hidden>
          <span
            style={{
              backgroundColor: value
            }} />
        </span>

        <input
          value={hex}
          aria-label={t("screenshot:hexColor")}
          maxLength={9}
          onChange={event => {
            change(event.target.value);
          }}
          onBlur={() => {
            setHex(value);
          }} />
      </div>

      <div className={styles.row}>
        {[
          "R",
          "G",
          "B",
          "A"
        ].map((name, i) => {
          return (
            <label key={name}>
              {name}

              <input
                type="number"
                min={0}
                max={255}
                value={channels[i]}
                onChange={event => {
                  const n = event.target.valueAsNumber;

                  if (Number.isSafeInteger(n) && n >= 0 && n <= 255) {
                    const start = 1 + i * 2;

                    change(value.slice(0, start) + n.toString(16).padStart(2, "0") + value.slice(start + 2));
                  }
                }} />
            </label>
          );
        })}
      </div>

      <div className={styles.row}>
        <button
          className="btn"
          onClick={() => {
            void window.deskHub.copyText(value).then(() => {
              notice("色值已复制");
            });
          }}>
          {t("screenshot:copyColorValue")}
        </button>

        <button
          className="btn primary"
          onClick={() => {
            notice(addPaletteColor(value) ? "已加入标注调色板" : "无法添加，请检查色板容量");
          }}>
          {t("screenshot:addToPalette")}
        </button>
      </div>
    </div>
  );
}
