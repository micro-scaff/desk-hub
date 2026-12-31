import {
  useState
} from "react";

import {
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import t from "@/i18";

import styles from "../fields.module.css";

interface IProps {
  selected: number;
  count: number;
  choose: (value:number)=>void;
}

/**
 * 逐句前后移动，长片可按编号直接跳转。
 * @param props 当前索引、总条数与跳转命令。
 * @returns 校对用的字幕导航条。
 */
export default function CueJump(props:IProps):React.JSX.Element {
  const {
    selected, count, choose
  } = props;

  const [
    value,
    setValue
  ] = useState<string>();

  return (
    <div className={styles.pager}>
      <button
        className="btn"
        aria-label={t("recorder:editPrevious")}
        disabled={selected === 0}
        onClick={() => {
          choose(selected - 1);
        }}>
        <ChevronLeft />
      </button>

      <span>
        <input
          type="number"
          min={1}
          max={count}
          aria-label={t("recorder:editCueNumber")}
          value={value ?? selected + 1}
          onChange={event => {
            setValue(event.target.value);
          }}
          onKeyDown={event => {
            if(event.key === "Enter") {
              event.currentTarget.blur();
            }else if(event.key === "Escape") {
              setValue(undefined);
            }
          }}
          onBlur={() => {
            const num = Number(value);

            if (Number.isSafeInteger(num) && num >= 1 && num <= count) {
              choose(num - 1);
            }

            setValue(undefined);
          }} />

        {` / ${count}`}
      </span>

      <button
        className="btn"
        aria-label={t("recorder:editNext")}
        disabled={selected === count - 1}
        onClick={() => {
          choose(selected + 1);
        }}>
        <ChevronRight />
      </button>
    </div>
  );
}
