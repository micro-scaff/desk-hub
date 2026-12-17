import {
  useEffect,
  useState
} from "react";

import {
  describeError
} from "@/shared/utils/image";

import type {
  IRenameRule,
  IRenameRow,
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

type TAction = "apply" | "undo" | "pick";

interface IRename {
  batch?: IRenameBatch;
  rows?: IRenameRow[];
  busy: boolean;
  error: string;
  message: string;
  rule: IRenameRule;
  update: (next: IRenameRule) => void;
  reset?: () => void;
  run: (action: TAction) => Promise<void>;
}

interface IPreview {
  rule: IRenameRule;
  batch: IRenameBatch;
  rows: IRenameRow[];
}

/** 输入时延迟预览，文件列表或规则变化后立即禁用旧结果。 */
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
  ] = useState<IPreview>();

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

  useEffect(() => {
    if (!batch || busy || !active) {
      return;
    }

    let ignore = false;

    const timer = setTimeout(() => {
      window.deskHub.rename.preview(batch.id, rule).then(rows => {
        if (!ignore) {
          setPreview({
            batch,
            rule,
            rows
          });
        }
      }).catch(error => {
        if (!ignore) {
          setProblem(describeError(error));
        }
      });
    }, 180);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [
    batch,
    rule,
    active,
    busy
  ]);

  function update(next: IRenameRule): void {
    setRule({
      ...next
    });
    setProblem("");
    setMessage("");
  }

  async function run(action: TAction): Promise<void> {
    if (!active || busy || (!batch && action !== "pick")) {
      return;
    }

    setBusy(true);
    setMessage("");
    setProblem("");
    setPreview(undefined);

    try {
      const api = window.deskHub.rename;

      const next = !batch || action === "pick"
        ? await api.pick()
        : (action === "undo" ? await api.undo(batch.id) : await api.apply(batch.id, rule));

      if (next) {
        setBatch(next);

        if (action !== "pick") {
          setRule(initial);
          setMessage(action === "undo" ? "已恢复原文件名" : "重命名完成，可撤销本次操作");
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
    rows: preview && preview.batch === batch && preview.rule === rule ? preview.rows : undefined,
    busy,
    error: problem,
    message,
    update,
    reset: changed ? () => {
      update(initial);
    } : undefined,
    run
  };
}
