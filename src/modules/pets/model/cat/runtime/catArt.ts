/** 按成长阶段收纳奶糖的透明原画，供庭院选图和桌面试放共用。 */
import kitten from "../assets/kitten/original/art.webp";
import junior from "../assets/junior/original/art.webp";
import adult from "../assets/adult/original/art.webp";

/** 三个独立阶段的原画与名称，顺序与养成规则一致。 */
const catArt = [
  {
    src: kitten,
    portrait: {
      x: 164,
      y: 130,
      width: 156
    },
    label: "pets:youngStage"
  },
  {
    src: junior,
    portrait: {
      x: 175,
      y: 91,
      width: 137
    },
    label: "pets:growingStage"
  },
  {
    src: adult,
    portrait: {
      x: 171,
      y: 80,
      width: 142
    },
    label: "pets:adultStage"
  }
] as const;

export default catArt;
