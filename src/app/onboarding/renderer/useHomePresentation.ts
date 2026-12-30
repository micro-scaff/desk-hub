import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";

import type {
  IHomePresentation,
  THomeContext
} from "../contracts";

interface ISession {
  content?: IHomePresentation;
  failed?: THomeContext;
  request: (context: THomeContext) => void;
  dismiss: () => void;
}

/**
 * 连接主窗口生命周期和首页导航。正在阅读或保存时不替换当前内容。
 * @param home 当前是否为首个启用的工具页。
 * @returns 展示内容、查询失败的场景和手动触发接口。
 */
export default function useHomePresentation(home: boolean): ISession {
  const [
    content,
    setContent
  ] = useState<IHomePresentation>();

  const [
    failed,
    setFailed
  ] = useState<THomeContext>();

  const previousRef = useRef(home);

  const activeRef = useRef(false);

  const ticketRef = useRef<symbol>(undefined);

  const request = useCallback((context: THomeContext) => {
    if (activeRef.current) {
      return;
    }

    // 启动查询可能早于窗口首次显示，较晚发出的重显查询优先。
    const ticket = Symbol(context);

    ticketRef.current = ticket;

    void window.deskHub.homePresentation.get(context).then(result => {
      if (ticket !== ticketRef.current) {
        return;
      }

      setFailed(undefined);

      if (result) {
        activeRef.current = true;
        setContent(result);
      }
    }).catch(() => {
      if (ticket === ticketRef.current) {
        setFailed(context);
      }
    });
  }, []);

  useEffect(() => {
    const unsubscribe = window.deskHub.homePresentation.onShow(() => {
      request("reopen");
    });

    request("startup");

    return () => {
      ticketRef.current = undefined;
      unsubscribe();
    };
  }, [
    request
  ]);

  useEffect(() => {
    if (home && !previousRef.current) {
      request("home");
    }

    previousRef.current = home;
  }, [
    home,
    request
  ]);

  return {
    content,
    failed,
    request,
    dismiss: () => {
      activeRef.current = false;
      setContent(undefined);
      setFailed(undefined);
    }
  };
}
