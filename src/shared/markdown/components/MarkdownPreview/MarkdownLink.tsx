import {
  useRef,
  useState
} from "react";
import type {
  ReactNode
} from "react";

import t from "@/i18";
import webLink from "@/shared/contracts/capture/webLink";

import styles from "./MarkdownPreview.module.css";

interface ILinkProps {
  href: string;
  children: ReactNode;
}

/**
 * 展示实际网页地址，用户确认后交由默认浏览器打开。
 * @param props 链接目标及可见内容。
 * @param props.href Markdown 中的链接地址。
 * @param props.children 链接文字及其行内格式。
 * @returns 带确认操作的链接，地址无效时仅返回链接内容。
 */
export default function MarkdownLink({
  href, children
}: ILinkProps): ReactNode {
  const [
    visible,
    setVisible
  ] = useState(false);

  const [
    error,
    setError
  ] = useState(false);

  const buttonRef = useRef<HTMLButtonElement>(null);

  const url = webLink(href);

  if (!url) {
    return children;
  }

  function close(): void {
    setVisible(false);
    buttonRef.current?.focus();
  }

  return (
    <span
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setVisible(false);
        }
      }}
      onKeyDown={event => {
        if (!(visible && event.key === "Escape")) {
          return;
        }

        event.preventDefault();
        event.stopPropagation();
        close();
      }}>
      <button
        className={styles.link}
        ref={buttonRef}
        type="button"
        aria-expanded={visible}
        title={url}
        onClick={() => {
          setError(false);
          setVisible(!visible);
        }}>
        {children}
      </button>

      {visible && (
        <span className={styles.address}>
          <bdi
            dir="ltr"
            tabIndex={0}>
            {url}
          </bdi>

          <button
            type="button"
            onClick={() => {
              void window.deskHub.markdown.openLink(url).then(close).catch(() => {
                setError(true);
              });
            }}>
            {t("common:openWebPage")}
          </button>

          <button
            type="button"
            onClick={close}>
            {t("common:cancel")}
          </button>

          {error && (
            <span role="alert">
              {t("common:cannotOpenThePageCheckTheAddress")}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
