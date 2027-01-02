/** 从蜜袋鼯独立的透明分层原稿生成三个年龄的正式图集和静态原画。 */
import "../../../../../../tests/register.mjs";

const {
  default: paint
} = await import("../../../../../../scripts/pets/art/paint.mjs");

const {
  default: render
} = await import("../../../../../../scripts/pets/art/render.ts");

const {
  default: stages
} = await import("../stages");

const {
  default: model
} = await import("../model");

await render("sugar-glider", import.meta.dirname, stages, model, paint);
