import {
  lazy,
  Suspense,
  useEffect,
  useState
} from "react";

import {
  CircleAlert,
  X
} from "lucide-react";

import type {
  ISettings
} from "@/settings/schema";
import type {
  TPage
} from "@/shared/contracts/tools";

import {
  renderTool
} from "../../../registry/tools";
import Sidebar from "../Sidebar/Sidebar";
import {
  useToolNavigation
} from "../../hooks/useToolNavigation";
import styles from "./App.module.css";

const Preferences = lazy(() => {
  return import("@/settings");
});

const loading = (
  <div
    className={styles.loading}
    role="status">
正在加载…
  </div>
);

export default function App({
  prefs
}: { prefs: ISettings }): React.JSX.Element {
  const {
    page, backTarget, opened, visible, image, navigate, extract
  } = useToolNavigation(prefs.enabled);

  const [
    versions,
    setVersions
  ] = useState<Partial<Record<TPage, number>>>({});

  useEffect(() => {

    // 只重新加载导入的工具，其他已打开页面的预览与编辑状态保持不变。
    return window.deskHub.onImported(keys => {
      setVersions(previous => {
        const next = {
          ...previous
        };

        for (const key of keys) {
          next[key] = (next[key] ?? 0) + 1;
        }

        return next;
      });
    });
  }, []);

  const [
    warning,
    setWarning
  ] = useState("");

  useEffect(() => {
    let current = true;

    void window.deskHub.shortcutAvailable().then(available => {
      if (current) {
        setWarning(available ? "" : "截图快捷键已被占用");
      }
    });

    return () => {
      current = false;
    };
  }, [
    prefs
  ]);

  return (
    <div
      className={styles.frame}
      data-mac={window.deskHub.mac}>
      <Sidebar
        alternateSearch={prefs.enabled.screenshot && prefs.shortcut === (window.deskHub.mac ? "Command+K" : "Control+K")}
        visible={visible}
        page={page}
        navigate={navigate} />

      <main className={styles.workspace}>
        {visible.filter(id => {
          return opened.has(id);
        }).map(id => {
          return (
            <div
              key={`${id}-${versions[id] ?? 0}`}
              className={styles.page}
              hidden={page !== id}>
              <Suspense fallback={loading}>
                {renderTool({
                  id,
                  active: page === id,
                  shortcut: prefs.shortcut,
                  openSettings: () => {
                    return navigate("settings");
                  },
                  extractText: prefs.enabled.ocr ? extract : undefined,
                  image
                })}
              </Suspense>
            </div>
          );
        })}

        {page === "settings" && (
          <Suspense fallback={loading}>
            <Preferences
              prefs={prefs}
              onBack={backTarget ? () => {
                navigate(backTarget);
              } : undefined} />
          </Suspense>
        )}
      </main>

      {warning && page !== "settings" && (
        <div
          className={styles.warning}
          role="alert">
          <CircleAlert size={17} />
          {warning}

          <button onClick={() => {
            navigate("settings");
          }}>
            打开设置
          </button>

          <button
            aria-label="关闭提示"
            onClick={() => {
              return setWarning("");
            }}>
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
