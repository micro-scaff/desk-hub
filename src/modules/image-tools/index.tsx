import type {
  ReactElement
} from "react";

import {
  CollectionTool,
  DocumentTool,
  ScanTool
} from "./components";
import type {
  ITool
} from "./types";

/** 各工具以独立实例挂载，普通页面切换保留自己的输入和参数。 */
export default function ImageTools(props: ITool): ReactElement {
  if (props.mode === "scan") {
    return <ScanTool {...props} />;
  }

  if (props.mode === "signature") {
    return (
      <DocumentTool
        key={props.mode}
        {...props} />
    );
  }

  return (
    <CollectionTool
      key={props.mode}
      {...props} />
  );
}
