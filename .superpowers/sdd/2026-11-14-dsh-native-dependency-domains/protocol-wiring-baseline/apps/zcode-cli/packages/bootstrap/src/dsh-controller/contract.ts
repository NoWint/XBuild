import type { DshCatalogStore, DshPackageStore } from "@zcode/adapters/dsh-plugins";
import type { DshDomain, DshDomainRunner, DshDomainStartOptions } from "@zcode/dsh-runtime";
import type { DshDispatch, DshEvent, DshResult, DshScope } from "@zcode/shared/dsh-compat";

export interface DshController {
  /** Management writes await persistence and native lifecycle; invoke returns the original receipt. */
  dispatch(input: DshDispatch, options?: { signal?: AbortSignal }): Promise<DshResult>;
  subscribe(listener: (event: DshEvent) => void): () => void;
  /** Closes admission, cancels leases and awaits every native domain exit. Idempotent. */
  shutdown(): Promise<void>;
}

export interface DshControllerOptions {
  packages: DshPackageStore;
  catalogs(scope: DshScope): DshCatalogStore;
  runtimeVersions: Readonly<Record<string, string>>;
  installationAnchor: string;
  startDomain(options: DshDomainStartOptions): Promise<DshDomain>;
  runner?: DshDomainRunner;
  /** Launcher-owned explicit values only, never inherited from the Host environment. */
  environment?: Readonly<Record<string, string>>;
}
