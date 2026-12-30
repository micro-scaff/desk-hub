import {
  useLayoutEffect,
  useState
} from "react";

import {
  describeError
} from "@/shared/utils/image";

import type {
  IRenameRule,
  IRenamePreview,
  IRenameBatch
} from "../types";

const initial: IRenameRule = {
  base: "",
  prefix: "",
  suffix: "",
  find: "",
  replacement: "",
  numbered: false,
  start: "1",
  digits: "3"
};

type TReview = "apply" | "undo";

interface IRename {
  batch?: IRenameBatch;
  preview?: IRenamePreview;
  reviewing?: TReview;
  busy: boolean;
  error: string;
  message: string;
  rule: IRenameRule;
  update: (next: IRenameRule) => void;
  reset?: () => void;
  review: (action?: TReview) => void;
  run: (action: "pick" | "commit") => Promise<void>;
}

/**
 * 管理文件选择和命名规则，编辑时延迟预览，进入确认阶段时立即重新核对。
 * @param active 重命名页面是否在前台，切换离开时使当前核对失效。
 * @returns 文件批次、规则、核对状态和提交或撤销方法。
 */
export default function useRename(active: boolean): IRename {
  const [
    batch,
    setBatch
  ] = useState<IRenameBatch>();

  const [
    rule,
    setRule
  ] = useState(initial);

  const [
    preview,
    setPreview
  ] = useState<IRenamePreview>();

  const [
    reviewing,
    setReviewing
  ] = useState<TReview>();

  const [
    busy,
    setBusy
  ] = useState(false);

  const [
    problem,
    setProblem
  ] = useState("");

  const [
    message,
    setMessage
  ] = useState("");

  if (!active && (reviewing || preview)) {
    setReviewing(undefined);
    setPreview(undefined);
  }

  useLayoutEffect(() => {
    if (!batch || busy || !active) {
      return;
    }

    const api = window.deskHub.rename;

    let ignore = false;

    const timer = setTimeout(() => {
      api.preview(batch.id, reviewing === "undo" ? "undo" : rule, Boolean(reviewing)).then(result => {
        if (!ignore) {
          setPreview(result);
        }
      }).catch(error => {
        if (!ignore) {
          setProblem(describeError(error));
        }
      });
    }, reviewing ? 0 : 180);

    return () => {
      ignore = true;
      clearTimeout(timer);

      if (reviewing) {
        api.discard(batch.id);
      }
    };
  }, [
    batch,
    rule,
    reviewing,
    active,
    busy
  ]);

  function review(action?: TReview): void {
    setReviewing(action);
    setPreview(undefined);
    setProblem("");
    setMessage("");
  }

  function update(next: IRenameRule): void {
    review();
    setRule({
      ...next
    });
  }

  async function run(action: "pick" | "commit"): Promise<void> {
    if (!active || busy) {
      return;
    }

    const api = window.deskHub.rename;

    try {
      const request = action === "pick"
        ? api.pick()
        : (batch && reviewing && preview?.ticket ? api.commit(batch.id, preview.ticket) : undefined);

      if (!request) {
        return;
      }

      setBusy(true);
      review();

      const next = await request;

      if (next) {
        setBatch(next);

        if (action === "commit") {
          setRule(initial);
          setMessage(reviewing === "undo" ? "已恢复原文件名" : "重命名完成，可撤销本次操作");
        }
      }
    } catch (error) {
      setProblem(describeError(error));
    } finally {
      setBusy(false);
    }
  }

  const changed = (Object.keys(initial) as (keyof IRenameRule)[]).some(key => {
    return rule[key] !== initial[key];
  });

  return {
    batch,
    rule,
    preview,
    reviewing,
    busy,
    error: problem,
    message,
    update,
    reset: changed ? () => {
      update(initial);
    } : undefined,
    review,
    run
  };
}
