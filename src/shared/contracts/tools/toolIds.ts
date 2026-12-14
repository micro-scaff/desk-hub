import toolGroups from "./toolGroups";

// 顺序也决定首次打开时显示的工具。
const toolIds = toolGroups.flatMap(group => {
  return group.ids;
});

export default toolIds;
