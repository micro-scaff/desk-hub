import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";

interface IDeviceList {
  devices: MediaDeviceInfo[];
  failed: boolean;
  refresh: () => Promise<void>;
}

/**
 * 被动枚举设备，麦克风获准访问或设备插拔后刷新名称，避免并发查询覆盖新结果。
 * @returns 可用设备列表、查询状态及重新枚举方法。
 */
export default function useMediaDevices(): IDeviceList {
  const [
    devices,
    setDevices
  ] = useState<MediaDeviceInfo[]>([]);

  const [
    failed,
    setFailed
  ] = useState(false);

  const requestRef = useRef({
    sequence: 0
  });

  const refresh = useCallback(async () => {
    const request = ++requestRef.current.sequence;

    try {
      const list = await navigator.mediaDevices.enumerateDevices();

      if (request === requestRef.current.sequence) {
        setDevices(list);
        setFailed(false);
      }
    } catch {
      if (request === requestRef.current.sequence) {
        setFailed(true);
      }
    }
  }, []);

  useEffect(() => {
    const token = requestRef.current;

    function reload(): void {
      void refresh();
    }

    reload();
    navigator.mediaDevices?.addEventListener("devicechange", reload);
    window.addEventListener("focus", reload);

    return () => {
      token.sequence++;
      navigator.mediaDevices?.removeEventListener("devicechange", reload);
      window.removeEventListener("focus", reload);
    };
  }, [
    refresh
  ]);

  return {
    devices,
    failed,
    refresh
  };
}
