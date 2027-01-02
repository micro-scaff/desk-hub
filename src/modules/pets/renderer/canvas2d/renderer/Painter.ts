/** 管理单只宠物的二维绘图上下文、路径和毛流缓存。 */
import type ICoat from "../../avatar/types/ICoat";
import markings from "../generation/markings";
import drawStrands from "./drawStrands";

type TPath = string | Path2D;
type TFill = string | CanvasGradient;

/**
 * 每只角色单独缓存曲线和毛流，部件变换时复用局部路径。
 */
export default class Painter {
  private readonly paths = new Map<string, Path2D>();

  readonly ctx: CanvasRenderingContext2D;

  readonly coat: ICoat;

  readonly marks: ReturnType<typeof markings>;

  /**
   * 初始化当前形象的图案与独立缓存。
   * @param context 当前实例的画布上下文。
   * @param coat 校验后的配色方案。
   */
  constructor(context: CanvasRenderingContext2D, coat: ICoat) {
    this.ctx = context;
    this.coat = coat;
    this.marks = markings(coat);
  }

  /**
   * 复用固定轮廓，动态曲线直接传回，不加入缓存。
   * @param shape 固定路径字符串或本帧构造的曲线。
   * @returns 可供绘制或组合的只读路径，调用方不修改原路径。
   */
  path(shape: TPath): Path2D {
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
   * 用等距色标沿指定方向渐变，坐标相对当前部件。
   * @param x 渐变起点横坐标。
   * @param y 渐变起点纵坐标。
   * @param endX 渐变终点横坐标。
   * @param endY 渐变终点纵坐标。
   * @param colors 从起点到终点排列的颜色。
   * @returns 可用于填充或描边的线性渐变。
   */
  wash(x: number, y: number, endX: number, endY: number, ...colors: string[]): CanvasGradient {
    const shade = this.ctx.createLinearGradient(x, y, endX, endY);

    for (let index = 0; index < colors.length; index++) {
      shade.addColorStop(index / (colors.length - 1), colors[index]);
    }

    return shade;
  }

  /**
   * 在当前部件上填充椭圆。
   * @param x 中心横坐标。
   * @param y 中心纵坐标。
   * @param rx 横向半径。
   * @param ry 纵向半径。
   * @param color 填充色或渐变。
   * @returns {void} 无返回值。
   */
  oval(x: number, y: number, rx: number, ry: number, color: TFill): void {
    this.ctx.beginPath();
    this.ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    this.ctx.fillStyle = color;
    this.ctx.fill();
  }

  /**
   * 在部件表面叠加柔边的椭圆色晕。
   * @param x 色晕中心横坐标。
   * @param y 色晕中心纵坐标。
   * @param rx 横向扩散半径。
   * @param ry 纵向扩散半径。
   * @param color 中心颜色。
   * @returns {void} 无返回值。
   */
  glow(x: number, y: number, rx: number, ry: number, color: string): void {
    const {
      ctx
    } = this;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);

    gradient.addColorStop(0, color);
    gradient.addColorStop(1, `${color.slice(0, 7)}00`);
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  /**
   * 仅描画开放曲线，避免自动闭合。
   * @param shape 待描画的路径。
   * @param color 描边颜色或渐变。
   * @param width 线条宽度。
   * @returns {void} 无返回值。
   */
  line(shape: TPath, color: TFill, width: number): void {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = width;
    this.ctx.stroke(this.path(shape));
  }

  /**
   * 按轮廓填色，并可叠加轮廓线。
   * @param shape 部件轮廓。
   * @param color 填充色或渐变。
   * @param width 描边宽度，零表示不描边。
   * @param stroke 轮廓线的颜色。
   * @returns {void} 无返回值。
   */
  paint(shape: TPath, color: TFill, width = 0, stroke = "#7c4430a8"): void {
    const path = this.path(shape);

    this.ctx.fillStyle = color;
    this.ctx.fill(path);

    if (width > 0) {
      this.line(path, stroke, width);
    }
  }

  /**
   * 对指定局部轮廓应用裁切，完成后还原。
   * @param shape 裁切区域的边界路径。
   * @param draw 在区域内执行的绘制操作。
   * @returns {void} 无返回值。
   */
  clip(shape: TPath, draw: () => void): void {
    this.ctx.save();
    this.ctx.clip(this.path(shape));
    draw();
    this.ctx.restore();
  }

  /**
   * 固定毛流和花色共享坐标系，叠加稀疏短绒与光影。
   * @param shape 绒毛所在部件的轮廓。
   * @param marks 花纹路径，空字符串表示无花纹。
   * @param details 叠加部件细节的绘制函数。
   * @param radius 生成短绒纹理的覆盖半径。
   * @param base 毛发底色。
   * @param edge 外轮廓描边色。
   * @returns {void} 无返回值。
   */
  fur(shape: TPath, marks: string, details: () => void, radius: number, base = this.coat.base, edge: TFill = "#6f3525dd"): void {
    const {
      ctx, coat
    } = this;

    const path = this.path(shape);

    this.line(path, edge, 3.1);
    this.paint(path, base);
    this.clip(path, () => {
      if (marks && coat.intensity > 0) {
        ctx.save();
        ctx.globalAlpha *= coat.intensity / 100;
        this.paint(marks, coat.ink);
        ctx.restore();
      }

      details();

      if (typeof shape === "string") {
        this.line(path, "#81373120", 6.5);
        this.line(path, "#ffbd974a", 1.2);
      }

      drawStrands(this, this.paths, radius);
    });
  }
}
