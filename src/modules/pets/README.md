# 桌面宠物

开启桌面互动、触发手势和双宠玩法、玩小游戏与收集礼物的方法见[桌面宠物互动](../../../docs/桌面宠物互动.md)。

从[图鉴目录](./species/catalog.ts)进入每只宠物的定义。19 种宠物都在 `model/<宠物 ID>/` 独立维护原画、分层制图、骨架和动作。[模型注册表](./model/registry.ts)负责选择实现，`integration/` 负责选择 PixiJS、共享二维渲染或静态图。

[奶糖](./model/cat/)保留手绘分件流程。其余 18 种宠物参考[布丁](./model/dog/)，用 `art/landmarks.json` 和 `motion/illustrate.ts` 维护常规分件与关节。每个年龄的主图集和二维兼容图集共用一份 `atlas.json`。

`art/actions.png` 按幼年、成长、成年三行绘制行走、奔跑、翻滚和睡觉。`art/roll.png` 每行另画六个翻滚视角，制图时写入同一图集的 `Base_ActionRoll.views`。各物种用 `motion/action.ts` 驱动动作骨链，另在 `motion/roll.ts` 校准每龄翻滚的角度与节奏。`art/materials.json` 按每张分图的宽高记录归一化的虹膜、躯干和局部染色区域，标注时保留四周两像素透明边。

[公共规则](./config/rules.json)维护成长、照顾、桌面尺寸和提醒。宠物名称、初始状态、速度与配色由各物种定义。[存档入口](./domain/parseHome.ts)仅读取当前版本，v2 档案保存在 `<userData>/resources/pets/v2/home.json`，旧档案原位保留。奶糖从幼年期开始养成，庭院动作预览默认展示成长期。

修改原画或标注后，运行 `npm run pets:art -- dog`，将 `dog` 换成对应的物种 ID。逐龄检查庭院试播与桌面效果，接入和验证步骤见[桌面宠物开发指南](../../../docs/桌面宠物开发指南.md)。
