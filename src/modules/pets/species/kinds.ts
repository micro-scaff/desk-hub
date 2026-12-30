import catalog from "./catalog";

/**
 * 从宠物定义获取稳定的展示顺序。所有调用方共用同一份只读 ID 列表。
 */
const kinds = Object.freeze(Object.keys(catalog) as (keyof typeof catalog)[]);

export default kinds;
