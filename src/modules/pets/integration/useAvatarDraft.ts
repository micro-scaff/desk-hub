import {
  useState,
  useEffect,
  useMemo
} from "react";

import t from "@/i18";

import type {
  TPetKind
} from "../types";
import type IAvatarSelection from "../contracts/IAvatarSelection";
import type IAvatarModule from "../contracts/IAvatarModule";
import registry from "./registry";
import resolveConfig from "./resolveConfig";
import useModule from "./useModule";

interface ISession {
  active: IAvatarSelection["active"];
  draft: IAvatarSelection;
  api?: IAvatarModule | null;
  config?: IAvatarSelection["configs"][IAvatarSelection["active"]];
  valid: boolean;
  busy: boolean;
  error: string;
  ready?: IAvatarSelection;
  change: (parameters:unknown)=>void;
  reset: () => void;
  save: ()=>Promise<void>;
  setReady: (current?:IAvatarSelection)=>void;
  choose: (id:IAvatarSelection["active"])=>void;
}

/**
 * 让外观草稿独立于养成档案和桌面渲染。
 * @param kind 宠物身份。
 * @param initial 已保存外观。
 * @param close 成功退出编辑。
 * @returns 本次编辑会话。
 */
export default function useAvatarDraft(kind:TPetKind, initial:IAvatarSelection | undefined, close:()=>void):ISession {
  const [
    stored,
    setStored
  ] = useState<IAvatarSelection>(() => {
    return {
      active: registry.visibleId(initial?.active),
      configs: initial?.configs ?? {}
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

  const {
    active, configs
  } = stored;

  const api = useModule(active);

  const schema = registry.has(active) ? registry.configs[active] : undefined;

  const draft = useMemo(() => {
    if (!schema) {
      return stored;
    }

    const saved = configs[active];

    const resolved = saved === undefined ? {
      version: schema.version,
      parameters: schema.defaults(kind)
    } : resolveConfig(schema, saved);

    if (!resolved || resolved === saved) {
      return stored;
    }

    return {
      active,
      configs: {
        ...configs,
        [active]: resolved
      }
    };
  }, [
    schema,
    active,
    configs,
    stored,
    kind
  ]);

  const config = draft.configs[active];

  const valid = Boolean(api && schema && resolveConfig(schema, config));

  const change = (parameters: unknown): void => {
    if (!schema) {
      return;
    }

    setError("");
    setStored({
      active,
      configs: {
        ...configs,
        [active]: {
          version: schema.version,
          parameters
        }
      }
    });
  };

  useEffect(() => {
    return () => {
      void window.deskHub.pets.avatars.discard();
    };
  }, []);

  const save = async (): Promise<void> => {
    if (!valid || ready !== draft || busy) {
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
    active,
    draft,
    api,
    config,
    valid,
    busy,
    error,
    ready,
    reset: () => {
      change(schema?.defaults(kind));
    },
    change,
    save,
    setReady,
    choose: id => {
      if (id === active || !registry.visibleIds.includes(id)) {
        return;
      }

      setStored({
        ...draft,
        active: id
      });
      setError("");
    }
  };
}
