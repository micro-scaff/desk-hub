import {
  createElement,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  ChevronDown
} from "lucide-react";
import type {
  LucideIcon
} from "lucide-react";

import type {
  IToolPickerProps
} from "../../types";
import type {
  TDrawingTool
} from "../../utils/drawing";
import styles from "./ToolPicker.module.css";

type TTool = readonly [TDrawingTool, string, LucideIcon];
interface IProps extends Pick<IToolPickerProps, "tool" | "setTool"> {
  items: readonly TTool[];
  title: string;
}

export default function ToolGroup({
  tool, setTool, title, items
}: IProps): JSX.Element {
  const [
    down,
    setDown
  ] = useState(false);

  const [
    open,
    setOpen
  ] = useState(false);

  const [
    last,
    setLast
  ] = useState(items[0]);

  const [
    id,
    label,
    Icon
  ] =
    items.find(([
      value
    ]) => {
      return tool === value;
    }) ?? last;

  return (
    <div
      className={styles.group}
      data-opens-down={down}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
      onKeyDown={event => {
        if (!(event.key === "Escape" && open)) {
          return;
        }

        setOpen(false);
        event.preventDefault();
        event.stopPropagation();
      }}>
      <button
        aria-label={label}
        aria-pressed={tool === id}
        title={label}
        onClick={() => {
          setOpen(false);
          setTool(id);
        }}>
        {createElement(Icon)}
      </button>

      <button
        aria-label={title}
        title={title}
        aria-expanded={open}
        className={styles.toggle}
        onClick={event => {
          setDown(event.currentTarget.getBoundingClientRect().top < 148);

          return setOpen(!open);
        }}>
        <ChevronDown />
      </button>

      {open && (
        <div
          className={styles.choices}
          role="group"
          aria-label={title}>
          {items.map(item => {
            const [
              value,
              name,
              Symbol
            ] = item;

            return (
              <button
                key={name}
                aria-pressed={tool === value}
                onClick={() => {
                  setLast(item);
                  setOpen(false);
                  setTool(value);
                }}>
                {createElement(Symbol)}
                {name}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
