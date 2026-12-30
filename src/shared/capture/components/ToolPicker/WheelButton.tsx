import {
  useEffect,
  useRef
} from "react";
import type {
  ComponentProps,
  JSX
} from "react";

interface IProps extends ComponentProps<"button"> {
  onStep: (direction: number) => void;
}

/**
 * 为普通按钮增加滚轮步进操作。
 * @param props 按钮属性及滚轮回调。
 * @param props.onStep 按滚轮方向调整数值的回调。
 * @returns 支持滚轮操作的按钮。
 */
export default function WheelButton({
  onStep, ...props
}: IProps): JSX.Element {
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const button = buttonRef.current;

    function wheel(event: WheelEvent): void {
      if (event.deltaY === 0) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      onStep(-Math.sign(event.deltaY));
    }

    button?.addEventListener("wheel", wheel, {
      passive: false
    });

    return () => {
      return button?.removeEventListener("wheel", wheel);
    };
  }, [
    onStep
  ]);

  return (
    <button
      ref={buttonRef}
      type="button"
      {...props} />
  );
}
