/** 按图鉴顺序登记各物种的透明原画和头像裁切范围。 */
import cat from "../../model/cat/runtime/catArt";
import catalog from "../../species/catalog";
import kinds from "../../species/kinds";
import type IAvatarProps from "../../types/avatar/IAvatarProps";

interface IArt {
  src: string;
  label: typeof cat[number]["label"];
  portrait: typeof catalog[IAvatarProps["kind"]]["portrait"];
}

const files = import.meta.glob<string>("../../model/*/assets/*/original/art.webp", {
  query: "?url&no-inline",
  import: "default",
  eager: true
});

const labels = [
  "pets:youngStage",
  "pets:growingStage",
  "pets:adultStage"
] as const;

/** 原画只保留资源地址，打开某一物种的庭院时才解码。 */
const modelArt = Object.fromEntries<readonly IArt[]>(kinds.map(kind => {
  const pet = catalog[kind];

  const art = kind === "cat" ? cat : pet.atlasStages.map((age, stage) => {
    return {
      src: files[`../../model/${kind}/assets/${age}/original/art.webp`],
      portrait: pet.portrait,
      label: labels[stage]
    };
  });

  return [
    kind,
    art
  ];
})) as Record<IAvatarProps["kind"], readonly IArt[]>;

export default modelArt;
