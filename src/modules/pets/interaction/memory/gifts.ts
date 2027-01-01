/**
 * 每种宠物可带回两种礼物。桌面赠送、档案校验和收藏盒共享此清单。
 */
import type {
  TPetKind
} from "../../types";

/**
 * 礼物标识随存档保存，顺序即收藏盒中的展示顺序。
 */
const gifts = {
  cat: [
    "yarn",
    "fish"
  ],
  dog: [
    "twig",
    "slipper"
  ],
  rabbit: [
    "carrot",
    "clover"
  ],
  hamster: [
    "seed",
    "cookie"
  ],
  "guinea-pig": [
    "sprout",
    "apple"
  ],
  chinchilla: [
    "ribbon",
    "moon"
  ],
  parrot: [
    "feather",
    "bell"
  ],
  turtle: [
    "shell",
    "pearl"
  ],
  hedgehog: [
    "chestnut",
    "strawberry"
  ],
  ferret: [
    "scarf",
    "button"
  ],
  squirrel: [
    "cone",
    "acorn"
  ],
  "sugar-glider": [
    "star",
    "honey"
  ],
  duck: [
    "reed",
    "drop"
  ],
  chick: [
    "wheat",
    "daisy"
  ],
  fox: [
    "maple",
    "berry"
  ],
  "red-panda": [
    "bamboo",
    "heart"
  ],
  capybara: [
    "yuzu",
    "flower"
  ],
  penguin: [
    "snow",
    "ice"
  ],
  snake: [
    "gem",
    "pinwheel"
  ]
} as const satisfies Record<TPetKind, readonly [string, string]>;

export default gifts;
