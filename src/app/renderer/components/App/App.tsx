import {
  lazy,
  Suspense,
  useEffect,
  useState
} from "react";

import {
  X
} from "lucide-react";

import type {
  ISettings
} from "@/settings/schema";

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

export default function App({
  prefs
}: { prefs: ISettings }): React.JSX.Element {
  const {
    page, opened, visible, image, navigate, extract
  } = useToolNavigation(prefs.enabled);

  const [
    warning,
    setWarning
  ] = useState("");

  useEffect(() => {
    let current = true;

    void window.deskHub.shortcutAvailable().then(available => {
      if (current) {
        setWarning(available ? "" : "截图快捷键已被占用，请在设置中更换。");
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
        visible={visible}
        page={page}
        navigate={navigate} />

      <main className={styles.workspace}>
        {visible.filter(id => {
          return opened.has(id);
        }).map(id => {
          return (
            <div
              key={id}
              className={styles.page}
              hidden={page !== id}>
              <Suspense>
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
          <Suspense>
            <Preferences prefs={prefs} />
          </Suspense>
        )}
      </main>

      {warning && (
        <div
          className={styles.warning}
          role="alert">
          {warning}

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
