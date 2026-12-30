/** 从锁定版本提取模型读写、骨骼求值和动作接口，应用构建无需访问网络。 */
import {
  build
} from "esbuild";

import {
  execFileSync
} from "node:child_process";
import {
  readFileSync,
  writeFileSync
} from "node:fs";
import {
  resolve
} from "node:path";

const root = resolve(process.argv[2]);

const dir = "vendor/mochi2d";

const {
  gitHead: revision, repository
} = JSON.parse(readFileSync(`${dir}/package.json`, "utf8"));

const git = (...args) => {
  return execFileSync("git", [
    "-C",
    root,
    ...args
  ], {
    encoding: "utf8"
  }).trim();
};

if (git("rev-parse", "HEAD") !== revision || git("status", "--porcelain")) {
  throw new Error(`需要干净的 Mochi2D 源码，版本 ${revision}`);
}

const license = readFileSync(resolve(root, "LICENSE"), "utf8");

const notices = readFileSync(resolve(root, "THIRD_PARTY_NOTICES.md"), "utf8");

writeFileSync(`${dir}/LICENSE.txt`, `${license}\n${notices.slice(notices.indexOf("## musl"))}`);

await build({
  stdin: {
    contents: `
      export {loadMoc} from "./core/moc/model";
      export {readMoc, writeMoc} from "./core/moc/io";
      export {validateMoc} from "./core/moc/validate";
      export {ModelInstance} from "./core/eval/instance";
      export {parseMotion, evaluateCurve} from "./anim/motion";
      export {parsePhysics, writePhysics, PhysicsRig} from "./anim/physics";
      export {parseExpression} from "./anim/expression";
      export {AnimationValues} from "./anim/values";
    `,
    resolveDir: resolve(root, "src")
  },
  absWorkingDir: root,
  outfile: resolve(dir, "core.mjs"),
  target: "chrome108",
  bundle: true,
  format: "esm",
  banner: {
    js: `/*! Mochi2D MIT · ${repository}/tree/${revision} · see LICENSE.txt */`
  }
});
