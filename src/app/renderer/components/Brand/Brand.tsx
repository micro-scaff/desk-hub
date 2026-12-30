import {
  useLayoutEffect,
  useMemo
} from "react";

import t from "@/i18";
import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

import BrandMark from "./BrandMark";
import createBrandActions from "./createBrandActions";
import styles from "./Brand.module.css";

interface IProps {
  home?: TToolId;
  page: TPage;
  navigate: (target: TToolId) => void;
  onReplay: () => void;
}

/**
 * 提供侧栏首页入口和开发环境的引导重播手势。
 * @param props 首页、当前页与导航和重播回调。
 * @returns 品牌按钮。
 */
export default function Brand(props: IProps): React.JSX.Element {
  const {
    home, page, navigate, onReplay
  } = props;

  const actions = useMemo(() => {
    return createBrandActions(home, page, import.meta.env.DEV);
  }, [
    home,
    page
  ]);

  useLayoutEffect(() => {
    return actions.cancel;
  }, [
    actions
  ]);

  return (
    <button
      type="button"
      className={styles.brand}
      title={t("common:backToHome")}
      aria-label={t("common:deskhubBackToHome")}
      disabled={!home}
      onBlur={actions.cancel}
      onMouseDown={actions.cancel}
      onClick={event => {
        actions.click(event.detail, navigate);
      }}
      onDoubleClick={() => {
        actions.doubleClick(onReplay);
      }}>
      <BrandMark />
      <span>DeskHub</span>
    </button>
  );
}
