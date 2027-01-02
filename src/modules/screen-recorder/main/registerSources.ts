/** 管理录制来源的枚举、选择授权和实时画面边界。 */
import {
  screen
} from "electron";
import type {
  BrowserWindow,
  DesktopCapturerSource,
  Rectangle
} from "electron";

import needsScreenPermission from "@/platform/screens/needsScreenPermission";
import openScreenSettings from "@/platform/screens/openScreenSettings";
import readWindowBounds from "@/platform/screens/readWindowBounds";

import type {
  IBox,
  ISource
} from "../types";
import appAudioPath from "./appAudioPath";
import listSources from "./listSources";
import registerProbe from "./registerProbe";

async function windowBox(id:string):Promise<Rectangle | undefined> {
  const data = await readWindowBounds(new AbortController().signal);

  const handle = Number(id.split(":", 2)[1]);

  if(data) {
    for(let i = 0;i + 40 <= data.length;i += 40) {
      if(data.readDoubleLE(i) !== handle) {
        continue;
      }

      const x = Math.round(data.readDoubleLE(i + 8));

      const y = Math.round(data.readDoubleLE(i + 16));

      const box = {
        x,
        y,
        width: Math.round(data.readDoubleLE(i + 24)) - x,
        height: Math.round(data.readDoubleLE(i + 32)) - y
      };

      return process.platform === "win32" ? screen.screenToDipRect(null, box) : box;
    }
  }
}

function crop(bounds:Rectangle, region?:IBox):Rectangle {
  if(!region) {
    return bounds;
  }

  return {
    x: bounds.x + Math.round(region.x * bounds.width),
    y: bounds.y + Math.round(region.y * bounds.height),
    width: Math.max(1, Math.round(region.width * bounds.width)),
    height: Math.max(1, Math.round(region.height * bounds.height))
  };
}

/**
 * 只向已选择有效来源的主窗口顶层页面授权持续采集。
 * @param main 主窗口。
 * @returns 当前选源、边界查询和停止授权方法。
 */
export default function registerSources(main:BrowserWindow):{current: ()=>DesktopCapturerSource | undefined;
bounds: (id:string, region?:IBox)=>Promise<Rectangle | undefined>;
clear: ()=>void;} {
  const web = main.webContents;

  let selected:DesktopCapturerSource | undefined;

  let choices:DesktopCapturerSource[] = [];

  let serial = 0;

  const probe = registerProbe(web, () => {
    return Boolean(selected);
  });

  web.ipc.handle("recorder:screenAccess", async (event, open: unknown): Promise<boolean> => {
    if (event.senderFrame !== web.mainFrame) {
      return false;
    }

    const granted = !needsScreenPermission();

    if (!granted && open === true) {
      await openScreenSettings();
    }

    return granted;
  });
  web.ipc.handle("recorder:sources", async (event, windows: boolean): Promise<ISource[]> => {
    if (event.senderFrame !== web.mainFrame) {
      return [];
    }

    const request = ++serial;

    const list = await listSources(windows, main.getMediaSourceId());

    if (request !== serial) {
      return [];
    }

    choices = list;
    selected = choices.find(source => {
      return source.id === selected?.id;
    });

    const appSupported = windows && Boolean(appAudioPath());

    return choices.map(source => {
      return {
        id: source.id,
        appSupported,
        name: source.name.trim() || source.id,
        displayId: source.display_id,
        image: source.thumbnail.isEmpty() ? "" : source.thumbnail.toDataURL()
      };
    });
  });
  web.ipc.handle("recorder:select", (event, id: string) => {
    if (event.senderFrame !== web.mainFrame) {
      throw new Error("无效的录制来源请求。");
    }

    probe.clear();
    selected = choices.find(source => {
      return source.id === id;
    });

    if(id && !selected) {
      throw new Error("录制来源已失效，请刷新后重新选择。");
    }
  });
  web.session.setDisplayMediaRequestHandler((request, done) => {
    if(request.frame !== web.mainFrame) {
      done({});

      return;
    }

    const source = selected ?? (request.audioRequested ? probe.take() : undefined);

    if (!source) {
      done({});

      return;
    }

    done({
      video: source,
      ...request.audioRequested && {
        audio: "loopback" as const
      }
    });
  });

  return {
    current: () => {
      return selected;
    },
    async bounds(id:string, region?:IBox) {
      if(id.startsWith("window:")) {
        return windowBox(id);
      }

      const source = choices.find(item => {
        return item.id === id;
      });

      const displays = screen.getAllDisplays();

      const target = displays.find(display => {
        return String(display.id) === source?.display_id;
      }) ?? (displays.length === 1 ? displays[0] : undefined);

      return target ? crop(target.bounds, region) : undefined;
    },
    clear: () => {
      probe.clear();
      selected = undefined;
    }
  };
}
