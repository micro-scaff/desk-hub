/**
 * 验证录制重置的删除范围、路径保护和占用后重试行为。
 */
import assert from "node:assert/strict";
import {
  randomUUID
} from "node:crypto";
import fs, {
  lstat,
  mkdir,
  readFile,
  readdir,
  rename,
  rmdir,
  symlink,
  writeFile
} from "node:fs/promises";
import {
  syncBuiltinESMExports
} from "node:module";
import {
  join,
  sep
} from "node:path";
import test from "node:test";

import clearRecordings from "@/modules/screen-recorder/main/media/clearRecordings";
import recordingStore from "@/modules/screen-recorder/main/media/recordingStore";
import scratch from "@/modules/screen-recorder/main/media/scratch";

/**
 * 通过录制服务创建真实索引，按索引中记录的时间名称定位空素材目录。
 * @param root 私有索引目录。
 * @param directory 素材保存位置。
 * @returns 录制编号、项目目录、索引和视频路径。
 */
async function create(root, directory) {
  const {
    methods
  } = recordingStore(root, () => {
    return directory;
  });

  const id = await methods.begin(false);

  const index = join(root, `${id}.json`);

  const {
    fileStem
  } = JSON.parse(await readFile(index, "utf8"));

  const folder = join(directory, fileStem);

  return {
    id,
    folder,
    index,
    video: join(folder, "video.webm")
  };
}

test("重置只删除各录制位置中已登记的轨道、修复备份和未完成的封装文件", async () => {
  await scratch(async dir => {
    const root = join(dir, "index");

    await clearRecordings(root);
    const first = await create(root, join(dir, "之前的位置"));

    const second = await create(root, join(dir, "当前位置"));

    await create(root, join(dir, "空项目"));

    const missing = await create(root, join(dir, "已移走"));

    await rmdir(missing.folder);
    await mkdir(join(second.folder, "mic.webm"));
    await Promise.all([
      first.video,
      `${first.video}.backup`,
      `${first.video}-${randomUUID()}.webm`,
      join(first.folder, "system.webm"),
      join(first.folder, "mic.webm"),
      second.video,
      join(second.folder, "导出.webm"),
      join(second.folder, "video.webm-test.webm"),
      join(dir, "之前的位置", "video.webm"),
      join(root, "settings.json")
    ].map(path => {
      return writeFile(path, "内容");
    }));
    const indexes = await readdir(root);

    await clearRecordings(root);
    await clearRecordings(root);
    assert.deepEqual(await readdir(root), indexes);
    assert.deepEqual(await readdir(join(dir, "之前的位置")), [
      "video.webm"
    ]);
    assert.deepEqual(await readdir(join(dir, "空项目")), []);
    assert.deepEqual(new Set(await readdir(second.folder)), new Set([
      "mic.webm",
      "video.webm-test.webm",
      "导出.webm"
    ]));
  });
});

/**
 * 模拟被占用的轨道，验证清理会报告失败并在重试前解除占用。
 * @param t 当前测试上下文。
 * @param root 私有索引目录。
 * @returns {Promise<void>} 占用错误验证完成并恢复删除操作。
 */
async function assertBusy(t, root) {
  const blocked = t.mock.method(fs, "unlink", () => {
    throw Object.assign(new Error("轨道被占用"), {
      code: "EBUSY"
    });
  });

  syncBuiltinESMExports();

  try {
    await assert.rejects(clearRecordings(root), {
      code: "EBUSY"
    });
  } finally {
    blocked.mock.restore();
    syncBuiltinESMExports();
  }
}

test("Windows 短路径展开后仍能报告轨道占用并按原索引重试清理", async t => {
  await scratch(async temp => {
    const dir = await fs.realpath(temp);

    const full = join(dir, "runneradmin");

    const short = join(dir, "RUNNER~9");

    const root = join(short, "index");

    await mkdir(full);
    await symlink(full, short, "junction");
    const item = await create(root, join(short, "录制"));

    await writeFile(item.video, "录制");

    // 借助目录联接让系统展开路径，仅模拟短名本身与长名具有相同的普通目录属性。
    t.mock.property(process, "platform", "win32");
    const inspect = fs.lstat;

    const alias = t.mock.method(fs, "lstat", (path, options) => {
      return inspect(path === short ? full : path, options);
    });

    syncBuiltinESMExports();

    try {
      await assertBusy(t, root);
      await clearRecordings(root);
    } finally {
      alias.mock.restore();
      syncBuiltinESMExports();
    }

    await assert.rejects(lstat(item.folder), {
      code: "ENOENT"
    });
    const index = await lstat(item.index);

    assert.ok(index.isFile());
  });
});

test("Windows 父目录联接即使使用短名也不能用于读取索引或清理素材", async t => {
  await scratch(async temp => {
    const dir = await fs.realpath(temp);

    const full = join(dir, "runneradmin");

    const alias = join(dir, "RUNNER~9");

    const root = join(dir, "index");

    await mkdir(full);
    await symlink(full, alias, "junction");
    const first = await create(join(full, "index"), dir);

    const second = await create(root, join(alias, "录制"));

    await writeFile(first.video, "保留");
    await writeFile(second.video, "保留");
    t.mock.property(process, "platform", "win32");
    await clearRecordings(join(alias, "index"));
    await clearRecordings(root);
    assert.equal(await readFile(first.video, "utf8"), "保留");
    assert.equal(await readFile(second.video, "utf8"), "保留");
  });
});

test("损坏、编号不符、路径穿越或伪造的录制索引不能触发删除", async () => {
  await scratch(async dir => {
    const root = join(dir, "index");

    const item = await create(root, dir);

    const original = JSON.parse(await readFile(item.index, "utf8"));

    await writeFile(item.video, "保留");

    for (const invalid of [
      "{",
      "null",
      JSON.stringify({
        ...original,
        id: randomUUID()
      }),
      JSON.stringify({
        ...original,
        fileStem: `子目录${sep}..${sep}${original.fileStem}`
      }),
      JSON.stringify({
        ...original,
        directory: `${dir}${sep}子目录${sep}..`
      }),
      JSON.stringify({
        ...original,
        directory: "."
      }),
      JSON.stringify({
        id: item.id,
        directory: dir
      })
    ]) {
      // eslint-disable-next-line no-await-in-loop -- 对同一份索引依次模拟不同损坏情况。
      await writeFile(item.index, invalid);
      // eslint-disable-next-line no-await-in-loop -- 每次清理结束后才能替换索引。
      await clearRecordings(root);
    }

    assert.equal(await readFile(item.video, "utf8"), "保留");
  });
});

test("旧索引缺少时间名称或伪造为 UUID 时，重置不删除旧目录中的同名文件", async () => {
  await scratch(async dir => {
    const root = join(dir, "index");

    const item = await create(root, dir);

    const original = JSON.parse(await readFile(item.index, "utf8"));

    const old = join(dir, item.id);

    const video = join(old, "video.webm");

    await mkdir(old);
    await writeFile(video, "旧录制");
    await writeFile(item.video, "当前录制");
    await writeFile(item.index, JSON.stringify({
      ...original,
      fileStem: undefined
    }));
    await clearRecordings(root);
    await writeFile(item.index, JSON.stringify({
      ...original,
      fileStem: item.id
    }));
    await clearRecordings(root);
    assert.equal(await readFile(video, "utf8"), "旧录制");
    assert.equal(await readFile(item.video, "utf8"), "当前录制");
  });
});

test("录制目录移走后重新创建同名目录，重置不删除新目录中的同名轨道", async () => {
  await scratch(async dir => {
    const root = join(dir, "index");

    const item = await create(root, dir);

    const moved = join(dir, "另存");

    await writeFile(item.video, "原片");
    await rename(item.folder, moved);
    await mkdir(item.folder);
    await writeFile(item.video, "同名文件");
    await clearRecordings(root);
    assert.equal(await readFile(item.video, "utf8"), "同名文件");
    assert.equal(await readFile(join(moved, "video.webm"), "utf8"), "原片");
  });
});

test("不跟随录制索引、保存目录、项目目录或轨道的符号链接", {
  skip: process.platform === "win32"
}, async () => {
  await scratch(async dir => {
    const root = join(dir, "index");

    const item = await create(root, dir);

    const alias = join(dir, "alias");

    await writeFile(item.video, "保留");
    await symlink(root, alias);
    await clearRecordings(alias);
    const other = join(dir, "original");

    await rename(item.index, other);
    await symlink(other, item.index);
    const base = join(dir, "recordings");

    const parent = await create(root, base);

    await writeFile(parent.video, "保留");
    await rename(base, join(dir, "moved"));
    await symlink(join(dir, "moved"), base);
    const folder = await create(root, dir);

    await rmdir(folder.folder);
    await symlink(item.folder, folder.folder);
    const track = await create(root, dir);

    await symlink(item.video, track.video);
    await clearRecordings(root);
    assert.equal(await readFile(parent.video, "utf8"), "保留");
    assert.equal(await readFile(track.video, "utf8"), "保留");
    const link = await lstat(track.video);

    assert.ok(link.isSymbolicLink());
  });
});

test("轨道被占用时报告错误，解除占用后可用原索引重试", async t => {
  await scratch(async dir => {
    const root = join(dir, "index");

    const item = await create(root, dir);

    await writeFile(item.video, "录制");
    await assertBusy(t, root);
    await clearRecordings(root);
    const index = await lstat(item.index);

    assert.ok(index.isFile());
    await assert.rejects(lstat(item.folder), {
      code: "ENOENT"
    });
  });
});
