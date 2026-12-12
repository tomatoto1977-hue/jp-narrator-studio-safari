import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

test("failed or empty restore does not render an empty draft or schedule an overwrite", () => {
  assert.match(html, /restoreDraftFromDevice\(\)\.then\(restored=>\{[^}]*if\(!restored\)return;render\(\);/);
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

test("startup restore gates autosave until restore finishes", () => {
  assert.match(html, /draftReady=false/);
  assert.match(html, /function scheduleDraftSave\(\)\{\s*if\(!draftReady\)/);
  assert.match(html, /restoreDraftFromDevice\(\)\.then\(restored=>\{draftReady=true;/);
});

test("empty clip lists cannot overwrite a recoverable draft during render or pagehide", () => {
  assert.match(html, /if\(!items\.length\)\{setDraftStatus\("クリップが空のため、既存の保存データを保持しています。"\);return;\}/);
  assert.match(html, /if\(!draftReady\|\|!items\.length\|\|items\.some\(it=>it\.needsAudio\)\)return;/);
});

test("explicit clear remains the only empty-draft save path", () => {
  assert.match(html, /\$\("clear"\)\.onclick=[\s\S]*?draftSaveQueue=draftSaveQueue\.then\(\(\)=>persistDraft\(\)\)/);
});

test("each successful non-empty save keeps a lightweight metadata-only backup", () => {
  assert.match(html, /metadataBackup=\{id:DRAFT_KEY\+"-metadata-backup",schema:1,metadataOnly:true/);
  assert.match(html, /previous\.items\.map\(item=>\(\{name:item\.name/);
  assert.match(html, /if\(previous&&Array\.isArray\(previous\.items\)&&previous\.items\.length\)/);
});

test("empty primary draft falls back to metadata backup and marks audio for reselection", () => {
  assert.match(html, /if\(!record\.items\.length\)\{[\s\S]*?DRAFT_KEY\+"-metadata-backup"/);
  assert.match(html, /if\(backup&&backup\.metadataOnly&&Array\.isArray\(backup\.items\)&&backup\.items\.length\)/);
  assert.match(html, /音声は再選択が必要です/);
  assert.match(html, /bytes instanceof ArrayBuffer&&bytes\.byteLength/);
});

test("empty primary draft without metadata backup is not reported as a successful restore", () => {
  assert.match(html, /保存レコードはありますがクリップ0件です。台本バックアップも見つかりません。復元できた素材はありません。/);
  assert.match(html, /if\(backup&&backup\.metadataOnly&&Array\.isArray\(backup\.items\)&&backup\.items\.length\)[\s\S]*?return false;/);
  assert.match(html, /setStatus\("端末に保存されていた編集内容を復元しました。"\)/);
});

test("manual restore shows an explicit failure status when no clips are recovered", () => {
  assert.match(html, /else\{setStatus\("復元できませんでした。クリップ0件のため、復元された素材はありません。Safariの保存データは削除せず、そのまま保持してください。"/);
});

test("iPhone Safari automatically imports a selected file when the picker returns", () => {
  assert.match(html, /function handleAudioFileSelection\(\)\{\s*if\(!stageSelectedAudioFiles\(\)\)return false;\s*return importSelectedAudioFiles\(\);\s*\}/);
  assert.match(html, /addEventListener\("change",handleAudioFileSelection,true\)/);
  assert.match(html, /addEventListener\("input",handleAudioFileSelection,true\)/);
  assert.match(html, /audioFileInput\.onchange=handleAudioFileSelection/);
  assert.match(html, /function retryAudioPickerResult\(attempt=0\)\{\s*if\(handleAudioFileSelection\(\)\)return;/);
});

test("iPhone Safari file picker stages selected files and supports explicit retry", () => {
  assert.match(html, /<input id="files" class="native-file-input" type="file" accept="audio\/\*,\.wav,\.mp3,\.m4a,\.aac,\.caf" multiple/);
  assert.match(html, /\.native-file-input\{display:block;position:static;inset:auto;opacity:1;width:100%/);
  assert.doesNotMatch(html, /input\\[type=file\\]\\{position:absolute;inset:0/);
  assert.match(html, /<button id="import-selected" class="secondary" type="button">選択済み音声を取り込む<\/button>/);
  assert.match(html, /function stageSelectedAudioFiles\(\)/);
  assert.match(html, /pendingAudioFiles=files/);
  assert.match(html, /files\.map\(f=>f\.name\)\.join\("、"\)/);
  assert.match(html, /audioFileInput\.addEventListener\("change",handleAudioFileSelection,true\)/);
  assert.match(html, /audioFileInput\.addEventListener\("input",handleAudioFileSelection,true\)/);
  assert.match(html, /\$\("import-selected"\)\.addEventListener\("click",importSelectedAudioFiles\)/);
  assert.match(html, /pendingAudioFiles\.length\?pendingAudioFiles/);
  assert.match(html, /input\.value=""/);
  assert.match(html, /Safariからファイルが渡されていません（選択ファイル0件）/);
  assert.match(html, /取り込み済みです。音声一覧にファイル名と再生ボタンが表示されます。/);
  assert.match(html, /function retryAudioPickerResult\(attempt=0\)/);
  assert.match(html, /window\.addEventListener\("pageshow"/);
  assert.match(html, /document\.addEventListener\("visibilitychange"/);
});
