import {
  careLimits,
  settlePet
} from "../../domain";
import type {
  TCareAction,
  TPetKind
} from "../../types";
import type ICard from "../domain/ICard";
import policy from "../domain/policy";
import careStatus from "./careStatus";

const needs = [
  [
    "fullness",
    "feed"
  ],
  [
    "energy",
    "rest"
  ],
  [
    "mood",
    "play"
  ]
] as const;

interface IChoice {
  kind: TPetKind;
  care: TCareAction;
  name: string;
  value: number;
}

function delay(range: number[]): number {
  return range[0] + Math.random() * (range[1] - range[0]);
}

/**
 * 只在到达随机时间时挑选需要照顾的宠物。同等紧急的需求随机选一项。
 */
export default class CarePrompts {
  private next?: number;

  /**
   * 隐藏、锁屏或其他提醒优先时，恢复后重新等待，保留已有的较长间隔。
   * @returns {void} 无返回值。
   */
  pause(): void {
    if (this.next !== undefined && this.next <= performance.now() + policy.careFirstSeconds[1] * 1000) {
      this.next = undefined;
    }
  }

  /**
   * 以最新档案检查当前气泡是否有效，没有气泡时按随机间隔挑选一项。
   * @param current 正在展示的提醒。
   * @param token 新提示的令牌。
   * @returns 供当前桌面展示的一条照顾提示。
   */
  poll(current: ICard | undefined, token: number): ICard | undefined {
    const {
      home
    } = careStatus;

    if (!home) {
      return;
    }

    if (current?.mode === "care") {
      const pet = settlePet(home[current.kind], Date.now());

      if (pet.roaming && !careStatus.current(current.kind) && pet.name === current.name
        && (!current.care || !careLimits(pet, current.care))) {
        return current;
      }

      return;
    }

    const now = performance.now();

    this.next ??= now + delay(policy.careFirstSeconds) * 1000;

    if (now < this.next) {
      return;
    }

    const choices: IChoice[] = [];

    for (const kind of [
      "cat",
      "dog"
    ] as const) {
      if (!home[kind].roaming || careStatus.current(kind)) {
        continue;
      }

      const pet = settlePet(home[kind], Date.now());

      for (const [
        field,
        care
      ] of needs) {
        const value = pet[field];

        if (value <= policy.careThreshold && !careLimits(pet, care)) {
          choices.push({
            kind,
            care,
            name: pet.name,
            value
          });
        }
      }
    }

    if (choices.length === 0) {
      this.next = undefined;

      return;
    }

    const lowest = Math.min(...choices.map(item => {
      return item.value;
    }));

    const urgent = choices.filter(item => {
      return item.value === lowest;
    });

    const {
      kind, name, care
    } = urgent[Math.floor(Math.random() * urgent.length)];

    this.next = now + delay(policy.careIntervalMinutes) * 60_000;

    return {
      mode: "care",
      token,
      kind,
      name,
      care,
      later: false,
      items: []
    };
  }
}
