import message from "../utils/message";

/**
 * 限制磁盘空间查询频率，低空间时先收尾，避免旧会话的查询影响新任务。
 * @param warn 显示磁盘错误。
 * @param end 停止本次录制。
 * @returns 开始检查、定期更新和读取可用字节数的方法。
 */
export default function spaceMonitor(warn:(error:unknown)=>void, end:()=>void):{
 read: ()=>number;
 check: ()=>Promise<void>;
 refresh: ()=>void;
 stop: ()=>void;
} {
  const api = window.deskHub.recorder;

  let free = 0;

  let busy = false;

  let stopped = false;

  let next = 0;

  return {
    read: () => {
      return free;
    },
    stop() {
      stopped = true;
    },
    async check() {
      free = await api.space();

      if(free >= 0 && free < 134_217_728) {
        throw new Error(message("lowSpace"));
      }
    },
    refresh() {
      if(stopped || busy || Date.now() < next) {
        return;
      }

      next = Date.now() + 5000;
      busy = true;
      void api.space().then(value => {
        free = value;

        if(!stopped && value >= 0 && value < 67_108_864) {
          warn(message("lowSpace"));end();
        }
      }).catch(warn).finally(() => {
        busy = false;
      });
    }
  };
}
