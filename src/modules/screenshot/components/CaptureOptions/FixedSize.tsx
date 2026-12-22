import t from "@/i18";

import styles from "./CaptureOptions.module.css";

const presets = [
  [
    640,
    480
  ],
  [
    800,
    600
  ],
  [
    1280,
    720
  ]
];

interface IProps {
  width: string;
  height: string;
  setWidth: (value:string) => void;
  setHeight: (value:string) => void;
}

export default function FixedSize({
  width, height, setWidth, setHeight
}: IProps): React.JSX.Element {
  return (
    <>
      <div className={styles.choices}>
        {presets.map(([
          w,
          h
        ]) => {
          return (
            <button
              type="button"
              key={w}
              aria-pressed={Number(width) === w && Number(height) === h}
              onClick={() => {
                setWidth(String(w));
                setHeight(String(h));
              }}>
              {`${w} × ${h}`}
            </button>
          );
        })}
      </div>

      <div>
        <label>
          <span>
            {t("screenshot:width")}
          </span>

          <input
            type="number"
            min={1}
            required
            value={width}
            onChange={event => {
              return setWidth(event.target.value);
            }} />
        </label>

        <label>
          <span>
            {t("screenshot:height")}
          </span>

          <input
            type="number"
            min={1}
            required
            value={height}
            onChange={event => {
              return setHeight(event.target.value);
            }} />
        </label>

        <span>px</span>
      </div>
    </>
  );
}
