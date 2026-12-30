import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState
} from "react";

import t from "@/i18";

import type {
  TLoginItem
} from "../../schema";
import settings from "../../Settings.module.css";

function describe(state?: TLoginItem): string {
  switch (state) {
    case "development": {
      return t("common:loginDevelopment");
    }
    case "unsupported": {
      return t("common:loginUnsupported");
    }
    case "approval": {
      return t("common:loginApproval");
    }
    case "blocked": {
      return t("common:loginBlocked");
    }
    case "enabled":
    case "disabled": {
      return t("common:loginBackground", {
        location: t(window.deskHub.mac ? "common:menuBar" : "common:systemTray")
      });
    }
    default: {
      return t("common:loginLoading");
    }
  }
}

/**
 * 读取系统登录项并提交开机启动偏好。
 * @param props 全局设置是否正在保存。
 * @param props.busy 是否正在保存设置。
 * @returns 登录项开关和当前系统提示。
 */
export default function LoginItem(props: { busy: boolean }): React.JSX.Element {
  const {
    busy
  } = props;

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

      setError(failed ? t("common:changeNotAppliedCheckSystemLoginItemSettings") : "");
    } catch {
      setError(t((enabled === undefined) ? "common:cannotReadLoginItemsReopenSettings" : "common:cannotChangeLaunchAtLoginTryAgain"));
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
        <span>
          {t("common:launchAtLogin")}
        </span>

        <small
          id={hintId}
          role={error ? "alert" : "status"}>
          {error || describe(state)}
        </small>
      </span>

      <input
        type="checkbox"
        role="switch"
        aria-label={t("common:launchAtLogin")}
        aria-describedby={hintId}
        checked={state === "enabled"}
        disabled={busy || !state || state === "development" || state === "unsupported"}
        onChange={event => {
          void update(event.target.checked);
        }} />
    </label>
  );
}
