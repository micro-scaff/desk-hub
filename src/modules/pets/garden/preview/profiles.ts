/** 登记各物种的试播配置，控制面板不导入物种的运动实现。 */
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import type TModelAction from "../../types/action/TModelAction";
import dog from "../../model/dog/preview";
import rabbit from "../../model/rabbit/preview";
import hamster from "../../model/hamster/preview";
import guineaPig from "../../model/guinea-pig/preview";
import chinchilla from "../../model/chinchilla/preview";
import parrot from "../../model/parrot/preview";
import turtle from "../../model/turtle/preview";
import hedgehog from "../../model/hedgehog/preview";
import ferret from "../../model/ferret/preview";
import squirrel from "../../model/squirrel/preview";
import sugarGlider from "../../model/sugar-glider/preview";
import duck from "../../model/duck/preview";
import chick from "../../model/chick/preview";
import fox from "../../model/fox/preview";
import redPanda from "../../model/red-panda/preview";
import capybara from "../../model/capybara/preview";
import penguin from "../../model/penguin/preview";
import snake from "../../model/snake/preview";

interface IProfile {
  rates: readonly [number, number, number];
  playSeconds: number;
  labels: Partial<Record<TModelAction, string>>;
}

const profiles: Record<Exclude<IAvatarProps["kind"], "cat">, IProfile> = {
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
};

export default profiles;
