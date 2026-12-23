import assert from "node:assert/strict";
import {
  createHash
} from "node:crypto";
import fs from "node:fs";
import https from "node:https";
import {
  syncBuiltinESMExports
} from "node:module";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";
import {
  PassThrough
} from "node:stream";
import test from "node:test";

import downloadInstaller from "@/app/main/updater/downloadInstaller";

const asset = {
  url: "https://github.com/micro-scaff/desk-hub/releases/download/build-007-01234567/DeskHub-1.2.3-Windows-10-11.exe",
  size: 8,
  sha256: createHash("sha256").update("Desk Hub").digest("hex")
};

const cdn = "https://release-assets.githubusercontent.com/download?signed=1";

const verificationFailed = {
  code: "VERIFICATION_FAILED"
};

function setup(t, responses) {
  const directory = fs.mkdtempSync(join(tmpdir(), "桌面 更新-"));

  const file = join(directory, "download.part");

  const urls = [];

  const progress = [];

  const controller = new AbortController();

  const get = t.mock.method(https, "get", (url, options) => {
    urls.push(url);
    assert.equal(options.signal, controller.signal);

    const request = new PassThrough();

    request.setTimeout = (ms, callback) => {
      assert.equal(ms, 30_000);
      request.on("timeout", callback);
    };

    const {
      status = 200, headers = {}, body, onRequest
    } = responses.shift();

    queueMicrotask(() => {
      if (onRequest) {
        onRequest(request);

        return;
      }

      const response = new PassThrough();

      response.statusCode = status;
      response.headers = headers;
      request.emit("response", response);

      if (typeof body === "function") {
        body(response);
      } else {
        response.end(body);
      }
    });

    return request;
  });

  syncBuiltinESMExports();
  t.after(() => {
    get.mock.restore();
    syncBuiltinESMExports();
    fs.rmSync(directory, {
      recursive: true,
      force: true
    });
  });

  return {
    file,
    progress,
    urls,
    start: (metadata = asset, onProgress = value => {
      progress.push(value);
    }) => {
      return downloadInstaller(metadata, file, onProgress, controller.signal);
    },
    controller
  };
}

test("安装包跟随官方 CDN 跳转，按字节流报告进度，校验通过才达到 100%", async t => {
  const {
    file, urls, start, progress
  } = setup(t, [
    {
      status: 302,
      headers: {
        location: cdn
      }
    },
    {
      headers: {
        "content-length": "8"
      },
      body(stream) {
        stream.write("Desk");
        setImmediate(() => {
          stream.end(" Hub");
        });
      }
    }
  ]);

  await start();
  assert.deepEqual(urls, [
    asset.url,
    cdn
  ]);
  assert.deepEqual(progress, [
    50,
    99,
    100
  ]);
  assert.equal(fs.readFileSync(file, "utf8"), "Desk Hub");
});

test("直连超时后使用固定代理，代理提供的等长错误文件被删除", async t => {
  const {
    file, start, urls, progress
  } = setup(t, [
    {
      onRequest(request) {
        request.emit("timeout");
      }
    },
    {
      body: "Bad file"
    }
  ]);

  await assert.rejects(start(), verificationFailed);
  assert.deepEqual(urls, [
    asset.url,
    `https://gh-proxy.com/${asset.url}`
  ]);
  assert.equal(progress.includes(100), false);
  assert.equal(fs.existsSync(file), false);
});

const invalid = {
  "拒绝非 HTTPS 跳转": {
    status: 307,
    headers: {
      location: cdn.replace("https:", "http:")
    }
  },
  "拒绝伪造域名": {
    status: 301,
    headers: {
      location: "https://github.com.example.org/setup"
    }
  },
  "拒绝带凭证的地址": {
    status: 302,
    headers: {
      location: "https://foo@github.com/setup"
    }
  },
  "拒绝错误的响应长度": {
    headers: {
      "content-length": "9"
    }
  },
  "拒绝传输中超限": {
    body: "More than 8 bytes"
  },
  "拒绝不完整的安装包": {
    body: "Desk"
  }
};

for (const [
  name,
  response
] of Object.entries(invalid)) {
  test(`下载更新${name}，清理残留且不重试`, async t => {
    const {
      file, urls, start
    } = setup(t, [
      response
    ]);

    await assert.rejects(start(), verificationFailed);
    assert.deepEqual(urls, [
      asset.url
    ]);
    assert.equal(fs.existsSync(file), false);
  });
}

test("取消流式传输时销毁请求，清理下载中的临时文件", async t => {
  const {
    file, start, controller
  } = setup(t, [
    {
      body(stream) {
        stream.write("Desk");
      }
    }
  ]);

  await assert.rejects(start(asset, () => {
    controller.abort();
  }), {
    name: "AbortError"
  });
  assert.equal(fs.existsSync(file), false);
});

test("拒绝非法元数据和重用旧路径，保留已有文件", async t => {
  const {
    file, start, urls
  } = setup(t, []);

  await assert.rejects(start({
    ...asset,
    size: -1
  }), verificationFailed);
  await assert.rejects(start({
    ...asset,
    url: "https://example.org/fake.exe"
  }), verificationFailed);

  fs.writeFileSync(file, "旧文件");
  await assert.rejects(start(), {
    code: "EEXIST"
  });

  assert.equal(fs.readFileSync(file, "utf8"), "旧文件");
  assert.deepEqual(urls, []);
});
