import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

interface IBrandActions {
  click: (detail: number, navigate: (target: TToolId) => void) => void;
  doubleClick: (replay: () => void) => void;
  cancel: () => void;
}

/**
 * 区分 Logo 的鼠标单击、双击与键盘激活。
 * @param home 当前首个启用的工具，全部停用时为空。
 * @param page 当前页面。
 * @param development 是否在开发环境运行。
 * @returns 处理单击、双击及取消待执行导航的方法。
 */
export default function createBrandActions(home: TToolId | undefined, page: TPage, development: boolean): IBrandActions {
  let pending: ReturnType<typeof setTimeout> | undefined;

  function cancel(): void {
    clearTimeout(pending);
    pending = undefined;
  }

  return {
    click(detail, navigate) {
      cancel();

      if (!home) {
        return;
      }

      // 键盘与辅助技术激活按钮时没有连续点击计数。
      if (detail === 0) {
        navigate(home);
      } else if (detail === 1) {
        pending = setTimeout(() => {
          pending = undefined;
          navigate(home);
        }, 500);
      }
    },
    doubleClick(replay) {
      cancel();

      if (development && home === page) {
        replay();
      }
    },
    cancel
  };
}
