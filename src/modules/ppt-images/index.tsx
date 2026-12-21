import {
  toolNames
} from "@/shared/contracts/tools";
import {
  OfficeWorkspace
} from "@/shared/office/components";
import {
  imageOutput
} from "@/shared/office/services";

export default function PptImages({
  active
}: { active: boolean }): React.JSX.Element {
  return (
    <OfficeWorkspace
      active={active}
      title={toolNames["ppt-images"]}
      source="PPT"
      output={imageOutput}
      hint="按原比例导出静态幻灯片，不包含动画和音视频。" />
  );
}
