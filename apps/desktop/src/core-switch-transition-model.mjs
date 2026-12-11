// REMOVED FEATURE SHIM — core 切换过渡动画已随 core 切换功能一起删除。
// 本文件仅为让 main.jsx 在 UI 层清理（Task 9）之前保持可构建；调用点应与本文件一起删除。
export const CORE_SWITCH_MIN_ENTER_MS = 0;
export const CORE_SWITCH_EXIT_MS = 0;
export function saveCoreSwitchTransition() {}
export function clearCoreSwitchTransition() {}
export function takeCoreSwitchTransition() { return null; }
export function reloadDelayMs() { return 0; }
