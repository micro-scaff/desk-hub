/** 按成长阶段收纳奶糖的透明原画，供庭院选图和桌面试放共用。 */
import kitten from "../assets/cat/kitten.webp";
import junior from "../assets/cat/junior.webp";
import adult from "../assets/cat/adult.webp";

/** 三个独立阶段的原画与名称，顺序与养成规则一致。 */
const catArt = [
  {
    src: kitten,
    label: "pets:youngStage"
  },
  {
    src: junior,
    label: "pets:growingStage"
  },
  {
    src: adult,
    label: "pets:adultStage"
  }
] as const;

export default catArt;
