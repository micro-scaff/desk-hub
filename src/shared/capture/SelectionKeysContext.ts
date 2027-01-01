/**
 * 将当前取消和取点按键同步到截图倒计时、普通浮层与滚动截图选区。
 */
import {
  createContext
} from "react";

import selectionDefaults from "@/settings/schema/selectionDefaults";

/**
 * 各截图入口共用的实时按键映射。
 */
const SelectionKeysContext = createContext(selectionDefaults);

export default SelectionKeysContext;
