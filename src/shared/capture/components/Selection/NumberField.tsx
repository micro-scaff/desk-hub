interface IProps {
  label: string;
  value: string;
  dip?: boolean;
  field: "w" | "h" | "a" | "b";
  set: (change: Partial<Record<IProps["field"], string>>) => void;
}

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
