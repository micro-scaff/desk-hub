/** 按存档顺序汇总物种静态定义，主进程和离线制图无需加载动画。 */
import cat from "../model/cat/definition";
import dog from "./dog";
import rabbit from "./rabbit";
import hamster from "./hamster";
import guineaPig from "./guinea-pig";
import chinchilla from "./chinchilla";
import parrot from "./parrot";
import turtle from "./turtle";
import hedgehog from "./hedgehog";
import ferret from "./ferret";
import squirrel from "./squirrel";
import sugarGlider from "./sugar-glider";
import duck from "./duck";
import chick from "./chick";
import fox from "./fox";
import redPanda from "./red-panda";
import capybara from "./capybara";
import penguin from "./penguin";
import snake from "./snake";

/**
 * 属性名是持久化的宠物 ID，声明顺序沿用存档导出、桌面分组与图鉴顺序。
 */
const catalog = {
  cat,
  dog,
  rabbit,
  hamster,
  "guinea-pig": guineaPig,
  chinchilla,
  parrot,
  turtle,
  hedgehog,
  ferret,
  squirrel,
  "sugar-glider": sugarGlider,
  duck,
  chick,
  fox,
  "red-panda": redPanda,
  capybara,
  penguin,
  snake
} as const;

export default catalog;
