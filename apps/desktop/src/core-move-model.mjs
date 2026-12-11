// REMOVED FEATURE SHIM — XBuild 是单 core（Pi）原生前端，core 之间移动会话的功能已删除。
// 本文件仅为让 main.jsx 在 UI 层清理（Task 9）之前保持可构建；调用点应与本文件一起删除。
export function newMove() { return null; }
export async function runCoreMove() { return null; }
export function takePendingMove() { return null; }
export function moveTargets() { return []; }
export function moveStatusText() { return ""; }
