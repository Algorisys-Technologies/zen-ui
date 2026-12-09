/**
 * How to start a binding's demo PREVIEW server (a built dist-demo) on a port —
 * `vite preview` for the vite demos, or the binding's own `previewServer` from
 * bindings.mjs (Angular, which `ng build` gives no preview for). Shared by the
 * DOM checks, so a new non-vite binding is wired in one place, not four.
 *
 *   const { cmd, args, cwd } = previewSpawn(binding, port);
 *   spawn(cmd, args, { cwd, stdio: "ignore", detached: true });
 */
import { join } from "node:path";

export const previewSpawn = (binding, port) => {
  const own = binding.previewServer?.(port);
  if (own) return { cmd: process.execPath, args: [own.bin, ...own.args], cwd: join(binding.dir, own.cwd ?? ".") };
  return {
    cmd: "npx",
    args: ["vite", "preview", "--config", "vite.config.demo.ts", "--port", String(port), "--strictPort"],
    cwd: binding.dir,
  };
};
