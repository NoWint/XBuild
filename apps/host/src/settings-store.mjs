import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";

// 设置与凭据的本地存储：原子写（临时文件 + rename），避免部分写入损坏（spec §7）。
export function createSettingsStore(dataRoot) {
  const file = path.join(dataRoot, "settings", "settings.json");
  let cache = null;
  const load = () => {
    if (cache) return cache;
    try {
      cache = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {
      cache = {};
    }
    return cache;
  };
  return {
    /** 同步读（core-manager 拉起 core 时注入 env 用） */
    readSync() {
      return load();
    },
    async read() {
      return load();
    },
    async write(next) {
      cache = next;
      await fsp.mkdir(path.dirname(file), { recursive: true });
      const tmp = `${file}.tmp`;
      await fsp.writeFile(tmp, JSON.stringify(next, null, 2) + "\n");
      await fsp.rename(tmp, file);
    },
  };
}
