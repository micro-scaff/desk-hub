import {
  TextWorkspace
} from "@/shared/components";
import {
  toolNames
} from "@/shared/contracts/tools";

import options from "./constants/options";
import extractFields from "./services/extractFields";

export default function TextExtract(): React.JSX.Element {
  return (
    <TextWorkspace
      title={toolNames["text-extract"]}
      {...options}
      processText={extractFields} />
  );
}
