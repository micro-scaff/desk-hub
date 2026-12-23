import markings from "../generation/markings";
import type preset from "../config/preset";

type TPath = string | Path2D;
type TFill = string | CanvasGradient;

/**
 * 单个画布的局部绘制器，缓存本角色反复使用的路径。
 */
export default class Painter {
  private readonly paths = new Map<string, Path2D>();

  readonly ctx: CanvasRenderingContext2D;

  readonly coat: ReturnType<typeof preset>;

  readonly marks: ReturnType<typeof markings>;

  /**
   * 初始化当前形象的图案与独立缓存。
   * @param context 当前实例的画布上下文。
   * @param coat 校验后的配色方案。
   */
  constructor(context: CanvasRenderingContext2D, coat: ReturnType<typeof preset>) {
    this.ctx = context;
    this.coat = coat;
    this.marks = markings(coat);
  }

  /**
   * 复用姿势变化时保持不变的贝塞尔曲线。
   * @param shape 路径或描述。
   * @returns 可直接填充或裁切的路径。
   */
  private path(shape: TPath): Path2D {
    if (typeof shape !== "string") {
      return shape;
    }

    const cached = this.paths.get(shape);

    if (cached) {
      return cached;
    }

    const path = new Path2D(shape);

    this.paths.set(shape, path);

    return path;
  }

  /**
   * 绘制椭圆部件。
   * @param x 横坐标。
   * @param y 纵坐标。
   * @param rx 水平半径。
   * @param ry 垂直半径。
   * @param color 填充颜色。
   * @param border 描线宽度。
   * @returns {void} 无返回值。
   */
  oval(x: number, y: number, rx: number, ry: number, color: TFill, border = 0): void {
    const path = new Path2D();

    path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    this.paint(path, color, border);
  }

  /**
   * 按轮廓填色并绘制柔和描边。
   * @param shape 路径。
   * @param color 颜色或渐变。
   * @param border 描线宽度。
   * @param stroke 描线颜色。
   * @returns {void} 无返回值。
   */
  paint(shape: TPath, color: TFill, border = 0, stroke = "#633a31aa"): void {
    const path = this.path(shape);

    const {
      ctx
    } = this;

    ctx.fillStyle = color;
    ctx.fill(path);

    if (border) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = border;
      ctx.stroke(path);
    }
  }

  /**
   * 将图案与明暗限制在所属部件之内。
   * @param shape 部件轮廓。
   * @param marks 对应的花纹。
   * @param details 局部毛色。
   * @returns {void} 无返回值。
   */
  fur(shape: string, marks = "", details?: () => void): void {
    const {
      ctx, coat
    } = this;

    this.paint(shape, coat.base, 4);
    ctx.save();
    ctx.clip(this.path(shape));

    if (marks) {
      ctx.globalAlpha = coat.intensity / 100;
      this.paint(marks, coat.ink);
      ctx.globalAlpha = 1;
    }

    details?.();
    const light = ctx.createLinearGradient(-12, -65, 0, 65);

    light.addColorStop(0, "#fff8dd52");
    light.addColorStop(0.56, "#ffffff00");
    light.addColorStop(1, "#83443233");
    this.paint(shape, light);
    ctx.restore();
  }
}
