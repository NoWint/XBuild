// TODO(core-manager): Task 7 实现真实的 core 拉起、握手与退避重启。
// 当前为显式占位：不假装 core 可用（request 一律 CORE_UNAVAILABLE）。
export async function startCoreManager() {
  return {
    request: async () => {
      throw Object.assign(new Error("core is not implemented yet"), { code: "CORE_UNAVAILABLE" });
    },
    notify: () => {},
    stop: () => {},
  };
}
