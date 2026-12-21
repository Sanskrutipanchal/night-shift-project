import {
  FileDurableRunStore,
  DurableRunController,
  DurableRunWorker,
  createOmega
} from "@future-agi/omega-core";

export type FileStoreArguments =
  ConstructorParameters<typeof FileDurableRunStore>;

export type ControllerOptions =
  ConstructorParameters<typeof DurableRunController>[0];

export type WorkerOptions =
  ConstructorParameters<typeof DurableRunWorker>[0];

export type OmegaFactory = typeof createOmega;
