import type TKind from "@/modules/pets/species/small/TKind";

import type {
  IArt
} from "../types.ts";
import body from "./body.ts";
import ears from "./ears.ts";
import face from "./face.ts";
import head from "./head.ts";
import leg from "./leg.ts";
import props from "./props.ts";
import tail from "./tail.ts";

/**
 * 按远近装配绒毛小宠的原画，食物被前掌捧住，玩具可以越过脚掌。
 * @param kind 小宠物种。
 * @param rig 原画图层收集器。
 * @returns {void} 无返回值。
 */
export default function art(kind: TKind, rig: IArt): void {
  const {
    add
  } = rig;

  add("Shadow", [
    10,
    216,
    236,
    40
  ], "<ellipse cx=\"128\" cy=\"237\" rx=\"114\" ry=\"16\" fill=\"url(#shadow)\"/>");
  tail(kind, rig);
  leg(kind, rig, "FarHR");
  leg(kind, rig, "FarFR");
  body(kind, rig);
  leg(kind, rig, "HR");
  leg(kind, rig, "HL");
  leg(kind, rig, "FR", "arm");
  leg(kind, rig, "FL", "arm");

  if (kind !== "guinea-pig") {
    ears(kind, rig);
  }

  head(kind, rig);

  if (kind === "guinea-pig") {
    ears(kind, rig);
  }

  face(kind, rig);
  props(kind, rig);
  leg(kind, rig, "FR", "paw");
  leg(kind, rig, "FL", "paw");
}
