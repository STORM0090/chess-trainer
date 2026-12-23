// The worker the app starts instead of the engine's own file. It loads the engine into itself and
// reports what the engine keeps to itself: when the .wasm file cannot be loaded or compiled, the error
// ends as an unhandled rejection inside the worker, `worker.onerror` never fires, and the page would
// see only silence.
//
// Plain JavaScript, imported with `?url`: the dev server and the build both serve it as it is, as a
// classic script (the engine needs `importScripts`). The build puts a hash into its name, so it is in
// the precache like the rest of the app and never in the CacheFirst cache of `engine/`.
//
// The name of the worker is the address of the .wasm file; the script of the engine lies next to it.
// The engine would take that address from the "#..." of its own, but a worker whose script comes from
// a service worker loses that part. So the engine's only request is sent to the right address here.
// `onmessage` is left alone: the engine sets it.

(() => {
  const tell = (message) => self.postMessage(message);
  const text = (reason) =>
    String(reason instanceof Error ? `${reason.name}: ${reason.message}` : reason || 'unknown error').slice(0, 300);

  self.addEventListener('unhandledrejection', (event) => {
    event.preventDefault();
    tell({ engine: 'failed', cause: text(event.reason) });
  });
  self.addEventListener('error', (event) => {
    event.preventDefault();
    tell({ engine: 'failed', cause: text(event.error || event.message) });
  });

  const wasm = self.name;
  const load = self.fetch.bind(self);
  self.fetch = () => load(wasm);

  tell({ engine: 'wrapper' });
  try {
    importScripts(wasm.replace(/\.wasm$/, '.js'));
    tell({ engine: 'script' });
  } catch (error) {
    tell({ engine: 'failed', cause: text(error) });
  }
})();
