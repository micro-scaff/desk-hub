import toolGroups from "./toolGroups";
import toolNames from "./toolNames";
import type TToolId from "./TToolId";

function normalize(value: string): string {
  return value.replaceAll(/\s/g, "").toLowerCase();
}

/** 搜索与设置保持分类顺序一致，侧栏只返回已启用的工具。 */
export default function filterTools(query: string, visible?: TToolId[]): typeof toolGroups {
  const filter = normalize(query).replace("代办", "待办").replace("pdf文档", "文档处理").replace("powerpoint", "ppt");

  return toolGroups.map(({
    label, ids
  }) => {
    return {
      label,
      ids: ids.filter(id => {
        return (!visible || visible.includes(id)) && (normalize(label + toolNames[id]).includes(filter) || id.includes(filter));
      })
    };
  }).filter(group => {
    return group.ids.length > 0;
  });
}
