interface IChoice {
  micId: string;
  speakerId: string;
}

interface IState extends IChoice {
  ready: boolean;
  failed: boolean;
  occupied: boolean;
  echo: boolean;
  denoise: boolean;
}

function createDevices(): {
  snapshot: () => IState;
  subscribe: (callback: () => void) => () => void;
  session: (occupied: boolean, echo: boolean, denoise: boolean) => void;
  choose: (patch: Partial<IChoice>) => Promise<void> | undefined;
  } {
  let current: IState = {
    micId: "",
    speakerId: "",
    ready: false,
    failed: false,
    occupied: false,
    echo: true,
    denoise: true
  };

  const listeners = new Set<() => void>();

  let loading: Promise<void> | undefined;

  let writes = Promise.resolve();

  function publish(patch: Partial<IState>): void {
    current = {
      ...current,
      ...patch
    };

    for (const notify of listeners) {
      notify();
    }
  }

  function device(value: unknown): string {
    return typeof value === "string" && value.length < 512 && value !== "default" ? value : "";
  }

  async function load(): Promise<void> {
    try {
      const choice = await window.deskHub.readData("screen-recorder") as Partial<IChoice> | null;

      publish({
        micId: device(choice?.micId),
        speakerId: device(choice?.speakerId),
        ready: true
      });
    } catch {
      publish({
        ready: true,
        failed: true
      });
    }
  }

  return {
    snapshot: () => {
      return current;
    },
    subscribe(callback: () => void) {
      listeners.add(callback);
      loading ??= load();

      return () => {
        listeners.delete(callback);
      };
    },
    session(occupied: boolean, echo: boolean, denoise: boolean) {
      publish({
        occupied,
        echo,
        denoise
      });
    },
    choose(patch: Partial<IChoice>) {
      if (!current.ready || current.occupied) {
        return;
      }

      const selected = {
        micId: device(patch.micId ?? current.micId),
        speakerId: device(patch.speakerId ?? current.speakerId)
      };

      publish(selected);
      writes = writes.then(async () => {
        try {
          await window.deskHub.writeData("screen-recorder", selected);
          publish({
            failed: false
          });
        } catch {
          publish({
            failed: true
          });
        }
      });

      return writes;
    }
  };
}

/**
 * 在全局检测页和录制页之间同步本机设备选择，仅持久化两项设备标识。
 * 快照和订阅不包含录音数据或权限状态。
 */
const devices = createDevices();

export default devices;
