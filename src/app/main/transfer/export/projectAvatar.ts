import type IAvatarSelection from "@/modules/pets/contracts/IAvatarSelection";
import type IPhoto from "@/modules/pets/image/types/IPhoto";

import pickFields from "./pickFields";

/**
 * 保留已实现的三类外观配置及复现形象所需的种子和版本，排除未知缓存字段。
 * @param avatar 原有外观偏好。
 * @returns 可由现有界面配置或复现的外观参数。
 */
export default function projectAvatar(avatar: IAvatarSelection): IAvatarSelection {
  const result = pickFields(avatar, [
    "active",
    "configs"
  ]);

  result.configs = pickFields(result.configs, [
    "image",
    "procedural2d",
    "model3d"
  ]);

  for (const key of [
    "image",
    "procedural2d",
    "model3d"
  ] as const) {
    const config = result.configs?.[key];

    if (!config) {
      continue;
    }

    const next = pickFields(config, [
      "version",
      "parameters"
    ]);

    if (key === "image") {
      const photo = pickFields(next.parameters as IPhoto, [
        "preset",
        "slots"
      ]);

      if (photo?.slots && typeof photo.slots === "object") {
        const slots = pickFields(photo.slots, [
          "idle",
          "run",
          "feed",
          "play",
          "rest"
        ]);

        photo.slots = Object.fromEntries(Object.entries(slots).map(([
          name,
          value
        ]) => {
          return [
            name,
            pickFields(value, [
              "id",
              "x",
              "y",
              "circle",
              "scale"
            ])
          ];
        }));
      }

      next.parameters = photo;
    } else {
      const fields = key === "model3d"
        ? [
          "generator",
          "angle",
          "pattern",
          "fluffy",
          "eyes",
          "ink",
          "base",
          "nose",
          "chest",
          "ears",
          "paws"
        ]
        : [
          "generator",
          "seed",
          "fluffy",
          "intensity",
          "pattern",
          "base",
          "ink",
          "eyes",
          "nose",
          "chest",
          "belly",
          "paws",
          "tip"
        ];

      next.parameters = pickFields(next.parameters, fields);
    }

    result.configs[key] = next;
  }

  return result;
}
