// REMOVED FEATURE SHIM — 多 core 设置文案已删除；XBuild 单 core（Pi）。
// 调用点（Settings 页的 core 归属）应在 UI 层清理（Task 9）时与本文件一起删除。
export function settingsCore() { return null; }
export function accountCore() { return null; }
export function accountGroupTitle() { return ""; }
export function coreConfigFile() { return null; }
export function coreMcpConfigFile() { return null; }
export function engineCopy() { return ""; }
export function engineMajor() { return ""; }
export function signOutConfirmText() { return ""; }
