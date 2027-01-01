/**
 * 由应用层按页面提供文字处理线程，独立使用工作区时仍调用原来的同步规则。
 */
import {
  createContext
} from "react";

import type {
  TToolId
} from "@/shared/contracts/tools";

interface ITextWorker {
  id: TToolId;
  createWorker: () => Worker;
}

/**
 * 文字工具的页面标识及按需创建的本地工作线程。
 */
const TextWorkerContext = createContext<ITextWorker | undefined>(undefined);

export default TextWorkerContext;
