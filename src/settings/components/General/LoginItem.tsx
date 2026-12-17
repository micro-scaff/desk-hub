import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState
} from "react";

import type {
  TLoginItem
} from "../../schema";
import settings from "../../Settings.module.css";

function describe(state?: TLoginItem): string {
  switch (state) {
    case "development": {
      return "安装打包后的 DeskHub 即可设置开机启动";
    }
    case "unsupported": {
      return "当前系统不支持开机启动";
    }
    case "approval": {
      return "请在「系统设置 → 通用 → 登录项与扩展」中允许 DeskHub 启动";
    }
    case "blocked": {
      return "Windows 已禁用 DeskHub，请检查任务管理器中的启动应用";
    }
    case "enabled":
    case "disabled": {
      return `登录系统后常驻${window.deskHub.mac ? "菜单栏" : "系统托盘"}，不打开主窗口`;
    }
    default: {
      return "正在读取系统登录项…";
    }
  }
}

export default function LoginItem({
  busy
}: { busy: boolean }): React.JSX.Element {
  const hintId = useId();

  const [
    state,
    setState
  ] = useState<TLoginItem>();

  const [
    error,
    setError
  ] = useState("");

  const pendingRef = useRef(false);

  const update = useCallback(async (enabled?: boolean) => {
    if (pendingRef.current) {
      return;
    }

    pendingRef.current = true;

    try {
      const result = await window.deskHub.loginItem(enabled);

      setState(result);
      const failed = (enabled && result === "disabled") || (enabled === false && result === "enabled");

      setError(failed ? "更改未生效，请检查系统登录项设置。" : "");
    } catch {
      setError(enabled === undefined ? "无法读取登录项，请重新打开设置。" : "无法更改开机启动，请重试。");
    } finally {
      pendingRef.current = false;
    }
  }, []);

  useEffect(() => {
    function refresh(): void {
      void update();
    }

    refresh();
    window.addEventListener("focus", refresh);

    return () => {
      window.removeEventListener("focus", refresh);
    };
  }, [
    update
  ]);

  return (
    <label className={settings.row}>
      <span>
        <span>开机启动</span>

        <small
          id={hintId}
          role={error ? "alert" : "status"}>
          {error || describe(state)}
        </small>
      </span>

      <input
        type="checkbox"
        role="switch"
        aria-label="开机启动"
        aria-describedby={hintId}
        checked={state === "enabled"}
        disabled={busy || !state || state === "development" || state === "unsupported"}
        onChange={event => {
          void update(event.target.checked);
        }} />
    </label>
  );
}
