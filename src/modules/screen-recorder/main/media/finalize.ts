import {
  lstat
} from "node:fs/promises";

import type {
  TTrack,
  IRecording
} from "../../types";
import recordingName from "../../utils/recordingName";
import trackPath from "./trackPath";
import sealTrack from "./sealTrack";
import type TEntry from "./TEntry";

const tracks: TTrack[] = [
  "video",
  "system",
  "mic"
];

async function regular(path: string): Promise<boolean> {
  try {
    const stat = await lstat(path);

    return stat.isFile();
  } catch {
    return false;
  }
}

/**
 * 校验现存轨道并按需重新封装，公开不含磁盘路径的编辑信息。
 * @param entry 私有索引记录。
 * @returns 预览和编辑所需的记录。
 */
export default async function finalize(entry: TEntry): Promise<IRecording> {
  const {
    id, directory, created, sealed
  } = entry;

  const path = trackPath(directory, id, "video");

  const info = await lstat(path);

  if (!info.isFile() || info.size === 0) {
    throw new Error("未录到有效内容。");
  }

  entry.urls = {
    video: `desk-record://media/${id}/video`
  };
  entry.size = 0;
  let duration = 0;

  await Promise.all(tracks.map(async track => {
    const file = trackPath(directory, id, track);

    if (await regular(file)) {
      if (!sealed) {
        const time = await sealTrack(file, entry.recovered);

        if (track === "video") {
          duration = time;
        }
      }

      const stat = await lstat(file);

      entry.size += stat.size;
      entry.urls[track] = `desk-record://media/${id}/${track}`;
    }
  }));
  entry.duration = duration || entry.duration || Math.max(0.1, (info.mtimeMs - created) / 1000);
  entry.sealed = true;
  const {
    directory: folder, sealed: done, ...record
  } = entry;

  record.name = recordingName(record.name ?? created);

  return record;
}
