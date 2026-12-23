---
name: deskhub-pet-2d
description: 在 DeskHub 中用 Canvas 2D 生成可改色、可动的手绘感猫狗。适用于调整卡通宠物的眼睛、耳朵、毛流、花色和动作，重绘 procedural2d 模板，导出 resources/pets/2D 下的透明预览，或按桌面实际大小检查三阶段七动作。
---

# DeskHub 手绘 2D 宠物

先看 [奶油橘猫](../cat.png) 和 [焦糖垂耳犬](../dog.png)。从用户描述里提取物种、轮廓、表情、主色、斑纹和需要变化的动作。保留用户已经选定的部分。

- 只试花色或出一张图时，写 JSON 配方并运行导出脚本。
- 更改眼型、四肢、表情和动效时，编辑 [Canvas 绘制代码](../../../../src/modules/pets/avatars/procedural2d/renderer/drawPet.ts)。庭院和桌面都调用这套绘制代码。替换 PNG 只会改变静态预览或兜底图。
- 添加编辑器可选款式时，在 [预设](../../../../src/modules/pets/avatars/procedural2d/config/preset.ts) 后追加调色板，同步 [编辑器](../../../../src/modules/pets/avatars/procedural2d/editor/Editor.tsx) 的按钮和宠物模块的中英文字典。保留现有索引和存档。

## 1. 先出配方

从安装过依赖的 DeskHub 仓库根目录运行 [导出脚本](scripts/export.mjs)。脚本用项目的 esbuild 和本机无头 Chrome 绘制，找不到浏览器时将 `CHROME_PATH` 指向 Chrome 或 Chromium 可执行文件。每次选择一个新文件名，脚本会拒绝覆盖已有文件。

```sh
node resources/pets/2D/deskhub-pet-2d/scripts/export.mjs cat .cache/pet-2d/cat.png
node resources/pets/2D/deskhub-pet-2d/scripts/export.mjs dog .cache/pet-2d/dog.png
```

默认导出 512 × 512 透明 PNG，幼年、朝右、待机第 0.16 秒。可在输出路径后加一个 JSON 配方，未写的字段继承对应物种默认值。复现存档时，把 `avatar.configs.procedural2d.parameters` 整体放入配方的 `parameters`。

以下示例是闭眼享受抚摸的雾灰短毛猫，保存为 `.cache/pet-2d/gray.json`。

```json
{
  "pose": "pet",
  "stage": 1,
  "facing": "left",
  "parameters": {
    "base": "#c6d2df",
    "ink": "#778aa4",
    "eyes": "#368c85",
    "pattern": "spots",
    "intensity": 76,
    "seed": 284,
    "fluffy": false
  }
}
```

```sh
node resources/pets/2D/deskhub-pet-2d/scripts/export.mjs cat .cache/pet-2d/gray.png .cache/pet-2d/gray.json
```

配方顶层可指定 `size`（64 至 1024 的整数）、`time`（非负秒数）、`stage`（0、1、2）、`facing`（left 或 right）、`pose`（见下方的七个动作）和 `parameters`。按 [校验规则](../../../../src/modules/pets/avatars/procedural2d/config/valid.ts) 写外观参数。

| 参数                            | 画面作用与取值                                                     |
| ------------------------------- | ------------------------------------------------------------------ |
| `base`、`ink`、`eyes`、`nose`   | 主毛、斑纹及犬耳、虹膜、鼻头，均用 `#RRGGBB`                       |
| `chest`、`belly`、`paws`、`tip` | 胸毛、腹部、爪子、尾尖，分别填颜色或用 `""` 关闭                   |
| `pattern`、`intensity`          | `plain`、`stripes`、`spots`、`patch`，浓度用 0 至 100 的整数       |
| `fluffy`、`seed`                | 毛簇开关用布尔值，花纹种子用 0 至 999999 的整数，默认 37           |
| `generator`                     | 当前为 1。保留旧参数及种子的含义，变更协议时需兼容读取并加回归测试 |

## 2. 逐层塑形

以下路径均相对 `src/modules/pets/avatars/procedural2d/`。

1. **先读剪影。** 在 `renderer/drawPet.ts` 的 256 × 256 坐标内放置重心。地面阴影中心为 (122, 239)，身体原点在 (121, 182)，头部基点在 (131, 110)。按 `1 - 0.046 × stage` 调整头身比。左右朝向整体镜像，屏幕位移交给宿主。
2. **按物种画轮廓。** 在 `drawHead.ts` 和 `drawEars.ts` 中让猫的粉色立耳从脑后伸出，耳窝留奶油色短毛，颊毛向外挑。狗的焦糖垂耳从额侧盖到面颊，在脸上投柔影，耳梢自然内卷。用 `drawTail.ts` 区分猫的弯长环纹尾和狗的短蓬尾。
3. **让五官传达情绪。** 在 `drawEyes.ts` 依次画窄眼白、深色睫缘、上深下亮的虹膜、瞳孔和同侧主光点。猫默认翡翠眼、略翘眼尾，狗默认琥珀眼、浅色圆眉。保留自定义眼色。用 `drawMuzzle.ts` 给猫画粉鼻、微笑、根粗末尖的弧形胡须，给狗画宽鼻和小舌头。睡眠时眼弧下垂，开心时上弯。进食和休息收舌。
4. **把肢体连起来。** 在 `drawBody.ts` 从后到前画尾巴、后腿与肉垫、躯干、前爪和胸毛。肩部轮廓渐隐，爪尖分趾，胸口用高低错落的软毛过渡。下巴、耳根、肘部和脚底保留接触阴影。细线用暖棕或邻近毛色，避免整圈粗黑边。
5. **走动时转为侧身。** 用 `drawWalk.ts` 和 `drawWalkLeg.ts` 单独画四足支撑姿态，头和眼朝前、尾在后，远侧腿略暗。近前爪与远后爪同相，另一对反相。`stride` 与 `swing` 分别提供正弦步幅与余弦抬脚相位。支撑脚在半周期内水平匀速回扫 76.8 个逻辑像素，抵消宿主每周期行进的 0.6 倍画布宽度。摆动脚先收再伸，腿宽沿关节连线的法线计算，掌面始终贴合地面方向。左右翻转整只宠物，避免单独翻转肢体。
6. **最后补毛流。** 用 `Painter.fur` 裁切轮廓，先铺底色和斑纹，再叠柔光与局部明暗。用 `generation/markings.ts` 生成头、身、尾各自的局部路径，保持种子取样顺序。短绒由 `generation/strands.ts` 独立生成，路径按实例缓存。让斑纹和毛束随关节移动，避免逐帧随机采样或向缓存写入随时间变化的路径。

## 3. 按桌面尺寸验收

```sh
node resources/pets/2D/deskhub-pet-2d/scripts/export.mjs cat .cache/pet-2d/cat-sheet.png --sheet
node resources/pets/2D/deskhub-pet-2d/scripts/export.mjs dog .cache/pet-2d/dog-sheet.png --sheet
node resources/pets/2D/deskhub-pet-2d/scripts/export.mjs cat .cache/pet-2d/gray-sheet.png .cache/pet-2d/gray.json --sheet
```

`--sheet` 仅沿用配方的外观参数。三行按 [conf/pets.json](../../../../conf/pets.json) 的成长阶段取桌面像素尺寸，背景依次为白、深灰、浅草绿，中间行朝左。七列取 [poseFrame](../../../../src/modules/pets/utils/poseFrame.ts) 第 0.16 秒的待机呼吸 `idle`、侧身对角迈步 `run`、歪头受抚 `pet`、低头进食 `feed`、抬爪跳跃 `play`、趴睡 `rest`、前伸爪 `stretch`。

- 每张检查图自动采样 147 帧。中心不透明度低于 240 或任一边缘不透明度超过 32 时，按报错的物种、阶段、动作和时间复现，调整局部锚点或摆幅。
- 打开检查图按原像素看。确认小图能辨识眼神、两只耳朵和爪子，低头时口鼻靠近食盆，伸展时耳朵不碰边。放大透明单图，查看胡须是否连贯、毛流是否越界、腿肩是否断开。改造公共画法后同时检查长短毛和自定义色。
- 走动需额外导出 `pose: "run"` 的多个时间点。默认预览周期约 0.628 秒，检查 0、0.08、0.16、0.24、0.32、0.40、0.48、0.56 秒的两对脚掌交替、承重、踝宽和转向。桌面漫游还应对照固定桌面参照物，观察接地脚有无打滑。
- 改代码后执行 `node --import ./tests/register.mjs --test tests/pets-avatars.test.mjs`，在庭院和桌面检查眨眼、尾摆、动作过渡、编辑取消及存档重载。记录未能实测的项目。
- 仅更新默认款时，将验收过的默认透明单图放入 `resources/pets/2D/cat.png` 和 `dog.png`。检查图与试色配方留在临时目录。交付定制款时同时提供配方及导出图。
