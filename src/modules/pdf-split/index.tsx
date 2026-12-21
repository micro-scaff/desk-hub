import {
  useState
} from "react";

import {
  Segments
} from "@/shared/components";
import {
  toolNames
} from "@/shared/contracts/tools";
import {
  PdfWorkspace
} from "@/shared/pdf/components";
import {
  usePdfJob
} from "@/shared/pdf/hooks";

import splitFile from "./services/splitFile";

const saveModes = [
  {
    value: "zip",
    label: "逐页打包 ZIP"
  },
  {
    value: "pdf",
    label: "合并为 PDF"
  }
];

export default function PdfSplit({
  active
}: { active: boolean }): React.JSX.Element {
  const job = usePdfJob();

  const [
    individual,
    setIndividual
  ] = useState(true);

  return (
    <PdfWorkspace
      active={active}
      job={job}
      title={toolNames["pdf-split"]}
      hint="可逐页打包，也可以按指定顺序抽取页面，合成一份新 PDF。"
      action="拆分并保存"
      convert={task => {
        return splitFile(job.items[0], job.options.range, individual, task);
      }}>
      <Segments
        label="保存方式"
        disabled={job.busy}
        value={individual ? "zip" : "pdf"}
        options={saveModes}
        onChange={value => {
          setIndividual(value === "zip");
          job.reset();
        }} />
    </PdfWorkspace>
  );
}
