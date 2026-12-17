import {
  createElement,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  ChevronDown,
  Image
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
import CoverPicker from "../CoverPicker/CoverPicker";
import styles from "./ToolPicker.module.css";

type TTool = readonly [TDrawingTool, string, LucideIcon];
interface IProps extends Pick<IToolPickerProps, "tool" | "setTool"> {
  items: readonly TTool[];
  title: string;
  docked?: boolean;
  cover?: IToolPickerProps;
}

export default function ToolGroup({
  tool, setTool, title, items, docked, cover
}: IProps): JSX.Element {
  const triggerRef = useRef<HTMLButtonElement>(null);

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

  const current: TTool = cover && typeof tool === "object"
    ? [
      tool,
      "图片遮挡",
      Image
    ]
    : items.find(([
      value
    ]) => {
      return tool === value;
    }) ?? last;

  const [
    id,
    label,
    Icon
  ] = current;

  function close(): void {
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div
      className={styles.group}
      data-opens-down={docked || down}
      data-docked={docked}
      data-editor-menu={open}
      data-active={tool === id}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
      onKeyDown={event => {
        if (!(event.key === "Escape" && open)) {
          return;
        }

        close();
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
        ref={triggerRef}
        aria-label={title}
        title={title}
        aria-expanded={open}
        className={styles.toggle}
        onClick={event => {
          if (!docked) {
            setDown(event.currentTarget.getBoundingClientRect().top < 148);
          }

          return setOpen(!open);
        }}>
        <ChevronDown />
      </button>

      {/* 选择文件时菜单会先收起，保持图片选择器挂载，直到完成解码。 */}
      {(open || cover) && (
        <div
          hidden={!open}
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
                  close();
                  setTool(value);
                }}>
                {createElement(Symbol)}
                {name}
              </button>
            );
          })}

          {cover && (
            <CoverPicker
              {...cover}
              onPick={close} />
          )}
        </div>
      )}
    </div>
  );
}
