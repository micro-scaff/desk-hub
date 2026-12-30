import type {
  JSX
} from "react";

import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown
} from "lucide-react";

import t from "@/i18";

import type TPinManage from "../../types/TPinManage";

interface IProps {
  group?: string;
  manage: (action: TPinManage) => void;
}

const steps = [
  {
    label: "screenshot:moveLeft",
    x: -24,
    y: 0,
    icon: ChevronLeft
  },
  {
    label: "screenshot:moveUp",
    x: 0,
    y: -24,
    icon: ChevronUp
  },
  {
    label: "screenshot:moveDown",
    x: 0,
    y: 24,
    icon: ChevronDown
  },
  {
    label: "screenshot:moveRight",
    x: 24,
    y: 0,
    icon: ChevronRight
  }
];

/**
 * 按方向移动贴图或分组。
 * @param props 目标分组及贴图操作。
 * @param props.group 指定移动的分组，省略时移动当前选中的贴图。
 * @param props.manage 提交所选方向对应的桌面位移。
 * @returns 位置调整按钮。
 */
export default function PinMove(props: IProps): JSX.Element {
  const {
    group, manage
  } = props;

  return (
    <div
      role="group"
      aria-label={t("screenshot:movePin")}>
      {steps.map(step => {
        const Icon = step.icon;

        return (
          <button
            key={step.label}
            title={t(step.label) + (t((group === undefined) ? "screenshot:selectedPins" : "screenshot:entireGroup"))}
            onClick={() => {
              manage({
                kind: "move",
                group,
                x: step.x,
                y: step.y
              });
            }}>
            <Icon size={15} />
          </button>
        );
      })}
    </div>
  );
}
