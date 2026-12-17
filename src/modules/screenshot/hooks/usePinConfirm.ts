import {
  useEffect
} from "react";

export default function usePinConfirm(apply: () => void): void {
  useEffect(() => {
    const enter = (event: KeyboardEvent): void => {
      if (event.key !== "Enter" || event.isComposing || event.target instanceof HTMLButtonElement) {
        return;
      }

      event.preventDefault();
      apply();
    };

    window.addEventListener("keydown", enter);

    return () => {
      window.removeEventListener("keydown", enter);
    };
  }, [
    apply
  ]);
}
