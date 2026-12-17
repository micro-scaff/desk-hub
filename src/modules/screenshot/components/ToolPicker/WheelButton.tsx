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
