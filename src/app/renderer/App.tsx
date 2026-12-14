import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useState
} from "react";

import {
  Settings2,
  X
} from "lucide-react";

import type {
  ISettings
} from "@/settings/schema";
import {
  toolIds,
  toolNames
} from "@/shared/contracts/tools";
import type {
  TPage
} from "@/shared/contracts/tools";
import type {
  IImageInput
} from "@/shared/image/input";

import {
  tools
} from "../registry/tools";
import styles from "./App.module.css";

const Preferences = lazy(() => {
  return import("@/settings");
});

export default function App({
  prefs
}: { prefs: ISettings }): React.JSX.Element {
  const first = toolIds.find(id => {
    return prefs.enabled[id];
  }) ?? "settings";

  const [
    page,
    setPage
  ] = useState<TPage>(first);

  const [
    opened,
    setOpened
  ] = useState<Set<TPage>>(() => {
    return new Set([
      first
    ]);
  });

  const [
    image,
    setImage
  ] = useState<IImageInput & { id: string }>();

  const [
    warning,
    setWarning
  ] = useState("");

  const navigate = useCallback((next: TPage) => {
    setPage(next);
    setOpened(previous => {
      return (previous.has(next) ? previous : new Set([
        ...previous,
        next
      ]));
    });
  }, []);

  const extract = useCallback((blob: Blob) => {
    setImage({
      id: crypto.randomUUID(),
      blob,
      name: "屏幕截图.png"
    });
    navigate("ocr");
  }, [
    navigate
  ]);

  useEffect(() => {
    const api = window.deskHub;

    const removeNavigate = api.onNavigate(navigate);

    const removeExtract = api.onExtract(bytes => {
      return extract(new Blob([
        new Uint8Array(bytes)
      ], {
        type: "image/png"
      }));
    });

    return () => {
      removeNavigate();
      removeExtract();
    };
  }, [
    navigate,
    extract
  ]);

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
    prefs.shortcut,
    prefs.enabled.screenshot
  ]);

  if (page !== "settings" && prefs.enabled[page] === false) {
    navigate(first);
  }

  if (image && !prefs.enabled.ocr) {
    setImage(undefined);
  }

  const visible = toolIds.filter(id => {
    return prefs.enabled[id];
  });

  return (
    <div
      className={styles.frame}
      data-mac={window.deskHub.mac}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <svg
            width="36"
            height="38"
            viewBox="0 0 40 42"
            fill="none"
            aria-hidden="true">
            <path
              fill="currentColor"
              d="M9 4Q9 0 13 2L31 10Q38 13 38 22V28L9 15Z" />

            <path
              fill="currentColor"
              d="M9 14L21 18Q27 20 27 24T21 30L5 39H21Q38 39 38 23Q38 17 34 13L9 4Z" />

            <path
              fill="white"
              opacity=".25"
              d="M9 3Q9 0 13 2L31 10Q34 11 35 13L20 19L9 15Z" />

            <path
              fill="black"
              opacity=".25"
              d="M5 39L21 30Q29 30 32 36Q28 39 21 39Z" />

            <rect
              x="2"
              y="15"
              width="14"
              height="24"
              rx="3"
              fill="currentColor" />

            <path
              fill="white"
              opacity=".16"
              d="M2 36V18Q2 15 5 15H13Q16 15 16 18V28Z" />
          </svg>
          DeskHub
        </div>

        <nav aria-label="工具">
          {visible.map(id => {
            const Icon = tools[id].icon;

            return (
              <button
                key={id}
                aria-current={page === id ? "page" : undefined}
                onClick={() => {
                  return navigate(id);
                }}>
                <Icon
                  size={20}
                  strokeWidth={1.8} />

                {toolNames[id]}
              </button>
            );
          })}
        </nav>

        <button
          className={styles.settings}
          aria-current={page === "settings" ? "page" : undefined}
          onClick={() => {
            return navigate("settings");
          }}>
          <Settings2 size={20} />
          设置
        </button>
      </aside>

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
                {tools[id].render({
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
