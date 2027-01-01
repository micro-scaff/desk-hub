/**
 * 将主窗口导航、收藏和工具专属面板接入全局设置。
 */
import {
  lazy
} from "react";
import type {
  ComponentProps
} from "react";

import Preferences from "@/settings";
import type {
  useFavorites
} from "@/settings/favorites";

import type {
  useToolNavigation
} from "../../hooks/useToolNavigation";
import icons from "../../../registry/icons";

const FolderSetting = lazy(() => {
  return import("@/modules/screen-recorder/components/FolderSetting");
});

const AudioPanel = lazy(() => {
  return import("@/modules/screen-recorder/components/AudioSettings");
});

interface IProps extends Pick<ComponentProps<typeof Preferences>, "prefs" | "release" | "onReplayGuide"> {
  navigation: ReturnType<typeof useToolNavigation>;
  favoriteState: ReturnType<typeof useFavorites>;
}

/**
 * 通过统一导航打开工具，返回时优先回到进入设置前的工作区。
 * @param props 主窗口设置、工具导航、收藏与引导回调。
 * @returns 当前入口对应的设置页面。
 */
export default function AppSettings(props: IProps): React.JSX.Element {
  const {
    navigation, favoriteState, ...preferences
  } = props;

  const {
    settings, navigate, backTarget, visible
  } = navigation;

  return (
    <Preferences
      key={settings?.revision}
      {...preferences}
      initialSection={settings?.section}
      audioPanel={<AudioPanel />}
      folderSetting={<FolderSetting />}
      tools={{
        favoriteState,
        visible,
        icons,
        open: navigate
      }}
      onBack={backTarget ? () => {
        navigate(backTarget);
      } : undefined} />
  );
}
