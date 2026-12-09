import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import path from "node:path";
import type { ItemEmbedding, MatchableListing } from "../../../shared/types/Matching";
import {textInput} from "./textEmbedding";
import {imageInput} from "./imageEmbedding";

export interface EmbeddingProvider { encode(items: MatchableListing[]): Promise<ItemEmbedding[]>; }
const root = fileURLToPath(new URL("../../../", import.meta.url));
export class LocalEmbeddingClient implements EmbeddingProvider {
  private child?: ChildProcessWithoutNullStreams;
  private ready?: Promise<void>;
  private sequence = 0;
  private pending = new Map<number, { resolve: (items: ItemEmbedding[]) => void; reject: (e: Error) => void; timer: NodeJS.Timeout }>();
  loadSeconds = 0;
  constructor(private options: { python?: string; imageRoot?: string; timeoutMs?: number } = {}) {}

  private start() {
    if (this.ready) return this.ready;
    this.ready = new Promise<void>((resolve, reject) => {
      const python = this.options.python ?? process.env.MATCH_PYTHON ?? path.join(root, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
      const child = spawn(python, ["-u", path.join(root, "backend/python/embedding_worker.py")], {
        cwd: root, windowsHide: true, stdio: "pipe",
        env: { ...process.env, MATCH_IMAGE_ROOT: this.options.imageRoot ?? process.env.MATCH_IMAGE_ROOT ?? path.join(root, "public") },
      });
      this.child = child;
      const startupTimer = setTimeout(() => { child.kill(); reject(new Error("Model startup timed out")); }, this.options.timeoutMs ?? 120000);
      const fail = () => {
        clearTimeout(startupTimer);
        const error = new Error("Local embedding worker unavailable. Check Python dependencies and cached model weights.");
        reject(error);
        for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(error); }
        this.pending.clear();
        if (this.child === child) { this.child = undefined; this.ready = undefined; }
      };
      child.on("error", fail);
      child.on("exit", fail);
      child.stdin.on("error", fail);
      child.stderr.on("data", (data: Buffer) => process.stderr.write(data));
      createInterface({ input: child.stdout }).on("line", (line) => {
        try {
          const msg = JSON.parse(line);
          if (msg.ready) { clearTimeout(startupTimer); this.loadSeconds = msg.loadSeconds; resolve(); return; }
          const p = this.pending.get(msg.id);
          if (!p) return;
          clearTimeout(p.timer); this.pending.delete(msg.id);
          if (msg.error || !Array.isArray(msg.items)) p.reject(new Error("Local model could not encode the request"));
          else p.resolve(msg.items);
        } catch { child.kill(); }
      });
    });
    return this.ready;
  }

  async encode(items: MatchableListing[]) {
    await this.start();
    if (!this.child) throw new Error("Embedding worker stopped");
    if (this.pending.size >= 8) throw new Error("Matching is busy; please retry shortly");
    const id = ++this.sequence;
    const payload = items.map((x) => ({ id: x.id, text: textInput(x), image: imageInput(x) }));
    return new Promise<ItemEmbedding[]>((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error("Matching timed out")); this.close(); }, this.options.timeoutMs ?? 120000);
      this.pending.set(id, { resolve, reject, timer });
      this.child!.stdin.write(JSON.stringify({ id, items: payload }) + "\n", (err) => {
        if (err) { clearTimeout(timer); this.pending.delete(id); reject(err); }
      });
    });
  }
  close() { this.child?.kill(); }
}
