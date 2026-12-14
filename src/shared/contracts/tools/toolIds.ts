import toolNames from "./toolNames";
import type TToolId from "./TToolId";

// 侧边栏、托盘菜单和工具开关使用同一套顺序。
const toolIds = Object.keys(toolNames) as TToolId[];

export default toolIds;
