import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  MoreHorizontal,
  Pin,
  PinOff,
  RotateCcw,
  X
} from "lucide-react";

import type {
  TPinCommand
} from "../../types";
import styles from "./PinToolbar.module.css";

interface IProps {
  pinned: boolean;
  run: (action: TPinCommand) => Promise<void>;
}

/** 贴图显示时直接展开。收起状态只属于当前窗口，鼠标离开、拖动、缩放都不会改变它。 */
export default function PinToolbar({
  pinned, run
}: IProps): JSX.Element {
  const [
    collapsed,
    setCollapsed
  ] = useState(false);

  const label = collapsed ? "展开工具条" : "收起工具条";

  return (
    <div
      role="toolbar"
      aria-label="贴图工具"
      className={styles.actions}>
      <button
        type="button"
        className={styles.more}
        aria-label="更多贴图操作"
        title="更多贴图操作"
        onClick={() => {
          window.deskHub.pin.menu();
        }}>
        <MoreHorizontal />
      </button>

      <button
        type="button"
        className={styles.fold}
        aria-label={label}
        title={label}
        aria-expanded={!collapsed}
        onClick={() => {
          setCollapsed(!collapsed);
        }}>
        {collapsed ? <ChevronLeft /> : <ChevronRight />}
      </button>

      <div
        className={styles.items}
        data-collapsed={collapsed}>
        <button
          type="button"
          title="复制图片"
          aria-label="复制图片"
          onClick={() => {
            void run("copy");
          }}>
          <Copy />
        </button>

        <button
          type="button"
          title="保存图片"
          aria-label="保存图片"
          onClick={() => {
            void run("save");
          }}>
          <Download />
        </button>

        <button
          type="button"
          title="还原大小和透明度 (0)"
          aria-label="还原大小和透明度"
          className={styles.reset}
          onClick={() => {
            void run("reset");
          }}>
          <RotateCcw />
        </button>

        <button
          type="button"
          title={pinned ? "取消置顶 (T)" : "始终置顶 (T)"}
          aria-label={pinned ? "取消置顶" : "始终置顶"}
          aria-pressed={pinned}
          onClick={() => {
            void run("toggle");
          }}>
          {pinned ? <Pin /> : <PinOff />}
        </button>

        <button
          type="button"
          title="关闭贴图 (Esc)"
          aria-label="关闭贴图"
          className={styles.close}
          onClick={() => {
            void run("close");
          }}>
          <X />
        </button>
      </div>
    </div>
  );
}
