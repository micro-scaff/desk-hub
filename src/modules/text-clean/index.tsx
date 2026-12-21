import {
  TextWorkspace
} from "@/shared/components";
import {
  toolNames
} from "@/shared/contracts/tools";

import options from "./constants/options";
import cleanText from "./services/cleanText";

export default function TextClean(): React.JSX.Element {
  return (
    <TextWorkspace
      title={toolNames["text-clean"]}
      {...options}
      processText={cleanText} />
  );
}
