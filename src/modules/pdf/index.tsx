import {
  Activity
} from "react";

import t from "@/i18";
import useDocumentMode from "@/shared/hooks/useDocumentMode";
import {
  useOfficeJob
} from "@/shared/office/hooks";
import {
  imageOutput
} from "@/shared/office/services";

import groups from "./operations";
import styles from "./index.module.css";

const operations = groups.flatMap(group => {
  return [
    ...group.actions
  ];
});

const modes = operations.map(operation => {
  return operation.id;
});

/**
 * 在共享的 PDF 队列上切换转换和页面处理操作，后台面板保留编辑状态并暂停预览。
 * @param props 工具页状态。
 * @param props.active PDF 工具是否位于前台。
 * @returns 二级导航和所选操作的工作区。
 */
export default function Pdf({
  active
}: { active: boolean }): React.JSX.Element {
  const [
    mode,
    setMode
  ] = useDocumentMode("pdf", modes);

  const documents = useOfficeJob("PDF", imageOutput);

  return (
    <div className={styles.workspace}>
      <nav
        className={styles.menu}
        aria-label={t("tools:pdf")}>
        <h2>
          {t("tools:pdf")}
        </h2>

        {groups.map(group => {
          return (
            <div
              key={group.label}
              role="group"
              aria-label={t(group.label)}>
              <h3>
                {t(group.label)}
              </h3>

              {group.actions.map(action => {
                const {
                  id, icon: Icon, label
                } = action;

                return (
                  <button
                    key={id}
                    type="button"
                    aria-current={mode === id ? "page" : undefined}
                    disabled={documents.busy}
                    onClick={() => {
                      if (mode === id) {
                        return;
                      }

                      documents.reset();
                      setMode(id);
                    }}>
                    <Icon
                      size={17}
                      aria-hidden />

                    {t(label)}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {operations.map(operation => {
        const {
          id, page: Page
        } = operation;

        return (
          <Activity
            key={id}
            mode={mode === id ? "visible" : "hidden"}>
            <div className={styles.panel}>
              <Page
                active={active && mode === id}
                documents={documents} />
            </div>
          </Activity>
        );
      })}
    </div>
  );
}
