/**
 * 下拉选项的存储值、展示名称、禁用状态和可选分组。
 */
interface ISelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
  group?: string;
}

export default ISelectOption;
