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
    label: t("screenshot:moveLeft"),
    x: -24,
    y: 0,
    icon: ChevronLeft
  },
  {
    label: t("screenshot:moveUp"),
    x: 0,
    y: -24,
    icon: ChevronUp
  },
  {
    label: t("screenshot:moveDown"),
    x: 0,
    y: 24,
    icon: ChevronDown
  },
  {
    label: t("screenshot:moveRight"),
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
      aria-label={t("screenshot:movePin")}>
      {steps.map(step => {
        const Icon = step.icon;

        return (
          <button
            key={step.label}
            title={step.label + (t((group === undefined) ? "screenshot:selectedPins" : "screenshot:entireGroup"))}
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
