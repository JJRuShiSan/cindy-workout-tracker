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
  console.log(`Downloading ${MODEL_URL}`);
  const res = await fetch(MODEL_URL);
  if (!res.ok) {
    console.error(`Download failed: ${res.status} ${res.statusText}`);
    process.exit(1);
  }
  const bytes = Buffer.from(await res.arrayBuffer());
  writeFileSync(modelFile, bytes);
  console.log(`Saved ${(bytes.length / 1024 / 1024).toFixed(1)} MB → ${modelFile}`);
}
