/** 离线重建两个模型及其默认预览。 */
import {
  mkdirSync,
  writeFileSync
} from "node:fs";

import preset from "@/shared/avatar/config/preset";
import poses from "@/modules/pets/animation/previewPoses";
import {
  writePhysics
} from "mochi2d";

import compile from "../moc.mjs";
import atlas from "./atlas.mjs";
import forms from "./forms.mjs";
import body, {
  chest,
  torso
} from "./body.mjs";
import leg from "./legs.mjs";
import head from "./head.mjs";
import face from "./face.mjs";
import toys from "./toys.mjs";
import motions from "./motions.mjs";
import preview from "./preview.mjs";

function physics(dog) {
  const settings = [
    "ParamAngleZ",
    "ParamTail"
  ].map((source, i) => {
    return {
      id: `Pendulum${i}`,
      inputs: [
        {
          source,
          weight: 100,
          type: "Angle",
          reflect: false
        }
      ],
      outputs: [
        {
          destination: i ? "ParamTailLag" : "ParamSpring",
          vertexIndex: 1,
          scale: i ? 1.3 : 2.1,
          weight: 100,
          type: "Angle",
          reflect: false
        }
      ],
      particles: [
        {
          x: 0,
          y: 0,
          mobility: 1,
          delay: 1,
          acceleration: 1,
          radius: 0
        },
        {
          x: 0,
          y: 9,
          mobility: dog ? 0.81 : 0.73,
          delay: i ? 0.53 : 0.36,
          acceleration: 1.35,
          radius: 9
        }
      ],
      position: {
        minimum: -10,
        default: 0,
        maximum: 10
      },
      angle: {
        minimum: -32,
        default: 0,
        maximum: 32
      }
    };
  });

  return writePhysics({
    fps: 30,
    settings,
    names: []
  });
}

await Promise.all([
  "cat",
  "dog"
].map(async kind => {
  const dog = kind === "dog";

  const path = `src/modules/pets/assets/live2d/${kind}/`;

  mkdirSync(path, {
    recursive: true
  });
  const rig = forms(dog);

  body(rig);
  leg(rig, "HR");

  if (!dog) {

    // 侧身时远侧前腿应由腹部遮挡，正面拍球、伸展时仍在躯干前方。
    leg(rig, "FR", true);
  }

  torso(rig);
  leg(rig, "FR");
  leg(rig, "HL");
  leg(rig, "FL");
  chest(rig);
  head(rig);
  face(rig);
  toys(rig);
  const {
    meshes, png
  } = await atlas(rig.layers, preset(kind));

  const bytes = compile({
    ...rig,
    meshes
  });

  const write = (file, value) => {
    if (value instanceof Uint8Array) {
      writeFileSync(path + file, value);
    } else {

      // 每条曲线的关键点单独占一行，便于定位动作轨道和比较再生成结果。
      const json = typeof value === "string" ? value : JSON.stringify(value, null, 2);

      const compact = json.replaceAll(/\[[\s\d.,+-]+\]/gu, list => {
        return `[${ JSON.parse(list).join(", ") }]`;
      });

      writeFileSync(path + file, `${compact }\n`);
    }

    return file;
  };

  const Motions = Object.fromEntries(poses.map(pose => {
    return [
      pose,
      [
        {
          File: write(`${pose}.motion3.json`, motions(pose, dog))
        }
      ]
    ];
  }));

  const expression = {
    Type: "Live2D Expression",
    FadeInTime: 0.14,
    FadeOutTime: 0.25,
    Parameters: [
      {
        Id: "ParamBlush",
        Value: 1,
        Blend: "Add"
      },
      {
        Id: "ParamSmile",
        Value: 1,
        Blend: "Add"
      },
      {
        Id: "ParamEyeLOpen",
        Value: -1,
        Blend: "Add"
      },
      {
        Id: "ParamEyeROpen",
        Value: -1,
        Blend: "Add"
      }
    ]
  };

  write(`${kind}.model3.json`, {
    Version: 3,
    FileReferences: {
      Moc: write(`${kind}.moc3`, bytes),
      Textures: [
        write("texture.png", png)
      ],
      Physics: write(`${kind}.physics3.json`, physics(dog)),
      Expressions: [
        {
          Name: "happy",
          File: write("happy.exp3.json", expression)
        }
      ],
      Motions
    }
  });
  writeFileSync(`src/modules/pets/assets/2D/${kind}.png`, await preview(bytes, png));
  console.info(kind, meshes.length, bytes.length, png.length);
}));
