/** 为庭院、桌面和挂载到页面根部的弹层统一引入局部主题与控件样式。 */
import theme from "./theme.module.css";
import base from "./base.module.css";

/**
 * 每个独立挂载点都同时继承宠物配色与控件基础规则。
 */
const ui = {
  scope: `${theme.theme} ${base.scope}`,
  button: base.button
};

export default ui;
