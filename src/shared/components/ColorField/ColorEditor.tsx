import {
  useState
} from "react";
import type {
  PointerEvent
} from "react";

import t from "@/i18";
import {
  isHex
} from "@/theme/defaults";

import type IProps from "./IProps";
import formatColor from "./formatColor";
import parseColor from "./parseColor";
import styles from "./ColorField.module.css";

const colors = [
  "#ffffff",
  "#161620",
  "#ea3d4e",
  "#ff922b",
  "#ffcf37",
  "#2fb978",
  "#0ca5b0",
  "#3779ee",
  "#8050c7",
  "#e94c98"
];

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export default function ColorEditor({
  value, apply
}: IProps): React.JSX.Element {
  const [
    hsv,
    setHsv
  ] = useState(() => {
    return parseColor(value);
  });

  const [
    text,
    setText
  ] = useState(value);

  const [
    hue,
    saturation,
    light
  ] = hsv;

  const color = formatColor(...hsv);

  const valid = isHex(text.trim().replace(/^#?/, "#"));

  function change(h: number, x: number, y: number): void {
    setHsv([
      h,
      x,
      y
    ]);
    setText(formatColor(h, x, y));
  }

  function point(event: PointerEvent<HTMLButtonElement>): void {
    const area = event.currentTarget.getBoundingClientRect();

    change(hue, clamp((event.clientX - area.left) / area.width), clamp(1 - (event.clientY - area.top) / area.height));
  }

  return (
    <>
      <button
        type="button"
        className={styles.gradient}
        style={{
          backgroundColor: `hsl(${hue}, 100%, 50%)`
        }}
        aria-label={t("common:leftRightAdjustsSaturationUpDownAdjustsBrightness")}
        aria-description={color}
        onPointerDown={event => {
          event.currentTarget.setPointerCapture(event.pointerId);
          point(event);
        }}
        onPointerMove={event => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            point(event);
          }
        }}
        onKeyDown={event => {
          const dx = Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");

          const dy = Number(event.key === "ArrowUp") - Number(event.key === "ArrowDown");

          if (dx || dy) {
            event.preventDefault();
            const step = event.shiftKey ? 0.1 : 0.01;

            change(hue, clamp(saturation + dx * step), clamp(light + dy * step));
          }
        }}>
        <i style={{
          left: `${saturation * 100}%`,
          top: `${(1 - light) * 100}%`,
          background: color
        }} />
      </button>

      <input
        type="range"
        className={styles.hue}
        aria-label={t("common:hue")}
        min={0}
        max={360}
        value={hue}
        onChange={event => {
          change(event.target.valueAsNumber, saturation, light);
        }} />

      <div className={styles.swatches}>
        {colors.map(item => {
          return (
            <button
              type="button"
              key={item}
              style={{
                backgroundColor: item
              }}
              aria-label={item}
              title={item}
              aria-pressed={item === color}
              onClick={() => {
                apply(item);
              }} />
          );
        })}
      </div>

      <div className={styles.row}>
        <i style={{
          background: color
        }} />

        <input
          type="text"
          value={text}
          maxLength={8}
          spellCheck={false}
          aria-label={t("common:hexColor")}
          aria-invalid={!valid}
          onFocus={event => {
            event.currentTarget.select();
          }}
          onChange={event => {
            const next = event.target.value;

            const hex = next.trim().replace(/^#?/, "#");

            setText(next);

            if (isHex(hex)) {
              setHsv(parseColor(hex));
            }
          }}
          onKeyDown={event => {
            if (!(event.key === "Enter" && !event.nativeEvent.isComposing)) {
              return;
            }

            event.preventDefault();

            if (valid) {
              apply(color);
            }
          }} />

        <button
          type="button"
          className="btn primary"
          disabled={!valid}
          onClick={() => {
            apply(color);
          }}>
          {t("common:apply")}
        </button>
      </div>

      {!valid && (
        <small role="alert">
          {t("common:enterASixDigitHexColorEG2")}
        </small>
      )}
    </>
  );
}
