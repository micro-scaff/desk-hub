import type {
  IOfficeJob
} from "@/shared/office/types";

/**
 * 共享源文件和任务状态，各个操作独立维护自己的选项。
 */
interface IPdfPage {
  active: boolean;
  documents: IOfficeJob;
}

export type { IPdfPage as default };
