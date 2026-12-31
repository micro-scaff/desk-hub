import type config from "./config";

/**
 * 录制设置面板共享的预设与局部更新接口。
 */
interface ISetup {
 onSettings: () => void;
 value: ReturnType<typeof config>;
 change: (partial:Partial<ReturnType<typeof config>>)=>void;
 warn: (error:unknown)=>void;
}

export default ISetup;
