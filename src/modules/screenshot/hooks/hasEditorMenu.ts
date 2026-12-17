/** 切换页面时保留旧画布，只有当前编辑器内展开的菜单才接管快捷键。 */
export default function hasEditorMenu(canvas: HTMLCanvasElement): boolean {
  return Boolean(canvas.closest("[data-editor]")?.querySelector("[data-editor-menu=true]"));
}
