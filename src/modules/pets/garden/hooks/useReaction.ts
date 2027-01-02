/** 订阅照顾行为并生成庭院中的短时反馈。 */
import {
  useEffect,
  useState
} from "react";

import t from "../../i18";
import type {
  IPetReaction,
  TPetKind
} from "../../types";
import watchReaction from "../../services/watchReaction";

/**
 * 显示当前角色的照顾动作与奖励，包括从桌面气泡发起的互动。
 * @param kind 当前选中的宠物。
 * @param label 当前成长阶段的名称。
 * @returns 未结束的照顾动作和本地化文案。
 */
export default function useReaction(kind: TPetKind, label: string): {
  pose: IPetReaction["pose"];
  message: string;
} | undefined {
  const [
    reaction,
    setReaction
  ] = useState<IPetReaction>();

  useEffect(() => {
    let timer: number | undefined;

    const off = watchReaction(kind, (next, remaining) => {
      window.clearTimeout(timer);
      setReaction(next);
      timer = window.setTimeout(() => {
        setReaction(undefined);
      }, remaining);
    });

    return () => {
      off();
      window.clearTimeout(timer);
    };
  }, [
    kind
  ]);

  if (reaction?.kind !== kind) {
    return;
  }

  const {
    pose, gain, advanced
  } = reaction;

  const reward = gain ? ` ${t("pets:gain", {
    gain
  })}` : "";

  return {
    pose,
    message: advanced ? t("pets:grownUpReached", {
      value1: label
    }) : t(`pets:${pose}Response`) + reward
  };
}
