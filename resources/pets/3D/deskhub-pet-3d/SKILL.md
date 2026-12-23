---
name: deskhub-pet-3d
description: 在 DeskHub 仓库中构建和维护 Three.js 实时桌面宠物。用于生成三维猫狗、调整材质与部件关节、预览和验证动作、排查 WebGL 2 降级，或复现 resources/pets/3D 的透明缩略图。
---

# DeskHub 实时 3D 宠物

只需要试色或导出某个角度时，直接使用配方。要让新形象长期可选时，再修改模型生成器、参数和编辑器。当前模块使用 Three.js 代码生成模型，按关节驱动动作。

## 导出默认图和自定义预览

在已安装项目依赖的 DeskHub 仓库根目录运行 [导出脚本](scripts/export.mjs)。脚本用现有 esbuild 打包实际渲染入口，在独立的无头 Chrome 中通过 WebGL 2 绘制并读取画布。非标准安装路径可通过 `CHROME_PATH` 指向 Chrome 或 Chromium 的可执行文件。输出文件必须使用新路径。

```sh
node resources/pets/3D/deskhub-pet-3d/scripts/export.mjs cat .cache/pet-3d/cat.png
node resources/pets/3D/deskhub-pet-3d/scripts/export.mjs dog .cache/pet-3d/dog.png
```

默认取幼年、朝右、正面、待机 0.16 秒这一帧，导出 512 × 512 透明 PNG。和 [猫咪](../cat.png)、[小狗](../dog.png) 比较轮廓与配色。不同显卡和 Chrome 版本可能出现少量抗锯齿差异。只有要更新默认缩略图时，才将检查过的结果放回 `resources/pets/3D/`。WebGL 2 不可用时报告原因，保留原图。

例如预览一只侧身的奶油色小狗，将以下配方保存为 `.cache/pet-3d/cream.json`。

```json
{
  "pose": "stretch",
  "stage": 2,
  "parameters": {
    "base": "#ffe4b9",
    "ears": "#c88c5c",
    "pattern": false,
    "angle": 45
  }
}
```

```sh
node resources/pets/3D/deskhub-pet-3d/scripts/export.mjs dog .cache/pet-3d/cream.png .cache/pet-3d/cream.json
```

配方顶层支持 `size`（64 至 1024 的整数）、`time`（非负秒数）、`stage`（0、1、2）、`facing`（left、right）、`pose` 和 `parameters`。参数覆盖物种默认值。重现存档时将 `avatar.configs.model3d.parameters` 放入配方的 `parameters`。

## 建模与配色

源目录为 `src/modules/pets/avatars/model3d/`。先读 [模型参数](../../../../src/modules/pets/avatars/model3d/config/preset.ts) 和 [参数校验](../../../../src/modules/pets/avatars/model3d/config/valid.ts)。

- 材质区域为 `base`、`ink`、`eyes`、`ears`、`paws`、`chest`、`nose`，均用 `#RRGGBB`。猫默认浅橘，犬默认奶茶棕。`pattern` 控制头部顶点色，`fluffy` 控制脸颊毛簇与尾巴粗细。`angle` 只控制编辑器大图的预览角度，范围为 -180 至 180 的整数度。
- [Part](../../../../src/modules/pets/avatars/model3d/generation/Part.ts) 用 `joint` 定义局部关节，`oval` 生成柔和椭球，`curve` 沿三维样条构建圆管。新部件先定位父关节，再用局部坐标布置曲面。让肩、髋、耳根、尾根与相邻曲面适度重叠，转动后检查关节是否露缝。
- [头部生成器](../../../../src/modules/pets/avatars/model3d/generation/buildHead.ts) 以三轴半径 1.39、1.09、1.12 生成头部。猫耳上竖、狗耳下垂。用球面局部顶点的 `abs(x)` 和 `y` 计算猫额条纹或犬脸双色区域，沿边界用 smoothstep 混色。新斑纹沿用局部坐标，让花色稳定跟随旋转。五官与高光单独建模。
- 新增可编辑区域时同步更新参数、校验、模型、`editor/Editor.tsx` 和 `pets/i18/` 中英文资源。款式存入 `configs.model3d`，目前外层 `version` 与内层 `generator` 均为 1。改变参数语义时提供旧版读取或迁移；保留原猫狗身份、成长与其他类型配置。材质和几何实例只在渲染会话中创建。

## 关节动画与验收

[角色生成器](../../../../src/modules/pets/avatars/model3d/generation/createPet.ts) 接收 [姿态权重](../../../../src/modules/pets/utils/poseFrame.ts)。`idle` 呼吸眨眼，`run` 交替摆腿并转身，`pet` 歪头眯眼，`feed` 点头并展示食盆，`play` 轻跳，`rest` 降低头身收爪，`stretch` 前伸双臂。每帧从基础关节位置计算姿态，避免累加位移。成长阶段缩放头部，桌面基础转角为 0.36 弧度，行走再叠加最多 0.73 弧度。桌面路线由宿主控制。

[渲染入口](../../../../src/modules/pets/avatars/model3d/renderer/mount.ts) 使用固定正交相机，水平和垂直范围均为 ±2.28，机位 (0, 3.1, 10)，目标 (0, 2.03, 0)。保留柔和主光、半球补光和轮廓光。调节观察角度时复用模型，切换材质和造型时释放上一实例的几何体和材质。新增纹理时在释放逻辑里单独处理纹理。

运行 `node --import ./tests/register.mjs --test tests/pets-avatars.test.mjs`。在庭院转动模型，检查脸颊、耳背、尾根和脚底，尤其检查幼猫侧身跳跃时耳尖是否出界。在双宠物、快速切换、减少动态和关闭编辑器时核对帧回调与 WebGL 上下文的释放。模拟 WebGL 2 不可用或上下文中断，确认宿主提示故障并显示静态图，保存过的 3D 参数仍可恢复。
