// window.desktop 的 Tauri 实现入口：与 OCD electron/preload.cjs 的 API 形状逐一对应。
// Task 4 将把 call/onEvent/terminal 接到 host 的 WebSocket；当前为占位，保证渲染层可构建。
const notReady = async () => {
  throw new Error("desktop bridge not connected yet");
};
window.desktop = {
  call: notReady,
  getDefaultBrowserName: () => Promise.resolve(null),
  appearance: null, // 无同步首帧桥；渲染层按 media-query 兜底（OCD preload 即此约定）
  setFileEditDirty: () => {},
  onFileAutosaveFlush: () => () => {},
  pathForFile: () => "",
  mediaUrl: () => null,
  onEvent: () => () => {},
  terminal: { call: notReady, write: () => {}, onEvent: () => () => {} },
};
window.desktopBootFeatures = { chatIn3p: { status: "supported" } };
