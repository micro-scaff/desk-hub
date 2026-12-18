import {
  useEffect,
  useState
} from "react";

import {
  ArrowLeft,
  CircleAlert,
  CircleCheck,
  Database,
  Info,
  LayoutGrid,
  Palette,
  ScanLine,
  SlidersHorizontal
} from "lucide-react";

import {
  Appearance,
  DataTransfer,
  General,
  ToolSettings
} from "./components";
import type {
  ISettings
} from "./schema";
import About from "./components/About/About";
import Capture from "./components/Capture/Capture";
import styles from "./Settings.module.css";

const captions = {
  idle: "更改自动保存",
  saving: "正在保存…",
  saved: "已保存"
};

// 左侧导航分组，顺序与原有单页区块一致。
const sections = [
  {
    id: "appearance",
    label: "外观",
    icon: Palette
  },
  {
    id: "general",
    label: "通用",
    icon: SlidersHorizontal
  },
  {
    id: "capture",
    label: "截屏与贴图",
    icon: ScanLine
  },
  {
    id: "data",
    label: "数据迁移",
    icon: Database
  },
  {
    id: "about",
    label: "关于",
    icon: Info
  },
  {
    id: "tools",
    label: "工具管理",
    icon: LayoutGrid
  }
] as const;

type TSection = (typeof sections)[number]["id"];

interface IPreferencesProps {
  prefs: ISettings;
  onBack?: () => void;
}

export default function Preferences({
  prefs, onBack
}: IPreferencesProps): React.JSX.Element {
  const [
    section,
    setSection
  ] = useState<TSection>("appearance");

  const [
    error,
    setError
  ] = useState("");

  const [
    status,
    setStatus
  ] = useState<keyof typeof captions>("idle");

  const busy = status === "saving";

  useEffect(() => {
    if (status !== "saved") {
      return;
    }

    const timer = window.setTimeout(() => {
      setStatus("idle");
    }, 2500);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    status
  ]);

  async function save(changes: Partial<ISettings>): Promise<boolean> {
    if (busy) {
      return false;
    }

    setStatus("saving");
    setError("");

    try {
      await window.deskHub.saveSettings({
        ...prefs,
        ...changes
      });
      setStatus("saved");

      return true;
    } catch (error) {
      setStatus("idle");
      setError(String(error).includes("快捷键") ? "快捷键已被占用或系统不支持，请换一个组合。" : "设置保存失败，请重试。");

      return false;
    }
  }

  function updateAppearance(value: Partial<ISettings["appearance"]>): Promise<boolean> {
    return save({
      appearance: {
        ...prefs.appearance,
        ...value
      }
    });
  }

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <button
            type="button"
            className="btn"
            aria-label="返回"
            title={onBack ? "返回" : "请先启用工具"}
            disabled={!onBack}
            onClick={onBack}>
            <ArrowLeft aria-hidden />
          </button>

          <h1>设置</h1>
        </div>

        {error ? (
          <p
            role="alert"
            className={styles.error}>
            <CircleAlert
              size={16}
              aria-hidden />

            {error}
          </p>
        ) : (
          <p
            role="status"
            data-saved={status === "saved"}>
            {status === "saved" && (
              <CircleCheck
                size={16}
                aria-hidden />
            )}

            {captions[status]}
          </p>
        )}
      </header>

      <div className={styles.body}>
        <nav
          className={styles.nav}
          aria-label="设置分类">
          {sections.map(({
            id, label, icon
          }) => {
            const Icon = icon;

            return (
              <button
                key={id}
                type="button"
                aria-current={section === id ? "page" : undefined}
                onClick={() => {
                  setSection(id);
                }}>
                <Icon
                  size={18}
                  aria-hidden />

                {label}
              </button>
            );
          })}
        </nav>

        <div className={styles.content}>
          {section === "appearance" && (
            <Appearance
              appearance={prefs.appearance}
              busy={busy}
              onChange={updateAppearance} />
          )}

          {section === "general" && (
            <General
              shortcut={prefs.shortcut}
              closeToTray={prefs.closeToTray}
              screenshot={prefs.enabled.screenshot}
              busy={busy}
              onChange={save} />
          )}

          {section === "capture" && <Capture />}
          {section === "data" && <DataTransfer busy={busy} />}
          {section === "about" && <About />}

          {section === "tools" && (
            <ToolSettings
              enabled={prefs.enabled}
              busy={busy}
              onChange={save} />
          )}
        </div>
      </div>
    </div>
  );
}
