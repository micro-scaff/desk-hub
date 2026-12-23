import {
  OrthographicCamera
} from "three";

/**
 * 固定庭院、桌面及缩略图的正交取景范围。
 * @returns 略微俯视角色、面向身体中心的相机。
 */
export default function createCamera(): OrthographicCamera {
  const camera = new OrthographicCamera(-2.28, 2.28, 2.28, -2.28, 0.1, 30);

  camera.position.set(0, 3.1, 10);
  camera.lookAt(0, 2.03, 0);

  return camera;
}
