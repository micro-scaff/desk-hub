import t from "@/i18";

import Select from "../Select/Select";

interface IProps {
  items: { turns?: number }[];
  disabled: boolean;
  onRotate: (step: number) => void;
}

/**
 * 批量旋转按相对方向执行，保留各张图片原有的角度差。
 * @param props 锁定状态及批量操作
 * @returns 批量操作菜单
 */
export default function RotateAll(props: IProps): React.JSX.Element | null {
  if (props.items.length < 2) {
    return props.items[0]?.turns ? (
      <button
        type="button"
        className="btn"
        disabled={props.disabled}
        onClick={() => {
          props.onRotate(0);
        }}>
        {t("common:resetOrientation")}
      </button>
    ) : null;
  }

  const label = t("common:rotateAll");

  return (
    <Select
      label={label}
      value=""
      disabled={props.disabled}
      options={[
        {
          value: "",
          label,
          disabled: true
        },
        {
          value: "-1",
          label: t("common:allLeft")
        },
        {
          value: "1",
          label: t("common:allRight")
        },
        {
          value: "0",
          label: t("common:allReset")
        }
      ]}
      onChange={value => {
        props.onRotate(Number(value));
      }} />
  );
}
