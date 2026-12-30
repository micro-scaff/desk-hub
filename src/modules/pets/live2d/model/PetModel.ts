/**
 * 基于 Cubism SDK for Web 5-r.6 的 Demo/src/lappmodel.ts 适配。
 * Copyright(c) Live2D Inc. All rights reserved.
 * 使用协议见 https://www.live2d.com/eula/live2d-open-software-license-agreement_en.html
 */
import {
  CubismModelSettingJson
} from "@framework/cubismmodelsettingjson";
import {
  CubismUserModel
} from "@framework/model/cubismusermodel";
import type {
  CubismMotion
} from "@framework/motion/cubismmotion";

import type IAvatarProps from "@/shared/avatar/IAvatarProps";

import poses from "../../animation/previewPoses";
import type readBundle from "../runtime/readBundle";

type TPose = IAvatarProps["pose"];

type TBundle = ReturnType<typeof readBundle>;

/**
 * 持有单只宠物的 Cubism 模型、动作队列、表情和物理状态。
 */
export default class PetModel extends CubismUserModel {
  private readonly motions = new Map<TPose, CubismMotion>();

  private current?: TPose;

  private disposed = false;

  /**
   * 仅从随包资源表解析引用，同一物种的多个视图只共享原始数据。
   * @param bundle 已校验的模型文件和动作资源。
   */
  constructor(bundle: TBundle) {
    super();
    const setting = new CubismModelSettingJson(bundle.setting, bundle.setting.byteLength);

    try {
      this.loadModel(bundle.moc, true);

      if (!this.getModel()) {
        throw new Error("宠物模型校验或实例化失败");
      }

      const layout = new Map<string, number>();

      if (setting.getLayoutMap(layout)) {
        this.getModelMatrix().setupFromLayout(layout);
      }

      const physics = bundle.files[setting.getPhysicsFileName()];

      this.loadPhysics(physics, physics.byteLength);
      const expression = bundle.files[setting.getExpressionFileName(0)];

      const happy = this.loadExpression(expression, expression.byteLength, setting.getExpressionName(0));

      if (!happy || !this._physics) {
        throw new Error("宠物表情或物理配置加载失败");
      }

      // 抚摸权重由宿主控制，静态预览第一帧也需要完整表情。
      happy.setFadeInTime(0);
      this._expressionManager.startMotion(happy, true);
      this.loadMotions(setting, bundle.files);
      this.setInitialized(true);
    } catch (error) {
      this.release();

      throw error;
    } finally {
      setting.release();
    }
  }

  private loadMotions(setting: CubismModelSettingJson, files: TBundle["files"]): void {
    const parameters = this.getModel().getModel().parameters.ids;

    for (const pose of poses) {
      const bytes = files[setting.getMotionFileName(pose, 0)];

      const motion = this.loadMotion(bytes, bytes.byteLength, pose, undefined, undefined, setting, pose, 0, true);

      if (!motion) {
        throw new Error(`宠物动作 ${pose} 加载失败`);
      }

      this.motions.set(pose, motion);
      const {
        duration, curves
      } = motion._motionData;

      if (!Number.isFinite(duration) || duration <= 0 || curves.length === 0 || curves.some(curve => {
        return !parameters.includes(curve.id.getString()) || !curve.segmentCount;
      })) {
        throw new Error(`宠物动作 ${pose} 参数错误`);
      }

      // 眨眼和口型已写入动作曲线，无需额外叠加自动效果。
      motion.setEffectIds([], []);
      motion.setLoop(true);
      motion.setLoopFadeIn(false);
      motion.setFadeInTime(0);
    }
  }

  /**
   * 用动作本地时钟采样，桌面路线提供步相时以路线为准。
   * @param pose 当前动作。
   * @param time 动作已播放秒数。
   * @param phase 路线时钟的累计弧度。
   */
  sample(pose: TPose, time: number, phase?: number): void {
    const motion = this.motions.get(pose);

    if (!motion) {
      throw new Error("宠物动作不可用");
    }

    if (this.current !== pose) {
      this._motionManager.stopAllMotions();
      const handle = this._motionManager.startMotion(motion, false);

      motion.setupMotionQueueEntry(this._motionManager.getCubismMotionQueueEntry(handle), 0);
      this.current = pose;
    }

    // 每帧还原 loadModel 保存的初始参数，避免跑步的 ParamRun 残留到待机。
    this._model.loadParameters();
    const duration = motion.getLoopDuration();

    const local = phase === undefined ? time : phase / (2 * Math.PI) * duration;

    // 内置动作的末帧已闭合，按原始时长循环，避免 SDK 额外补一帧后步相漂移。
    this._motionManager.doUpdateMotion(this._model, local % duration);
  }

  /**
   * 在当前姿态上叠加抚摸表情。
   * @param delta 距上一帧的秒数。
   */
  applyExpression(delta: number): void {
    this._expressionManager.updateMotion(this._model, delta);
  }

  /**
   * 外观和动作参数写入后推进物理并计算绘制网格。
   * @param delta 距上一帧的秒数，静态预览传零。
   */
  update(delta: number): void {
    this._physics.evaluate(this._model, delta);
    this._model.update();
  }

  /**
   * 先停用动作和表情队列，再归还保留的动作与 Core 模型。
   */
  override release(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;
    this.setInitialized(false);
    this._motionManager.stopAllMotions();
    this._expressionManager.stopAllMotions();

    for (const motion of this.motions.values()) {
      motion.release();
    }

    this.motions.clear();
    super.release();
  }
}
