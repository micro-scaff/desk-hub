interface IProps {
  label: string;
  value: string;
  dip?: boolean;
  field: "w" | "h" | "a" | "b";
  set: (change: Partial<Record<IProps["field"], string>>) => void;
}

/**
 * 根据像素单位设置选区宽高输入的精度和步长。
 * @param props 选区尺寸输入配置。
 * @param props.label 输入框的无障碍名称。
 * @param props.value 当前尺寸草稿。
 * @param props.dip 是否使用逻辑像素。
 * @param props.field 对应的宽度或高度字段。
 * @param props.set 更新尺寸草稿的回调。
 * @returns 可按步长调整的尺寸输入框。
 */
export default function NumberField({
  label, value, dip, field, set
}: IProps): React.JSX.Element {
  const step = dip ? 0.01 : 1;

  return (
    <input
      aria-label={label}
      type="number"
      min={step}
      step={step}
      required
      value={value}
      onChange={event => {
        return set({
          [field]: event.target.value
        });
      }} />
  );
}
