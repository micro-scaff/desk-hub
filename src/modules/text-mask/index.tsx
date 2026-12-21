import {
  TextWorkspace
} from "@/shared/components";
import {
  toolNames
} from "@/shared/contracts/tools";

import options from "./constants/options";
import maskFields from "./services/maskFields";

export default function TextMask(): React.JSX.Element {
  return (
    <TextWorkspace
      title={toolNames["text-mask"]}
      {...options}
      processText={maskFields} />
  );
}
