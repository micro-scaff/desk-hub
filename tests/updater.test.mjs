import assert from "node:assert/strict";
import test from "node:test";

import fetchLatest from "@/app/main/updater/fetchLatest";

const base = "https://github.com/micro-scaff/desk-hub/releases";

const latestPage = `${base}/latest`;

const tag = `${base}/tag/build-999-abcdef0`;

const api = "https://api.github.com/repos/micro-scaff/desk-hub/releases/latest";

const proxyApi = `https://gh-proxy.com/${api}`;

test("两种直连方式均失败后才通过代理检查更新，下载入口固定为本项目的代理发布页", async () => {
  const requests = [];

  const info = await fetchLatest("1.0.9", async (url, accept) => {
    requests.push({
      url,
      accept
    });

    if (url !== proxyApi) {
      throw new Error("直连超时");
    }

    return JSON.stringify({
      name: "DeskHub 1.0.10",
      "html_url": "https://example.org/other"
    });
  });

  assert.deepEqual(requests, [
    {
      url: latestPage,
      accept: "text/html"
    },
    {
      url: api,
      accept: "application/vnd.github+json"
    },
    {
      url: proxyApi,
      accept: "application/vnd.github+json"
    }
  ]);
  assert.deepEqual(info, {
    current: "1.0.9",
    latest: "1.0.10",
    proxyHost: "gh-proxy.com",
    url: `https://gh-proxy.com/#${base}`
  });
});

test("通过代理确认已是最新版本时仍标记代理来源", async () => {
  const info = await fetchLatest("1.0.10", async url => {
    return url === proxyApi ? JSON.stringify({
      name: "1.0.10"
    }) : "{}";
  });

  assert.equal(info.latest, null);
  assert.equal(info.proxyHost, "gh-proxy.com");
});

test("按官网 Latest 标签匹配订阅条目，忽略列表首条未标为最新的公开构建", async () => {
  const requests = [];

  const feed = async address => {
    requests.push(address);

    return address === latestPage ? tag : `<feed>
      <entry><link href="${base}/tag/build-1000-12345678"/><title>1.0.11</title></entry>
      <entry><link href="${tag}"/><title type="text">DeskHub 1.0.10</title></entry></feed>`;
  };

  assert.deepEqual(await fetchLatest("1.0.9", feed), {
    current: "1.0.9",
    latest: "1.0.10",
    url: tag
  });
  assert.deepEqual(requests, [
    latestPage,
    `${base}.atom`
  ]);

  const same = await fetchLatest("1.0.10", feed);

  const older = await fetchLatest("1.1.0", feed);

  assert.equal(same.latest, null);
  assert.equal(older.latest, null);
});

test("发布页不可达而官方接口可用时，只在有新版时提示下载代理", async () => {
  const requests = [];

  const request = async url => {
    requests.push(url);

    if (url === latestPage) {
      throw new Error("官网超时");
    }

    return JSON.stringify({
      name: "1.0.10",
      "html_url": tag
    });
  };

  assert.deepEqual(await fetchLatest("1.0.9", request), {
    current: "1.0.9",
    latest: "1.0.10",
    downloadProxyHost: "gh-proxy.com",
    url: `https://gh-proxy.com/#${base}`
  });
  assert.deepEqual(await fetchLatest("1.0.10", request), {
    current: "1.0.10",
    latest: null,
    url: tag
  });
  assert.deepEqual(requests, [
    latestPage,
    api,
    latestPage,
    api
  ]);
});

test("订阅源无效时直连官方 API，成功后不请求代理并限制发布链接", async () => {
  const requests = [];

  const info = await fetchLatest("1.0.0", async url => {
    requests.push(url);

    if (url === latestPage) {
      return tag;
    }

    return url.endsWith(".atom") ? `<feed><entry><link href="${base}/tag/other"/><title>9.9.9</title></entry></feed>` : JSON.stringify({
      name: "DeskHub 2.0.0",
      "html_url": "https://example.org/other"
    });
  });

  assert.deepEqual(requests, [
    latestPage,
    `${base}.atom`,
    api
  ]);
  assert.equal(info.proxyHost, undefined);
  assert.equal(info.latest, "2.0.0");
  assert.equal(info.url, `${base}/latest`);
});

test("直连和代理均未返回有效版本时报告检查失败", async () => {
  await assert.rejects(fetchLatest("1.0.0", async () => {
    return "{}";
  }), /版本/);
});

test("官网跳转仅允许本仓库的发布标签，异常跳转不会被跟随", async () => {
  const requests = [];

  const result = await fetchLatest("1.0.0", async url => {
    requests.push(url);

    return url === latestPage ? "https://example.org/other" : JSON.stringify({
      name: "1.0.0",
      "html_url": `${base}/tag/..`
    });
  });

  assert.deepEqual(requests, [
    latestPage,
    api
  ]);
  assert.equal(result.url, latestPage);
});

test("订阅标题带测试版后缀时回退官方接口，官方接口与代理都拒绝草稿和预发布", async () => {
  const invalid = [
    {
      draft: true
    },
    {
      prerelease: true
    },
    {
      name: "2.0.0-beta"
    }
  ];

  await Promise.all(invalid.map(async state => {
    const requests = [];

    await assert.rejects(fetchLatest("1.0.0", async url => {
      requests.push(url);

      if (url === latestPage) {
        return tag;
      }

      if (url.endsWith(".atom")) {
        return `<entry><link href="${tag}"/><title>2.0.0-rc.1</title></entry>`;
      }

      return JSON.stringify({
        name: "2.0.0",
        ...state
      });
    }), /版本/);
    assert.deepEqual(requests, [
      latestPage,
      `${base}.atom`,
      api,
      proxyApi
    ]);
  }));
});
