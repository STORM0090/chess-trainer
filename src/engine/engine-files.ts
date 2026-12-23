/** The worker that runs the engine: our wrapper around the engine's own script. */
export { default as engineWorkerUrl } from './engine-worker.js?url&no-inline';

// Keep in sync with the file list in scripts/copy-engine.mjs. The .js file lies next to it.
const ENGINE_WASM = 'stockfish-19-lite-single.wasm';

/** Full address of the engine's .wasm file. The wrapper is told it as the name of its worker. */
export function engineWasmUrl(): string {
  return new URL(`${import.meta.env.BASE_URL}engine/${ENGINE_WASM}`, document.baseURI).href;
}
