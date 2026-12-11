// core 协议分帧读取器：每帧一个 JSON 对象 + LF（可选 CR 剥离）。
// 禁止使用 readline（会按 U+2028/U+2029 分帧，见 docs/protocols/core-protocol.md）。
// host 侧的 apps/host/src/records.mjs 与本文件同源同测试向量，改动必须两处同步。
export function createFrameReader(stream, onFrame) {
  let buffer = Buffer.alloc(0);
  const handleChunk = (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    let index;
    while ((index = buffer.indexOf(0x0a)) !== -1) {
      const line = buffer.subarray(0, index);
      buffer = buffer.subarray(index + 1);
      const text = line.toString("utf8").replace(/\r$/, "");
      if (text.trim() === "") continue;
      let frame = null;
      try {
        frame = JSON.parse(text);
      } catch (error) {
        onFrame(null, error);
        continue;
      }
      onFrame(frame);
    }
  };
  stream.on("data", handleChunk);
  return {
    end() {
      if (buffer.length > 0) {
        const text = buffer.toString("utf8").replace(/\r$/, "");
        buffer = Buffer.alloc(0);
        if (text.trim() !== "") {
          try {
            onFrame(JSON.parse(text));
          } catch (error) {
            onFrame(null, error);
          }
        }
      }
    },
  };
}
