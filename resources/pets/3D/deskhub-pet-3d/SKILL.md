---
name: deskhub-pet-3d
description: 在 DeskHub 中制作和迭代 Three.js 实时桌面宠物。适用于新建三维猫狗造型、调整植绒材质与玻璃眼、修改关节和姿态、导出透明 PNG 与动作对照图，以及排查 WebGL 2 显示异常或穿模。
---

# DeskHub 三维宠物

先打开 [猫咪](../cat.png) 和 [小狗](../dog.png)，记录要保留的轮廓、瞳色和毛色。试色、换姿态或转角度直接用配方。重做造型时先修改实时模型，再用同一个渲染入口生成交付图。

## 先生成可复查的样图

在装好项目依赖的仓库根目录运行 [导出脚本](scripts/export.mjs)。脚本用 esbuild 打包当前代码，启动独立的无头 Chrome 并通过 WebGL 2 渲染。可用 `CHROME_PATH` 指向本机 Chrome 或 Chromium 可执行文件。每次选一个新的输出路径，避免覆盖上一轮对照图。

```sh
node resources/pets/3D/deskhub-pet-3d/scripts/export.mjs cat .cache/pet-3d/cat.png
node resources/pets/3D/deskhub-pet-3d/scripts/export.mjs dog .cache/pet-3d/dog.png
node resources/pets/3D/deskhub-pet-3d/scripts/export.mjs cat .cache/pet-3d/cat-views.png --sheet
node resources/pets/3D/deskhub-pet-3d/scripts/export.mjs dog .cache/pet-3d/dog-views.png --sheet
```

单图默认取幼年、朝右、正面待机 0.16 秒，尺寸为 512 × 512，背景透明。动作对照图为 1344 × 672，深浅底交替，每行六格。第一行从正面转到背面，第二行依次展示跑动、休息、伸展、进食，第三行检查抚摸、跳跃、侧跑、成年比例和侧身伸展。对照图仅供检验。

### 通过配方复现外观

例如将奶油色小狗的试样保存到 `.cache/pet-3d/cream.json`。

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

- 顶层可指定 `size`（64 至 1024 的整数）、`time`（非负秒数）、`stage`（0、1、2）、`facing`（left、right）、`pose` 和 `parameters`。追加 `--sheet` 时使用固定的尺寸、时间、动作及角度，保留配色和朝向。
- `parameters` 覆盖[默认值](../../../../src/modules/pets/avatars/model3d/config/preset.ts)。复现存档时读取 `avatar.configs.model3d.parameters`。七个色值 `base`、`ink`、`eyes`、`ears`、`paws`、`chest`、`nose` 均为 `#RRGGBB`。用布尔值 `pattern` 和 `fluffy` 开关花纹、毛簇及蓬松效果。
- `angle` 取 −180 到 180 的整数度，仅影响编辑预览。用 21° 近似桌面待机转角。跑动时设置 0°，步态会自行将身体转到约 80°，头部略向观察者偏转。朝左时由根节点镜像，别再翻转导出的文件。

## 雕刻轮廓与光泽

进入 [model3d](../../../../src/modules/pets/avatars/model3d/) 下的 `generation/`，依次处理轮廓、五官、柔光和动作。保持完整三维网格，侧面和背面也要能独立展示。

1. 在 `buildHead.ts` 和 `buildMuzzle.ts` 区分物种。橘白猫有宽颊、凹进的粉色立耳、额头三条纹、弧形胡须和小红鼻。焦糖犬有宽白鼻梁、折叠垂耳、饱满口鼻和被笑嘴上缘遮住的舌尖。头顶按同一方向梳弯短毛，避免孤立尖角。
2. 用 `Part.joint` 建立耳根、肩、髋和尾根，再对 `Part.oval` 用 `sculpt.ts` 在单位球局部空间塑形，重算法线并缝合极点与经线。沿胸腹本身雕出不对称毛流。前臂保留肩肘弧线，脚掌雕出趾沟和肉垫。让尾巴沿一条有渐变半径的 `Part.curve` 延伸，首端藏入身体，末端圆滑收束。
3. 在 `faceMask.ts` 按头部局部坐标计算花色、眼窝暗部和腮红。在 `glassEye.ts` 让瞳孔略微偏上，猫用墨翠、犬用棕琥珀。上方留柔和窗光，下方露出细亮虹膜纹理，双眼保持一致的高光方向。小尺寸下要能读出注视方向。
4. 在 `material.ts` 用法线控制柔和主光与轮廓光，保留耳内、下巴、肩窝和脚掌的接触暗部。浅色毛发仍须看得到体积，鼻头和眼睛的高光比绒面集中。将细绒噪声绑定到曲面，观察转身时是否闪烁。共用着色程序，避免逐帧重建几何、材质或随机纹理。
5. 在 `createPet.ts` 按 [poseFrame](../../../../src/modules/pets/utils/poseFrame.ts) 的权重从基础关节位置计算每帧。检查 `idle` 呼吸眨眼、`run` 交替迈步、`pet` 闭眼歪头、`play` 跳跃、`feed` 低头靠近食盆、`rest` 伏地收爪、`stretch` 双臂前伸。犬在进食和休息时收回舌头，食盆仅在进食时出现。

### 单独检查步态

在 `applyStride.ts` 让左前与右后、右前与左后分别同相。支撑半周期内脚掌要匀速向后抵消宿主位移，半周期移动约 0.3 个画布宽。先确定脚掌落点，再反算肩髋摆角。将弯曲留给肘膝，让脚掌和地面平齐。起伏只作用于身体和头，尾根跟随骨架，尾尖略微滞后。

在单图配方中设置 `"pose": "run"`，分别取 `time` 为 0、0.079、0.157、0.236、0.314、0.393、0.471、0.55 秒，检查一整周期。切换 `facing` 后应镜像前进，检查从 `rest`、`stretch` 起身时前掌是否伸出画布。桌面步相由宿主提供，预览按每秒 10 弧度推进。

## 验收和落盘

```sh
node --import ./tests/register.mjs --test tests/pets-avatars.test.mjs tests/pets-3d-poses.test.mjs
```

- 用实际正交相机测试七种动作的可见顶点，再检查动作对照图。重点看抖耳和跳跃是否出界、垂耳是否遮眼、食盆是否穿过嘴、肩肘与尾根是否脱节。回看原尺寸及约 96 像素缩略图，确认瞳色、表情、耳型和物种都清楚。
- 切换两只宠物、修改颜色与开关、转动视角再退出。检查 `renderer/mount.ts` 在仅改变观察角度时复用模型，并在切换、卸载时释放旧实例。WebGL 2 不可用或着色器编译失败时让宿主降级，保留旧图和存档。
- 仅在更新默认造型时，将验收合格的两张默认透明单图放回 `resources/pets/3D/cat.png` 和 `dog.png`。保持存档 `version` 与 `generator` 为 1。若扩展可编辑字段，同步修改默认值、校验、编辑器和中英文翻译，并为旧配置提供兼容读取。
