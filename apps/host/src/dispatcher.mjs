// desktop action 分发器：M1 只注册对话闭环动作；未注册一律显式 NOT_IMPLEMENTED（spec §7）。
// 约定：handler 返回值即 result；抛出的错误携带 code 时原样分类，否则 INTERNAL。
export function createDispatcher({ handlers, log = () => {} }) {
  return {
    async call(action, params, ctx) {
      const handler = handlers[action];
      if (!handler) {
        log(`[host] NOT_IMPLEMENTED action: ${action}`);
        return { ok: false, error: { code: "NOT_IMPLEMENTED", message: action } };
      }
      try {
        const result = await handler(params ?? {}, ctx ?? {});
        return { ok: true, result };
      } catch (error) {
        return {
          ok: false,
          error: { code: error?.code ?? "INTERNAL", message: String(error?.message ?? error) },
        };
      }
    },
  };
}
