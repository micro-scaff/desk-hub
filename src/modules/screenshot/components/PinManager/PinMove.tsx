import type {
  JSX
} from "react";

import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown
} from "lucide-react";

import type TPinManage from "../../types/TPinManage";

interface IProps {
  group?: string;
  manage: (action: TPinManage) => void;
}

const steps = [
  {
    label: "左移",
    x: -24,
    y: 0,
    icon: ChevronLeft
  },
  {
    label: "上移",
    x: 0,
    y: -24,
    icon: ChevronUp
  },
  {
    label: "下移",
    x: 0,
    y: 24,
    icon: ChevronDown
  },
  {
    label: "右移",
    x: 24,
    y: 0,
    icon: ChevronRight
  }
];

export default function PinMove({
  group, manage
}: IProps): JSX.Element {
  return (
    <div
      role="group"
      aria-label="移动贴图">
      {steps.map(step => {
        const Icon = step.icon;

        return (
          <button
            key={step.label}
            title={step.label + (group === undefined ? "选中贴图" : "整组贴图")}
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
