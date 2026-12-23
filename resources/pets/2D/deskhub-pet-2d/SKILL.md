---
name: deskhub-pet-2d
description: 在 DeskHub 仓库中生成和维护 Canvas 2D 桌面宠物。用于定制卡通猫狗的配色、斑纹、轮廓和动作，扩展参数化模板，或复现 resources/pets/2D 中的透明 PNG。
---

# DeskHub 参数化 2D 宠物

先确定交付的是一张预览、新的可选款式，还是会长期保存的新参数。一张预览只需导出配方。让用户能在庭院再次选择同一款式时，再修改预设或绘制代码。

## 导出当前形象

从已安装项目依赖的 DeskHub 仓库根目录运行 [导出脚本](scripts/export.mjs)。它用项目中的 esbuild 打包当前 Canvas 绘制代码，通过本机无头 Chrome 生成透明 PNG。若浏览器装在其他位置，将 `CHROME_PATH` 指向 Chrome 或 Chromium 的可执行文件。脚本只创建新文件，重复运行时换一个输出路径。

```sh
node resources/pets/2D/deskhub-pet-2d/scripts/export.mjs cat .cache/pet-2d/cat.png
node resources/pets/2D/deskhub-pet-2d/scripts/export.mjs dog .cache/pet-2d/dog.png
```

省略配方时复现 [猫咪](../cat.png) 和 [小狗](../dog.png)。默认导出 512 × 512、幼年、朝右、待机 0.16 秒这一帧。只有要更新默认静态兜底图时，才把检查过的结果替换到 `resources/pets/2D/`。运行中的卡通形象直接按参数绘制。

例如制作一只浅灰斑点猫，将下面的 JSON 保存到 `.cache/pet-2d/grey.json`。

```json
{
  "pose": "pet",
  "stage": 1,
  "facing": "left",
  "parameters": {
    "base": "#ced6df",
    "ink": "#73849b",
    "pattern": "spots",
    "intensity": 76,
    "seed": 284,
    "fluffy": false
  }
}
```

```sh
node resources/pets/2D/deskhub-pet-2d/scripts/export.mjs cat .cache/pet-2d/grey.png .cache/pet-2d/grey.json
```

配方顶层可写 `size`（64 至 1024 的整数）、`time`（非负秒数）、`stage`（0、1、2）、`facing`（left、right）、`pose` 和 `parameters`。参数与对应物种的默认值合并。导出已保存款式时，把 `avatar.configs.procedural2d.parameters` 的内容放入配方的 `parameters`。

## 生成规则与扩展

源目录为 `src/modules/pets/avatars/procedural2d/`。先读 [默认参数](../../../../src/modules/pets/avatars/procedural2d/config/preset.ts) 与 [校验规则](../../../../src/modules/pets/avatars/procedural2d/config/valid.ts)。

- 颜色使用 `#RRGGBB`。预设按 `base`、`ink`、`eyes`、`nose` 的顺序填写。猫默认用第 4 组暖橘条纹，狗用第 2 组奶茶双色。`chest`、`belly`、`paws`、`tip` 可单独设为空字符串关闭局部着色。`fluffy` 决定脸颊、尾巴、胸口的毛簇。
- `pattern` 可选 `plain`、`stripes`、`spots`、`patch`。`intensity` 为 0 至 100 的整数。`seed` 为 0 至 999999 的整数，默认 37。[图案生成器](../../../../src/modules/pets/avatars/procedural2d/generation/markings.ts) 按固定次序计算 `(state × 9301 + 49297) % 233280`，将结果映射至 -8 到 8 的局部偏移。保留旧款的取样顺序，仅在用户要求换花纹时改变种子。
- 调色方案可直接追加到 `config/preset.ts` 的调色板，同时更新 `editor/Editor.tsx` 的选择项和 `pets/i18/` 中英文字典。新增斑纹需同步扩充 `valid.ts`、编辑器和 `generation/markings.ts` 的分支，分别输出头、躯干和尾部的局部路径。复用 `Painter.fur` 的轮廓裁切，避免把斑纹画到眼睛、食盆或其他部件上。
- 修改造型时，用 `renderer/drawBody.ts` 依次处理尾巴、后腿、躯干和前爪，再由 `renderer/drawHead.ts` 在脸后绘制耳朵，在脸前补五官。保持圆脸、短肢、适量高光，给耳尖和尾巴留出摆动空间。扩展同一身份下的模板时，将模板标识保存在该类型的参数里，保留猫狗的身份、名字、进度与其他形象的最近配置。
- 档案外层版本为 `version: 1`，参数内的 `generator: 1` 指绘制规则。改变种子含义或轮廓算法前保留旧规则的读取分支，或编写明确的迁移和回归测试。把变化先应用到草稿，预览成功后由集成宿主提交。

## 动作与检查

[绘制入口](../../../../src/modules/pets/avatars/procedural2d/renderer/drawPet.ts) 固定使用 256 × 256 逻辑坐标，阴影中心在 (119, 239)，左右方向整体镜像。成长阶段使用 `1 - 0.046 × stage` 调整头部比例。走路只移动关节，屏幕位移由桌面宿主管理。

从 [共用姿态](../../../../src/modules/pets/utils/poseFrame.ts) 获取动作权重。`idle` 呼吸眨眼，`run` 交替摆腿，`pet` 闭眼歪头并显示心形，`feed` 低头配食盆，`play` 轻跳，`rest` 收爪趴下，`stretch` 向前伸爪。给现有动作增加细节时只改本模块。新增动作意图时同步检查公共契约、预览选项、导出脚本和各形象的降级表现。

运行 `node --import ./tests/register.mjs --test tests/pets-avatars.test.mjs`。在庭院和实际桌面大小检查三阶段、左右朝向和深浅背景。重点查看幼犬伸展时的右耳、起跳时的耳尖、跑动与进食切换时的脚底。取消编辑后检查原款式，重启后检查保存过的斑纹。隐藏或减少动态时确认没有持续重绘。
