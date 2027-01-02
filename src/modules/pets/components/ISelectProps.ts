/** 定义庭院和设置面板可选参数的显示与提交格式。 */
interface IOption {
  value: string | number;
  label: string;
}

/**
 * 宠物下拉选择器仅在用户确认选项后提交字符串值。
 */
interface ISelectProps {
  label: string;
  value: string | number;
  options: readonly IOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

export type { ISelectProps as default };
