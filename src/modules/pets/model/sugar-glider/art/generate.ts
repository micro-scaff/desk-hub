/** 从蜜袋鼯独立的透明分层原稿生成三个年龄的正式图集和静态原画。 */
import render from "../../../scripts/art/render";
import model from "../model";
import stages from "../stages";

await render("sugar-glider", import.meta.dirname, stages, model);
