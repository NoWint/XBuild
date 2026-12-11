// REMOVED FEATURE SHIM — XBuild 是单 core（Pi）原生前端，侧栏 core 分组与切换已删除。
// 本文件仅为让 main.jsx 在 UI 层清理（Task 9）之前保持可构建；调用点应与本文件一起删除。
export function readSidebarCores() { return []; }
export function addSidebarCore() {}
export function removeSidebarCore() {}
export function readHideOtherCores() { return false; }
export function writeHideOtherCores() {}
export function filterOtherCoreSessions(sessions) { return sessions ?? []; }
export function sidebarCoreList() { return []; }
export function rememberCoreCatalog() {}
export function coreCatalog() { return {}; }
export function moveModelMenu() { return null; }
