import {
  TextWorkspace
} from "@/shared/components";
import {
  toolNames
} from "@/shared/contracts/tools";

import options from "./constants/options";
import checkIds from "./services/checkIds";

export default function IdCheck(): React.JSX.Element {
  return (
    <TextWorkspace
      title={toolNames["id-check"]}
      {...options}
      processText={checkIds} />
  );
}
