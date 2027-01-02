/** 注册独立模型，让图集装配和动画时钟按同一份静态定义分发。 */
import type IAvatarProps from "../types/avatar/IAvatarProps";
import * as cat from "./cat";
import type IModel from "./rig/types/IModel";
import type TSkeleton from "./TSkeleton";
import {
  model as dog
} from "./dog";
import {
  model as rabbit
} from "./rabbit";
import {
  model as hamster
} from "./hamster";
import {
  model as guineaPig
} from "./guinea-pig";
import {
  model as chinchilla
} from "./chinchilla";
import {
  model as parrot
} from "./parrot";
import {
  model as turtle
} from "./turtle";
import {
  model as hedgehog
} from "./hedgehog";
import {
  model as ferret
} from "./ferret";
import {
  model as squirrel
} from "./squirrel";
import {
  model as sugarGlider
} from "./sugar-glider";
import {
  model as duck
} from "./duck";
import {
  model as chick
} from "./chick";
import {
  model as fox
} from "./fox";
import {
  model as redPanda
} from "./red-panda";
import {
  model as capybara
} from "./capybara";
import {
  model as penguin
} from "./penguin";
import {
  model as snake
} from "./snake";

const models: Record<TSkeleton, IModel> = {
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
};

/**
 * 获取该物种的独立模型，类型检查保证每个图鉴条目均已登记。
 * @param kind 持久化的宠物标识。
 * @returns 对应物种的时钟、关节和外观投影。
 */
export default function registry(kind: IAvatarProps["kind"]): IModel {
  return models[kind];
}
