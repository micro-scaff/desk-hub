import {
  useEffect
} from "react";

/**
 * 在贴图确认界面监听回车键，跳过输入法组合和按钮自身的键盘事件。
 * @param apply 键盘确认时执行的操作。
 * @returns {void} 无返回值。
 */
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
