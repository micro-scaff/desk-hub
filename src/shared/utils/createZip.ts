/**
 * 按输入顺序分段写入已压缩的图片和 PDF，最终按现有保存接口交付一个字节数组。
 */
interface IArchive {
  add: (name: string, bytes: Uint8Array) => Promise<void>;
  finish: () => Promise<Uint8Array>;
}

/**
 * 分段计算 ZIP 校验值，避免保存前同步遍历全部文件。兼容没有 scheduler.yield 的 Electron 22。
 * @param signal 导出任务的取消信号。
 * @returns 逐个等待写入并在完成后合并一次的无压缩 ZIP。
 */
export default async function createZip(signal?: AbortSignal): Promise<IArchive> {
  signal?.throwIfAborted();
  const {
    Zip, ZipPassThrough
  } = await import("fflate");

  const blocks: Blob[] = [];

  const parts: BlobPart[] = [];

  let size = 0;

  let pending = 0;

  // Blob 快照只持有写入的区间，不让源文件的整个底层缓冲区常驻渲染进程。
  const archive = new Zip((error, chunk, final) => {
    if (error) {
      throw error;
    }

    // 小块直接复制，较大视图交给 Blob 快照；调用方写完一项即可复用其缓冲区。
    parts.push(chunk.byteLength < 1024 ? new Uint8Array(chunk) : new Blob([
      chunk
    ]));
    pending += chunk.byteLength;
    size += chunk.byteLength;

    if (pending >= 1024 * 1024 || final) {
      blocks.push(new Blob(parts));
      parts.length = 0;
      pending = 0;
    }
  });

  let elapsed = 0;

  return {

    /**
     * 按块写入单个文件，耗时较长时让出主线程以响应用户操作。
     * @param name 压缩包内的文件名。
     * @param bytes 已编码的文件数据。
     * @returns {Promise<void>} 文件写入完毕后完成。
     */
    async add(name, bytes) {
      signal?.throwIfAborted();
      const entry = new ZipPassThrough(name);

      archive.add(entry);
      let offset = 0;

      do {
        const started = performance.now();

        const end = Math.min(offset + 512 * 1024, bytes.byteLength);

        entry.push(bytes.subarray(offset, end), end === bytes.byteLength);
        offset = end;
        elapsed += performance.now() - started;

        if (elapsed >= 8) {
          // eslint-disable-next-line no-await-in-loop -- 分段交还事件循环，取消后不继续计算校验值。
          await new Promise<void>(resolve => {
            setTimeout(resolve, 0);
          });
          signal?.throwIfAborted();
          elapsed = 0;
        }
      } while (offset < bytes.byteLength);
    },

    /**
     * 写入中央目录，逐块回填并释放已合并的分段。
     * @returns 可直接传给保存接口的 ZIP 字节。
     */
    async finish() {
      signal?.throwIfAborted();
      archive.end();
      const result = new Uint8Array(size);

      let offset = size;

      // 从尾部取出分段，避免数组反复前移或同时保留所有分段的字节副本。
      let block = blocks.pop();

      while (block) {

        // eslint-disable-next-line no-await-in-loop -- 同时只把一个分段读回 JS。
        const data = await block.arrayBuffer();

        signal?.throwIfAborted();
        offset -= data.byteLength;
        result.set(new Uint8Array(data), offset);
        block = blocks.pop();
      }

      return result;
    }
  };
}
