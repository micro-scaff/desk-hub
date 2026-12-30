import {
  useState
} from "react";

import t from "@/i18";
import schema from "@/modules/pets/species/config";

import type {
  TPetKind
} from "../types";
import type IAvatarSelection from "../contracts/IAvatarSelection";
import resolveConfig from "./resolveConfig";

interface ISession {
  draft: IAvatarSelection;
  config?: IAvatarSelection["configs"]["procedural2d"];
  busy: boolean;
  error: string;
  ready?: IAvatarSelection;
  change: (parameters: unknown) => void;
  reset: () => void;
  save: () => Promise<void>;
  setReady: (current?: IAvatarSelection) => void;
}

/**
 * 用当前绘制规则记录草稿参数。
 * @param parameters 卡通外观参数。
 * @returns 带版本的外观配置。
 */
function createDraft(parameters: unknown): IAvatarSelection {
  return {
    active: "procedural2d",
    configs: {
      procedural2d: {
        version: schema.version,
        parameters
      }
    }
  };
}

/**
 * 让外观草稿独立于养成档案和桌面渲染。
 * @param kind 宠物身份。
 * @param initial 已保存外观。
 * @param close 成功退出编辑。
 * @returns 本次编辑会话。
 */
export default function useAvatarDraft(kind: TPetKind, initial: IAvatarSelection | undefined, close: () => void): ISession {
  const [
    draft,
    setDraft
  ] = useState<IAvatarSelection>(() => {
    const saved = initial?.configs?.procedural2d;

    if (!saved) {
      return createDraft(schema.defaults(kind));
    }

    // 未知版本保留原值，用户仍可选择恢复默认。
    return {
      active: "procedural2d",
      configs: {
        procedural2d: resolveConfig(schema, saved) ?? saved
      }
    };
  });

  const [
    ready,
    setReady
  ] = useState<IAvatarSelection>();

  const [
    busy,
    setBusy
  ] = useState(false);

  const [
    error,
    setError
  ] = useState("");

  const config = resolveConfig(schema, draft.configs.procedural2d);

  const change = (parameters: unknown): void => {
    setError("");
    setDraft(createDraft(parameters));
  };

  const save = async (): Promise<void> => {
    if (!config || ready !== draft || busy) {
      return;
    }

    setBusy(true);

    try {
      await window.deskHub.pets.avatars.save(kind, draft);
      close();
    } catch {
      setBusy(false);
      setError(t("pets:saveFailed"));
    }
  };

  return {
    draft,
    config,
    busy,
    error,
    ready,
    reset: () => {
      change(schema.defaults(kind));
    },
    change,
    save,
    setReady
  };
}
