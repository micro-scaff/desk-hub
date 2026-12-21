import {
  Fragment
} from "react";

import {
  Check
} from "lucide-react";

import type ISelectOption from "./ISelectOption";
import styles from "./Select.module.css";

interface IProps {
  options: readonly ISelectOption[];
  id: string;
  active: number;
  current: number;
  choose: (index: number) => void;
}

export default function SelectOptions({
  options, id, active, current, choose
}: IProps): React.JSX.Element {
  return (
    <>
      {options.map((item, index) => {
        return (
          <Fragment key={item.value}>
            {item.group && item.group !== options[index - 1]?.group && (
              <div
                className={styles.group}
                aria-hidden>
                {item.group}
              </div>
            )}

            <div
              role="option"
              id={`${id}-${index}`}
              aria-label={item.group ? `${item.group} ${item.label}` : item.label}
              aria-selected={index === current}
              aria-disabled={item.disabled}
              data-active={index === active}
              className={styles.item}
              onMouseDown={event => {
                event.preventDefault();
              }}
              onClick={() => {
                choose(index);
              }}>
              <span>
                {item.label}
              </span>

              {index === current && (
                <Check
                  size={15}
                  aria-hidden />
              )}
            </div>
          </Fragment>
        );
      })}
    </>
  );
}
