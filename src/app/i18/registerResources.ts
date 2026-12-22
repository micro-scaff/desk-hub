import resources from "@/i18/resources";

import zh from "./zhResources";
import en from "./enResources";

/** 应用层统一装配公共与各工具语言资源。 */
export default function registerResources(): void {
  resources.zh = zh;
  resources.en = en;
}
