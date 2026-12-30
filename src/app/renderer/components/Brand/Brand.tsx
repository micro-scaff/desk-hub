import t from "@/i18";

import BrandMark from "./BrandMark";
import styles from "./Brand.module.css";

interface IProps {
  onHome?: () => void;
}

/**
 * 提供侧栏首页入口，全部工具停用时禁用该按钮。
 * @param props 品牌按钮参数。
 * @param props.onHome 返回首个启用工具的回调。
 * @returns 品牌按钮。
 */
export default function Brand({
  onHome
}: IProps): React.JSX.Element {
  return (
    <button
      type="button"
      className={styles.brand}
      title={t("common:backToHome")}
      aria-label={t("common:deskhubBackToHome")}
      disabled={!onHome}
      onClick={onHome}>
      <BrandMark />
      <span>DeskHub</span>
    </button>
  );
}
