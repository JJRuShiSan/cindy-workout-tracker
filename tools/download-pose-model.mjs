#!/usr/bin/env node
/**
 * Self-hosts MediaPipe Pose Landmarker so the app works on gym Wi-Fi once loaded:
 *   public/models/pose_landmarker_lite.task   (model, downloaded from Google)
 *   public/models/wasm/*                      (runtime, copied from node_modules)
 *
 * Usage: npm run pose:model [-- --force]
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const modelsDir = join(root, "public", "models");
const wasmDir = join(modelsDir, "wasm");
const modelFile = join(modelsDir, "pose_landmarker_lite.task");
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task";
const force = process.argv.includes("--force");

mkdirSync(wasmDir, { recursive: true });

// 1. Runtime (WASM) files from the installed @mediapipe/tasks-vision version.
const sourceWasm = join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
if (!existsSync(sourceWasm)) {
  console.error("@mediapipe/tasks-vision is not installed. Run `npm install` first.");
  process.exit(1);
}
for (const file of readdirSync(sourceWasm)) copyFileSync(join(sourceWasm, file), join(wasmDir, file));
console.log(`Copied MediaPipe runtime → ${wasmDir}`);

// 2. Model file.
if (existsSync(modelFile) && !force) {
  console.log(`Model already present → ${modelFile} (use --force to re-download)`);
} else {
  // Runs on every deploy (prebuild): fail fast on a stalled connection, retry
  // brief hiccups, and never save an error page as the model.
  let bytes = null;
  for (let attempt = 1; attempt <= 3 && !bytes; attempt++) {
    console.log(`Downloading ${MODEL_URL}${attempt > 1 ? ` (try ${attempt})` : ""}`);
    try {
      const res = await fetch(MODEL_URL, { signal: AbortSignal.timeout(60_000) });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const body = Buffer.from(await res.arrayBuffer());
      if (body.length < 1024 * 1024) throw new Error(`only ${body.length} bytes, expected a few MB`);
      bytes = body;
    } catch (err) {
      console.error(`Download failed: ${err instanceof Error ? err.message : err}`);
      if (attempt < 3) await new Promise((r) => setTimeout(r, 3000 * attempt));
    }
  }
  if (!bytes) process.exit(1);
  writeFileSync(modelFile, bytes);
  console.log(`Saved ${(bytes.length / 1024 / 1024).toFixed(1)} MB → ${modelFile}`);
}
