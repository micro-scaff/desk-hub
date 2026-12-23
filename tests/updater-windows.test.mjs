import assert from "node:assert/strict";
import {
  createHash,
  generateKeyPairSync,
  sign
} from "node:crypto";
import test from "node:test";

import fetchLatest from "@/app/main/updater/fetchLatest";
import windowsAsset from "@/app/main/updater/windowsAsset";

const base = "https://github.com/micro-scaff/desk-hub/releases";

const tag = "build-27-a1b2c3d4";

const digest = createHash("sha256").update("DeskHub").digest("hex");

function asset(system) {
  const name = `DeskHub-1.2.3-Windows-${system}.exe`;

  return {
    name,
    state: "uploaded",
    size: 7,
    digest: `sha256:${digest}`,
    "browser_download_url": `${base}/download/${tag}/${name}`
  };
}

const regular = asset("10-11");

const legacy = asset("7-SP1");

const release = {
  name: "1.2.3",
  "tag_name": tag,
  "html_url": `${base}/tag/${tag}`,
  body: "增加后台下载",
  draft: false,
  prerelease: false,
  assets: [
    legacy,
    regular
  ]
};

const modern = "10.0.26100";

test("Windows 11 和 10 共用常规包，Win7 SP1 仅匹配兼容包，不向其他系统推送安装", () => {
  assert.equal(windowsAsset(release, false, modern).name, regular.name);
  assert.equal(windowsAsset(release, false, "10.0.19045").name, regular.name);
  assert.equal(windowsAsset(release, false, "6.1.7601").name, legacy.name);

  for (const system of [
    "6.1.7600",
    "6.1.76010",
    "6.3.9600",
    "24.5.0"
  ]) {
    assert.equal(windowsAsset(release, false, system), undefined);
  }
});

test("拒绝无摘要、越界长度、错误系统、非正式版和非本仓库附件", () => {
  for (const invalid of [
    {
      digest: null
    },
    {
      size: -1
    },
    {
      size: 2 ** 31
    },
    {
      state: "new"
    },
    {
      "browser_download_url": `${regular.browser_download_url}?url=bad`
    },
    legacy
  ]) {
    assert.equal(windowsAsset({
      ...release,
      assets: [
        {
          ...regular,
          ...invalid
        }
      ]
    }, false, modern), undefined);
  }

  for (const invalid of [
    {
      draft: true
    },
    {
      prerelease: true
    },
    {
      "tag_name": "../installer"
    },
    {
      "html_url": "https://example.com/"
    }
  ]) {
    assert.equal(windowsAsset({
      ...release,
      ...invalid
    }, false, modern), undefined);
  }
});

test("签名绑定发布标签、安装包名、长度与摘要，代理不可自行指定更新", () => {
  const {
    privateKey,
    publicKey
  } = generateKeyPairSync("ed25519");

  const der = publicKey.export({
    format: "der",
    type: "spki"
  });

  // eslint-disable-next-line unicorn/prefer-uint8array-base64 -- Node 24 不提供 Uint8Array.toBase64。
  const key = der.toString("base64");

  // eslint-disable-next-line unicorn/prefer-uint8array-base64 -- 与发布脚本中的 Base64 编码一致。
  const signature = sign(null, Buffer.from(`${tag}\n${regular.name}\n7\n${digest}`), privateKey).toString("base64");

  const signed = {
    ...release,
    body: `${release.body}\n<!-- ${regular.name} ${signature} -->`
  };

  assert.equal(windowsAsset(signed, true, modern), undefined);
  assert.equal(windowsAsset(release, false, modern, key), undefined);
  assert.equal(windowsAsset(signed, false, modern, key).notes, release.body);
  assert.equal(windowsAsset(signed, true, modern, key).notes, "");
  assert.equal(windowsAsset(signed, true, modern, key).sha256, digest);
  assert.equal(windowsAsset(signed, true, "6.1.7601", key), undefined);
  assert.equal(windowsAsset({
    ...signed,
    assets: [
      {
        ...regular,
        size: 8
      }
    ]
  }, false, modern, key), undefined);
});

test("订阅源发现新版后仅接收同一发行版的附件，元数据失败仍可手动下载", async () => {
  await Promise.all([
    release,
    {
      ...release,
      "html_url": `${base}/tag/build-42-abcd1234`
    },
    null
  ].map(async metadata => {
    let selected;

    const info = await fetchLatest("1.0.0", async url => {
      if (url.endsWith(".atom")) {
        return `<entry><link href="${release.html_url}"/><title>1.2.3</title></entry>`;
      }

      return url === `${base}/latest` ? release.html_url : JSON.stringify(metadata);
    }, (data, viaProxy) => {
      selected = windowsAsset(data, viaProxy, modern);
    });

    assert.equal(info.latest, "1.2.3");
    assert.equal(info.url, release.html_url);
    assert.equal(selected?.name, metadata === release ? regular.name : undefined);
  }));
});
