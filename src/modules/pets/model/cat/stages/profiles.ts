/** 以档案中的成长序号选取体型、关节长度和动作参数。 */
import kitten from "./kitten";
import junior from "./junior";
import adult from "./adult";

const profiles = [
  kitten,
  junior,
  adult
] as const;

export default profiles;
