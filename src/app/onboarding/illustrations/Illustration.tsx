import {
  CircleCheck,
  MousePointer2,
  ScanText,
  Search,
  Sparkles,
  Star
} from "lucide-react";

import t from "@/i18";
import icons from "@/app/registry/icons";
import BrandMark from "@/app/renderer/components/Brand/BrandMark";

import type {
  TGuideStep
} from "../contracts";
import CapturePreview from "./CapturePreview";
import WorkspacePreview from "./WorkspacePreview";
import styles from "./Illustration.module.css";

const samples = [
  "screenshot",
  "calendar",
  "pdf-merge",
  "notes",
  "ocr",
  "pets"
] as const;

function Toolkit(): React.JSX.Element {
  return (
    <>
      <div className={styles.orbit} />

      <div className={styles.tiles}>
        {samples.map(id => {
          const Tool = icons[id];

          return (
            <span key={id}>
              <Tool
                size={26}
                strokeWidth={1.7} />
            </span>
          );
        })}
      </div>

      <div className={styles.mark}>
        <BrandMark size={68} />
      </div>
    </>
  );
}

function SearchPreview(): React.JSX.Element {
  return (
    <div className={styles.find}>
      <div>
        <Search size={18} />
        <span>OCR</span>
      </div>

      <div>
        <ScanText size={22} />
        {t("tools:ocr")}

        <Star
          size={19}
          fill="currentColor" />
      </div>

      <MousePointer2
        size={32}
        fill="currentColor" />
    </div>
  );
}

/**
 * 用本机品牌、工具图标和庭院素材示意各个功能，示意区域不接收操作。
 * @param props 示意图配置。
 * @param props.step 当前图文步骤。
 * @returns 随主题变化的装饰性插图。
 */
export default function Illustration({
  step
}: { step: Exclude<TGuideStep, "shortcuts"> }): React.JSX.Element {
  const garden = step === "pets" || step === "companions";

  return (
    <div
      className={styles.scene}
      data-garden={garden}
      aria-hidden>
      {step === "welcome" && <Toolkit />}
      {step === "search" && <SearchPreview />}
      {step === "capture" && <CapturePreview />}
      {step === "workspace" && <WorkspacePreview />}

      {step === "update" && (
        <div className={styles.mark}>
          <CircleCheck
            size={62}
            strokeWidth={1.5} />

          <Sparkles size={26} />
        </div>
      )}
    </div>
  );
}
