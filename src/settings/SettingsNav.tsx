import {
  Database,
  Info,
  LayoutGrid,
  Palette,
  ScanLine,
  SlidersHorizontal
} from "lucide-react";

import styles from "./SettingsNav.module.css";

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

interface IProps {
  section: TSection;
  setSection: (section: TSection) => void;
}

export default function SettingsNav({
  section, setSection
}: IProps): React.JSX.Element {
  return (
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
  );
}
