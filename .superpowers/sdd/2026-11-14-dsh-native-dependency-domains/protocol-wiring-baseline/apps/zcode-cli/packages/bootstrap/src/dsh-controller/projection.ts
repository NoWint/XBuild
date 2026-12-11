import type { DshPreparedRevision } from "@zcode/adapters/dsh-plugins";
import {
  dshJsonSchema, dshRevisionSummarySchema,
  type DshDiagnostic, type DshJson, type DshRevisionSummary, type DshScope,
} from "@zcode/shared/dsh-compat";

export class DshControllerError extends Error {
  constructor(readonly code: string, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "DshControllerError";
  }
}

export function scopeKey(scope: DshScope): string {
  return `${scope.workspaceIdentity?.trim() || scope.workspacePath}\0${scope.remoteSessionId ?? ""}`;
}

export function sameScope(left: DshScope, right: DshScope): boolean {
  return scopeKey(left) === scopeKey(right) && left.workspacePath === right.workspacePath;
}

export function revisionSummary(revision: DshPreparedRevision): DshRevisionSummary {
  return dshRevisionSummarySchema.parse({
    domainId: revision.domainId, revision: revision.revision, digest: revision.digest,
    packageName: revision.packageName, manifest: revision.manifest, source: revision.source,
    dependencyInventory: revision.dependencyInventory, createdAt: revision.createdAt,
    state: revision.state, ...(revision.grant ? { grant: revision.grant } : {}),
  });
}

export function jsonResult(value: unknown): DshJson {
  const encoded = JSON.stringify(value);
  if (encoded === undefined) throw new DshControllerError("DSH_PROTOCOL_INVALID", "Native result is not JSON");
  return dshJsonSchema.parse(JSON.parse(encoded));
}

export function diagnostic(error: unknown): DshDiagnostic {
  const code = error instanceof Error && "code" in error && typeof error.code === "string"
    ? error.code : "DSH_OPERATION_FAILED";
  const message = error instanceof Error ? error.message : "Native operation failed";
  // 第三方异常可能包含凭据；控制面只保留有界诊断，不转发堆栈或任意原始对象。
  const safe = message
    .replace(/((?:api[_-]?key|authorization|password|secret|token)\s*[:=]\s*)[^\s,;]+/gi, "$1[redacted]")
    .replace(/\b(?:sk|ghp|github_pat)-[A-Za-z0-9_-]{12,}\b/g, "[redacted]")
    .slice(0, 4096);
  return { code, message: safe };
}
