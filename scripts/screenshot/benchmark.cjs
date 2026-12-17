/* 使用合成位图和隔离配置，测量创建浮层到画布就绪的时间，不读取桌面或剪贴板。 */
const {
  app, BrowserWindow, ipcMain, nativeImage, systemPreferences
} = require("electron");

const {
  fs, os, path
} = {
  fs: require("node:fs"),
  os: require("node:os"),
  path: require("node:path")
};

const {
  join, resolve
} = path;

const build = resolve(process.argv[2] ?? "out");

const root = fs.mkdtempSync(join(os.tmpdir(), "desk-hub-benchmark-"));

app.setPath("userData", root);
app.on("window-all-closed", event => {
  return event.preventDefault();
});
app.whenReady().then(async () => {
  const width = 3840;

  const height = 2160;

  const bytes = nativeImage.createFromBitmap(Buffer.alloc(width * height * 4, 255), {
    width,
    height
  }).toPNG();

  const timings = [];

  const memory = [];

  ipcMain.handle("settings:read", () => {
    return {
      appearance: {
        mode: "system",
        primaryColor: "#8050C7"
      },
      enabled: {
        screenshot: true
      }
    };
  });
  ipcMain.handle("capture:frame", () => {
    return {
      bytes,
      mime: "image/png",
      scrolling: false,
      canExtract: true
    };
  });

  for(let i = 0;i < 11;i++) {
    const start = performance.now();

    const win = new BrowserWindow({
      show: false,
      width: 1280,
      height: 720,
      transparent: i === 0,
      frame: false,
      webPreferences: {
        preload: join(build, "preload/index.js"),
        backgroundThrottling: false,
        sandbox: true,
        contextIsolation: true
      }
    });

    const ready = new Promise((resolveReady, reject) => {
      const timer = setTimeout(() => {
        return reject(new Error("截图浮层未就绪"));
      }, 15_000);

      ipcMain.once("capture:ready", () => {
        clearTimeout(timer);
        resolveReady();
      });
    });

    // eslint-disable-next-line no-await-in-loop -- 基准测量必须依次进行，避免窗口争用。
    await Promise.all([
      ready,
      win.loadFile(join(build, "renderer/index.html"), {
        query: {
          overlay: "1"
        }
      })
    ]);
    const elapsed = performance.now() - start;

    if(i > 0) {
      timings.push(Math.round(elapsed));
    }

    const pid = win.webContents.getOSProcessId();

    const rss = app.getAppMetrics().find(entry => {
      return entry.pid === pid;
    })?.memory.workingSetSize;

    if(rss) {
      memory.push(rss);
    }

    win.destroy();
  }

  const ordered = timings.toSorted((a, b) => {
    return a - b;
  });

  const peakMiB = Math.round(Math.max(...memory) / 1024);

  console.info(JSON.stringify({
    platform: process.platform,
    electron: process.versions.electron,
    arch: process.arch,
    permissions: process.platform === "darwin" ? {
      screen: systemPreferences.getMediaAccessStatus("screen"),
      accessibility: systemPreferences.isTrustedAccessibilityClient(false)
    } : undefined,
    ms: timings,
    p50: ordered[4],
    p95: ordered.at(-1),
    peakMiB
  }));
  app.exit();
}).catch(error => {
  console.error(error);app.exit(1);
});
