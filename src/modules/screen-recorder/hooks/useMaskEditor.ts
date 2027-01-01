/**
 * 管理隐私遮挡的选中区域、预览尺寸和侧栏编辑操作。
 */
import {
  useRef,
  useState
} from "react";

import type {
  IMask,
  IMaskEditor,
  IOptions,
  ISetup,
  ISource
} from "../types";
import message from "../utils/message";
import maskIssue from "../utils/setup/maskIssue";
import useSourceSize from "./useSourceSize";

type TStyle = Pick<IMask, "effect" | "color" | "strength">;

/**
 * 在预览和设置侧栏共享当前遮挡，按来源和选区隔离编辑状态。
 * @param setup 录制配置与更新、错误回调。
 * @param source 当前预览来源。
 * @param enabled 当前是否允许编辑录制参数。
 * @returns 画面信息、编辑状态和遮挡操作。
 */
export default function useMaskEditor(setup: ISetup, source: ISource | undefined, enabled: boolean): IMaskEditor {
  const {
    value, change, warn
  } = setup;

  const {
    masks, mode, region
  } = value;

  const triggerRef = useRef<HTMLButtonElement>(null);

  const {
    size, load
  } = useSourceSize(setup, source);

  const [
    editing,
    setEditing
  ] = useState<{
    id: string;
    mode: IOptions["mode"];
    region: IOptions["region"];
  }>();

  const [
    index,
    setIndex
  ] = useState(0);

  const [
    initial,
    setInitial
  ] = useState<TStyle>({});

  const active = Boolean(editing && enabled && editing.id === source?.id && editing.mode === mode && editing.region === region);

  if (editing && !active) {
    setEditing(undefined);
  }

  const selected = Math.min(index, masks.length - 1);

  const current = masks[selected];

  const style = current ? {} : initial;

  /**
   * 开始编辑或将焦点交还给取景器的遮挡按钮。
   * @returns {void} 无返回值。
   */
  function toggle(): void {
    if (active) {
      setEditing(undefined);
      triggerRef.current?.focus();

      return;
    }

    setInitial({});
    setIndex(Math.max(0, masks.length - 1));
    setEditing({
      id: value.sourceId,
      mode,
      region
    });
  }

  /**
   * 更新单个区域，未画首个框时仅保存首个区域的样式。
   * @param patch 要修改的坐标或样式。
   * @returns {void} 无返回值。
   */
  function update(patch: Partial<IMask>): void {
    if (selected < 0) {
      setInitial({
        ...initial,
        ...patch
      });

      return;
    }

    const next = [
      ...masks
    ];

    next[selected] = {
      ...masks[selected],
      ...patch
    };
    change({
      masks: next
    });
  }

  /**
   * 提供无需拖动的添加入口，错开放置连续添加的区域。
   * @returns {void} 无返回值。
   */
  function add(): void {
    const issue = maskIssue(value, size);

    if (issue) {
      warn(message(issue));

      return;
    }

    const offset = masks.length % 5 * 0.04;

    warn("");
    change({
      maskSource: size,
      masks: [
        ...masks,
        {
          ...style,
          x: 0.35 + offset,
          y: 0.4 + offset,
          width: 0.3,
          height: 0.2
        }
      ]
    });
    setIndex(masks.length);
  }

  /**
   * 单独移除指定区域，其余区域的样式和相对顺序保持不变。
   * @param target 需要移除的区域索引。
   * @returns {void} 无返回值。
   */
  function remove(target: number): void {
    change({
      masks: masks.filter((_item, position) => {
        return position !== target;
      })
    });
    setInitial({});
    setIndex(Math.max(0, Math.min(selected, masks.length - 2)));
  }

  return {
    active,
    triggerRef,
    size,
    load,
    toggle,
    selected,
    select: setIndex,
    current,
    style,
    update,
    add,
    remove,
    masks
  };
}
