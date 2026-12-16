import type { MediaOperation } from "../../domain/media";

export type MediaOutput = {
  write(data: Uint8Array, offset: number): void;
};

export type MediaProcessingRequest = {
  inputs: readonly Blob[];
  output: MediaOutput;
  operation: MediaOperation;
  progress: () => void;
};

export type MediaProcessor = (request: MediaProcessingRequest) => Promise<void>;
