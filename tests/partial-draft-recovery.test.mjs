import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

test("failed or empty restore does not render an empty draft or schedule an overwrite", () => {
  assert.match(html, /restoreDraftFromDevice\(\)\.then\(restored=>\{if\(!restored\)return;render\(\);/);
  assert.match(html, /catch\(err=>\{[\s\S]*?setStatus\([\s\S]*?自動保存を停止しました/);
  assert.doesNotMatch(html, /catch\(err=>\{[^}]*render\(\)/);
});

test("unreadable audio retains clip metadata and script as a replaceable placeholder", () => {
  assert.match(html, /needsAudio=true;file=new Blob\(\[\],\{type\}\)/);
  assert.match(html, /restoredItems\.push\(\{file,needsAudio,script:saved\.script/);
  assert.match(html, /if\(it\.needsAudio\)[\s\S]*?台本は保持されています/);
  assert.match(html, /data-replace="\$\{i\}"/);
});

test("autosave cannot overwrite a draft while any audio replacement is pending", () => {
  assert.match(html, /if\(items\.some\(it=>it\.needsAudio\)\)throw new Error/);
  assert.match(html, /if\(items\.some\(it=>it\.needsAudio\)\)\{setDraftStatus/);
  assert.match(html, /needsAudio:false,previewUrl:null,duration:0,verified:false/);
});

test("Kokoro and VOICEVOX generation clear the recovered-audio placeholder", () => {
  assert.match(html, /it\.previewUrl=URL\.createObjectURL\(blob\);it\.needsAudio=false;it\.verified=false;it\.duration=0;\s*it\.ttsProvider="Kokoro"/);
  assert.match(html, /it\.previewUrl=URL\.createObjectURL\(blob\);it\.needsAudio=false;it\.verified=false;it\.duration=0;it\.ttsProvider="VOICEVOX ENGINE"/);
});

test("release and export manifest are consistently versioned", () => {
  assert.match(html, /JP Narrator Studio v1\.3\.15/);
  assert.match(html, /version:"1\.3\.15"/);
});
