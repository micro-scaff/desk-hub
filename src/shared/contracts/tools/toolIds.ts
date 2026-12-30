import toolGroups from "./toolGroups";

// 顺序也决定首次打开时显示的工具。
/**
 * 按工具分类和组内展示顺序展开的全部工具标识。
 */
const toolIds = toolGroups.flatMap(group => {
  return group.ids;
});

export default toolIds;
