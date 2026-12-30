import {
  useEffect,
  useState
} from "react";

import t from "@/i18";

type TEngine = Awaited<ReturnType<typeof window.deskHub.office.status>>;

/**
 * 每次打开转换页时检查内置排版引擎，保留已排版文档的预览。
 * @param active 转换页是否处于前台。
 * @returns 最近一次检查的可用状态与说明，首次检查结束前为未定义。
 */
export default function useOfficeEngine(active: boolean): TEngine | undefined {
  const [
    status,
    setStatus
  ] = useState<TEngine>();

  useEffect(() => {
    if (!active) {
      return;
    }

    let current = true;

    void window.deskHub.office.status().then(next => {
      if (current) {
        setStatus(next);
      }
    }).catch(() => {
      if (current) {
        setStatus({
          ready: false,
          detail: t("common:missingLibreOffice")
        });
      }
    });

    return () => {
      current = false;
    };
  }, [
    active
  ]);

  return status;
}
