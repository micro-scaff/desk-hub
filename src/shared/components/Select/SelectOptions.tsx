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

/**
 * 按分组渲染候选项，并区分键盘预览项和已选项。
 * @param props 列表状态和选择操作。
 * @param props.options 按显示顺序排列的选项。
 * @param props.id 生成选项元素标识的前缀。
 * @param props.active 当前预览项的索引。
 * @param props.current 已确认选项的索引。
 * @param props.choose 按索引确认选择的回调。
 * @returns 分组标题与选项列表。
 */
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
