import type ISetup from "../ISetup";

/**
 * 各录制设置分组共用的参数与布尔开关渲染方法。
 */
interface IControls extends ISetup {
  check: (name: keyof ISetup["value"]) => React.JSX.Element;
}

export default IControls;
