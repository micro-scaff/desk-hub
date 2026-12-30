import type {
  ReactElement,
  ReactNode
} from "react";

import {
  CircleAlert
} from "lucide-react";

import css from "./ImageWorkspace.module.css";

interface IWorkspaceProps {
  title: string;
  headerExtra?: ReactNode;
  status?: ReactNode;
  action: ReactNode;
  error: string;
  sidebar?: boolean;
  children: ReactNode;
}

/**
 * 组合工作区的标题、可选功能切换、处理状态及内容。
 * @param props 标题、操作区、选项布局和页面内容。
 * @returns 图片与文档处理工作区。
 */
export default function ImageWorkspace(props: IWorkspaceProps): ReactElement {
  const {
    title, headerExtra, status, action, error, sidebar = false, children
  } = props;

  return (
    <div className={css.page}>
      <header className={css.header}>
        <h1>
          {title}
        </h1>

        {headerExtra}
        {status}
        {action}
      </header>

      <div
        className={css.columns}
        data-sidebar={sidebar}>
        {children}
      </div>

      {error && (
        <p
          className={css.error}
          role="alert">
          <CircleAlert
            size={16}
            aria-hidden />

          {error}
        </p>
      )}
    </div>
  );
}
