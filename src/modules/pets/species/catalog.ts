/** 按存档顺序汇总物种静态定义，主进程和离线制图无需加载动画。 */
import cat from "../model/cat/definition";
import dog from "../model/dog/definition";
import rabbit from "../model/rabbit/definition";
import hamster from "../model/hamster/definition";
import guineaPig from "../model/guinea-pig/definition";
import chinchilla from "../model/chinchilla/definition";
import parrot from "../model/parrot/definition";
import turtle from "../model/turtle/definition";
import hedgehog from "../model/hedgehog/definition";
import ferret from "../model/ferret/definition";
import squirrel from "../model/squirrel/definition";
import sugarGlider from "../model/sugar-glider/definition";
import duck from "../model/duck/definition";
import chick from "../model/chick/definition";
import fox from "../model/fox/definition";
import redPanda from "../model/red-panda/definition";
import capybara from "../model/capybara/definition";
import penguin from "../model/penguin/definition";
import snake from "../model/snake/definition";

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
