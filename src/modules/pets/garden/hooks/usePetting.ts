/** 管理庭院中连续轻触宠物时的爱心和抚摸反馈。 */
import {
  useEffect,
  useState
} from "react";

/**
 * 每次触摸重播爱心并延长本轮反馈，退出庭院时取消计时。
 * @returns 本轮触摸序号和触摸回调，序号为零表示没有抚摸。
 */
export default function usePetting(): readonly [number, () => void] {
  const [
    touch,
    setTouch
  ] = useState(0);

  useEffect(() => {
    if (touch === 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      setTouch(0);
    }, 1250);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    touch
  ]);

  return [
    touch,
    () => {
      setTouch(value => {
        return value + 1;
      });
    }
  ];
}
