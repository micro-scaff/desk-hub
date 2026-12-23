import {
  useState,
  useEffect,
  useMemo
} from "react";

import t from "@/i18";

import type {
  TPetKind
} from "../../types";
import type IAvatarSelection from "../../avatars/contracts/IAvatarSelection";
import type IAvatarModule from "../../avatars/contracts/IAvatarModule";
import useModule from "../../avatars/integration/useModule";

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
export default function useDraft(kind:TPetKind, initial:IAvatarSelection | undefined, close:()=>void):ISession {
  const [
    stored,
    setStored
  ] = useState<IAvatarSelection>(initial?.configs ? initial : {
    active: "procedural2d",
    configs: {}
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

  const draft = useMemo(() => {
    if (!api || Object.hasOwn(configs, active)) {
      return stored;
    }

    return {
      ...stored,
      configs: {
        ...configs,
        [active]: {
          version: 1,
          parameters: api.defaults(kind)
        }
      }
    };
  }, [
    api,
    active,
    configs,
    stored,
    kind
  ]);

  const config = draft.configs[active];

  const valid = api && config?.version === 1 && api.valid(config.parameters);

  const change = (parameters: unknown): void => {
    setError("");
    setStored({
      active,
      configs: {
        ...configs,
        [active]: {
          version: 1,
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
    valid: Boolean(valid),
    busy,
    error,
    ready,
    change,
    save,
    setReady,
    choose: id => {
      if (id === active) {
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
