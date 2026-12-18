/**
 * 「关于」区块：展示当前版本并提供手动检查更新入口。
 *
 * 点击「检查更新」后调用主进程的 update:check 通道，
 * 根据返回结果展示三种状态：检查中 / 有更新 / 已是最新（或检查失败）。
 */
import {
  useCallback,
  useState
} from "react";

import {
  Info,
  RefreshCw
} from "lucide-react";

import settings from "../../Settings.module.css";

/** 区块内部状态机：空闲、检查中、已最新、有更新、失败。 */
type TState = "idle" | "checking" | "latest" | "available" | "error";

/**
 * 根据当前状态生成提示文案。
 *
 * @param state 当前检查状态。
 * @param version 已知的当前版本号，可能为空。
 */
function describe(state: TState, version: string): string {
  if (state === "available") {
    return version ? `发现新版本（当前 ${version}）` : "发现新版本";
  }

  if (state === "latest") {
    return `已是最新版本（${version}）`;
  }

  if (state === "error") {
    return "检查失败，请检查网络后重试";
  }

  return "检查 GitHub Releases 中的新版本";
}

export default function About(): React.JSX.Element {
  const [
    state,
    setState
  ] = useState<TState>("idle");

  const [
    version,
    setVersion
  ] = useState("");

  // 点击按钮触发的检查。主进程弹窗提示更新的同时，这里也同步状态用于文案展示。
  const check = useCallback(async () => {
    setState("checking");

    try {
      const info = await window.deskHub.checkForUpdates();

      setVersion(info.current);
      setState(info.latest ? "available" : "latest");
    } catch {

      // 主进程抛出的错误（网络失败、正在检查中等）统一归为「检查失败」。
      setState("error");
    }
  }, []);

  const checking = state === "checking";

  const label = describe(state, version);

  return (
    <section>
      <h2>
        <Info
          size={18}
          aria-hidden />
        关于
      </h2>

      <div className={settings.group}>
        <div className={settings.row}>
          <span>
            <span>版本更新</span>

            <small>
              {label}
            </small>
          </span>

          <button
            type="button"
            className="btn"
            aria-disabled={checking}
            onClick={() => {
              void check();
            }}>
            <RefreshCw
              size={16}
              aria-hidden />

            {checking ? "正在检查…" : "检查更新"}
          </button>
        </div>
      </div>
    </section>
  );
}
