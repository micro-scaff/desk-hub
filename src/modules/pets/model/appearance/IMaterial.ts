/** 动作补绘中随原画变形的染色标注，坐标和半径均相对于带透明边的局部画幅。 */

/**
 * 单一视角下的染色区域。躯干朝向以贴图向右为零，顺时针为正，单位为度。
 * 椭圆均记录中心横纵坐标和横纵半径。闭眼、背向或遮住的部位不设标记。
 */
interface IMaterial {
  body: number[];
  eyes: number[][];
  nose?: number[];
  paws?: number[][];
  tip?: number[];
  chest?: number[];
  belly?: number[];
}

export type { IMaterial as default };
