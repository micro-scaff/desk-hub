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
  status?: ReactNode;
  action: ReactNode;
  error: string;
  sidebar?: boolean;
  children: ReactNode;
}

export default function ImageWorkspace({
  title, status, action, error, sidebar = false, children
}: IWorkspaceProps): ReactElement {
  return (
    <div className={css.page}>
      <header className={css.header}>
        <h1>
          {title}
        </h1>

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
