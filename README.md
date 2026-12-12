# JP Narrator Studio v1.3.14

iPhone Safari向けのブラウザ内ナレーション編集ツールです。

## 現在の機能

- Kokoro-82M + kokoro-js-jpによる日本語TTS（ブラウザ内推論、外部ENGINE不要）
- Kokoro日本語音声5種（jf_alpha / jf_gongitsune / jf_nezumi / jf_tebukuro / jm_kumo）の選択
- Kokoroのモデル・辞書は初回使用時に遅延取得し、同じページ内では初期化済みエンジンを再利用
- 長文台本は最大160文字単位に分割し、文末・句読点を優先して逐次合成後にPCM WAVへ結合（クリップごと・結合後WAV全体とも約48MBの出力上限）
- VOICEVOX ENGINEとKokoroの両方式を併設（生成ごとに明示的に選択）

- 音声ファイル（WAV / MP3 / M4Aなど）の複数取込、並べ替え、個別試聴
- 台本のみのクリップ作成
- IndexedDBによる編集内容・音声ArrayBuffer・台本・確認状態・TTSメタデータの端末内自動保存（約450msデバウンス）
- ページ再読み込み時の自動復元と、画面上の「端末の保存データを復元」操作
- 保存トランザクション完了待ち、保存日時表示、容量不足などの保存失敗表示
- 任意のVOICEVOX ENGINEへの接続テスト（話者確認・試し読み音声の生成）
- 台本からVOICEVOX音声を生成してクリップへ設定
- 全クリップの台本入力を事前検証し、1件でも空欄があれば生成を開始しない
- 複数クリップのTTSは全件成功後に一括反映し、途中失敗時に既存音声を部分的に置き換えない
- 生成音声を含む全クリップの手動試聴・台本照合ゲート
- 24kHz / mono / 16-bit PCM WAVへの変換・結合
- SRT字幕、台本、manifest、レビュー報告、クレジットを含むZIP書き出し

## iPhoneでの使い方

1. Safariで配布ページを開く。前回の保存データがあれば自動で復元されます。必要に応じて「端末の保存データを復元」を押してください。
2. 画面に直接表示されるiOS標準のファイル選択欄で音声ファイルを選びます。Safariから選択結果が届くと自動で取り込み、音声一覧に追加します。自動反映されない場合は「選択済み音声を取り込む」を押してください。選択件数・ファイル名・合計容量と、一覧のファイル名・再生ボタンを確認します。または「台本だけで新規作成」を使います。編集内容はこの端末のIndexedDBへ自動保存されます。画面の保存状態表示を確認してください。
3. 各クリップの台本を入力する。
4. Kokoroを使う場合は「Kokoroを初期化・試し読み」を押し、初回モデル・辞書の読み込みと試し読みを待つ。VOICEVOXを使う場合はHTTPS ENGINE URLを入力して「接続・試し読みテスト」を実行する。
5. 選んだエンジンの音声生成ボタンを押す（KokoroまたはVOICEVOX）。
6. 生成された各クリップを最後まで再生し、台本と一致することを確認する。
7. 全クリップの確認チェックを入れ、「音声を結合してZIPを作成」する。
8. ZIPをiPhoneの「ファイル」に保存する。

## Kokoro 日本語TTSについて

- Kokoroはブラウザ内で音声合成します。台本テキストはTTS推論のため外部へ送信しません。初回はプログラムをjsDelivrから、Kokoro-82MモデルをHugging Face Hubから、日本語G2P辞書・Worker/WASM/HTS voiceをjsDelivrから取得します。
- CDNエントリはバージョン固定：`kokoro-js-jp@0.2.0`。`@latest`は使用しません。
- 日本語voice IDは `jf_alpha`、`jf_gongitsune`、`jf_nezumi`、`jf_tebukuro`、`jm_kumo`。モデルの日本語音声とOpen JTalk G2Pを使います。
- 初回のモデル取得は数十MB以上、日本語辞書は圧縮約24MB・展開後約107MBです。iPhoneの空きメモリ・通信速度により初期化や長文生成が失敗する可能性があります。Wi-Fi接続、Safariの他タブを閉じ、まず短い台本で試してください。
- Kokoroの日本語音声合成はSafari対応のWebAssembly / `DecompressionStream`を必要とします。最新版iOS/Safariを推奨します。iPhone実機の長尺性能は未受入です。
- モデル：Kokoro-82M（Apache-2.0）。実装：kokoro-js-jp 0.2.0（Apache-2.0）。Open JTalk JS（BSD-3-Clause）、辞書（Modified BSD）、同梱Mei HTS voice（CC BY 3.0）などの第三者通知は [kokoro-js-jp THIRD_PARTY_NOTICES](https://github.com/nerosui/kokoro-js-jp/blob/main/THIRD_PARTY_NOTICES.md) を参照してください。Kokoroモデル情報は [Hugging Face](https://huggingface.co/hexgrad/Kokoro-82M) を参照。
- KokoroはVOICEVOX:四国めたんではありません。VOICEVOX話者のクレジットをKokoro音声に誤って付けないでください。ZIPのCREDIT.txtにKokoro利用情報とvoice IDを記録します。

## VOICEVOX ENGINEについて

このWebアプリはVOICEVOX ENGINE本体をホスト・同梱しません。音声生成を使うには、利用者が管理するHTTPS対応ENGINEと、当該WebページのOriginを許可したCORS設定が必要です。iPhone Safariから `127.0.0.1:50021` を指定しても、iPhone上でENGINEが動いていない限り接続できません。

接続テストは `/speakers`、`/audio_query`、`/synthesis` を実際に呼び出し、試し読みWAVを再生します。VOICEVOX ENGINEのAPIは公式READMEを参照してください。

- https://github.com/VOICEVOX/voicevox_engine

VOICEVOX音声を使った作品には、実際に使った話者名に応じたクレジット（例：`VOICEVOX:四国めたん`）を付けてください。音声ライブラリごとの利用規約も確認してください。

## VOICEVOX ENGINEを用意できない場合（iPhone無料代替）

- App Storeの「ボイドラメーカー」はVOICEVOX:四国めたんに対応し、台本の作成・試聴・音声WAV/M4A書き出しを無料で利用できると掲載されています。台本ファイルの保存数には無料枠の制限がありますが、音声の書き出しは無料機能として案内されています。
- [App Store：ボイドラメーカー](https://apps.apple.com/jp/app/ボイドラメーカー/id6475010543)
- 使い方：アプリ内でセリフごとに読み上げ・試聴し、WAVを書き出してiPhoneの「ファイル」に保存。その後このStudioで音声ファイルを取り込み、同じセリフを台本欄へ入力し、音声と台本を手動照合してからZIPを作成します。
- この経路はStudioと別アプリ間の手動受け渡しです。Studioから自動操作・API接続はしません。アプリ内の最新の無料範囲、音声モデル、各キャラクターの利用条件を利用前に確認してください。
- ボイドラメーカーはVOICEVOX公式アプリではありません。公開作品には各音声ライブラリの指定クレジットを付けてください。

## プライバシーと保存

- 音声取込、編集、変換、結合、字幕生成、ZIP作成はブラウザ内で行います。
- VOICEVOX生成を実行すると、台本テキストは入力されたENGINE URLへ送信されます。第三者ENGINEを使う場合は、送信先と利用条件を必ず確認してください。Kokoroを選んだ場合、台本テキストはブラウザ内推論に使われ、TTS APIへ送信されません（モデル・辞書等の取得通信は発生します）。
- 編集中データはこの端末のIndexedDBへ自動保存し、次回起動時に復元します。クラウド保存・端末間同期・iCloudバックアップは提供しません。SafariのWebサイトデータ削除、プライベートブラウズ、端末故障、ストレージ圧迫やOSによるデータ消去では復元できない場合があります。完成ZIPは別途iPhoneの「ファイル」に保存してください。
- IndexedDBへの保存はブラウザの容量制限を受けます。容量不足や保存拒否が画面に表示された場合は、不要な素材を整理し、完成ZIPを「ファイル」に保存してください。ページ終了時の追加保存はベストエフォートであり、終了直前の変更まで必ず保存される保証はありません。
- 自動復元は同じSafariのWebサイトデータ領域が残っている場合に限ります。別端末やSafariデータ消去後の復元は、現時点ではZIPからのアプリ内インポートではなく、保存済みZIPを外部保管として利用してください。
- 長尺・大容量素材はiPhoneのメモリ上限で処理できない場合があります。

## 未完了の受入確認

- Kokoroの実機iPhone Safariでの初回モデル取得・初回日本語辞書展開・短文/長文生成・複数クリップ生成・メモリ安定性は未確認。

- 無料で継続利用できる、利用者管理のHTTPS VOICEVOX ENGINE実行環境は同梱・提供していません。
- 実VOICEVOX接続、iPhone Safariでの全工程E2E、長尺上限、ZIPのiPhone Files保存後の展開確認は、対象環境で実施する必要があります。
- コードの構文検査は実施済みですが、実機受入済み・全機能完成とは扱いません。

## Kokoro実装の出典

- https://github.com/nerosui/kokoro-js-jp （README、CDN導入例、音声ID、必要アセット、既知制限、ライセンス）
- https://github.com/nerosui/kokoro-js-jp/blob/main/THIRD_PARTY_NOTICES.md （第三者ライセンス・通知）
- https://huggingface.co/hexgrad/Kokoro-82M （モデルカード・Apache-2.0）

## 安全方針

自動投稿、外部アカウント連携、認証情報の保存、課金は行いません。公開・デプロイやmainへの統合は別途承認が必要です。


## Kokoro multilingual TTS (v1.3.1 candidate)

- Kokoro browser TTS supports Japanese, American English, and British English through `kokoro-js-jp@0.2.0`.
- Select the narration language first; the voice selector then shows only voices for that language.
- Japanese voices: `jf_alpha`, `jf_gongitsune`, `jf_nezumi`, `jf_tebukuro`, `jm_kumo`.
- American English voices: `af_heart`, `af_bella`, `af_nova`, `af_sarah`, `am_adam`, `am_michael`, `am_echo`.
- British English voices: `bf_emma`, `bf_isabella`, `bf_alice`, `bm_george`, `bm_fable`, `bm_daniel`.
- The test sentence follows the selected language. The selected language and voice ID are recorded in each generated clip's metadata and the export manifest.
- English-only use does not require the Japanese Open JTalk dictionary; Japanese dictionary loading remains lazy until a Japanese voice is used.
- Voice IDs and supported language prefixes follow the upstream package documentation: https://github.com/nerosui/kokoro-js-jp .
- This change preserves the existing VOICEVOX ENGINE path. Actual iPhone Safari synthesis for English, long text, and multi-clip export must be verified before release.


## v1.3.2 Kokoro voice-selection safety fix

- Changing the narration language or Kokoro voice immediately clears and pauses the previous test-audio player, preventing stale audio from being mistaken for the newly selected voice.
- The selected language and voice ID are captured before model initialization; language and voice selectors are locked during test synthesis.
- Test-generation status explicitly displays the voice ID used. Multi-clip generation also reports the voice ID used.
- The Kokoro package API call remains `tts.speak(text, voiceId)` as documented upstream. The selected voice ID is stored in each generated clip and the ZIP manifest.
- Verify on iPhone Safari by selecting `am_michael`, generating a fresh test, and confirming the status says `am_michael` before listening. Repeat with a female voice and a British male voice. A matching ID confirms which voice was requested; listening confirmation remains necessary to verify the audible result.


## v1.3.2 Safari端末内自動保存・復元候補

- Drafts are stored locally in IndexedDB under a versioned database/store; no audio or script is uploaded for autosave.
- The current draft is saved after edits and list changes with a short debounce. The app waits for the IndexedDB write transaction to complete before displaying a saved timestamp.
- On page load, the saved draft is restored automatically when present. A manual restore control is also available.
- The saved record includes audio Blob/File data, clip order, scripts, review flags, TTS provider/voice metadata, duration metadata, and project title.
- Storage quota errors are surfaced in the UI. IndexedDB is browser-local storage, not a durable backup; export the ZIP to iPhone Files as a separate backup.
- Acceptance still required on physical iPhone Safari: edit → wait for saved indicator → close/reopen tab → verify clips/audio/scripts/review flags → manual restore → verify quota/error behavior. This GitHub candidate has not been deployed or device-tested.


## v1.3.6 sentence-level subtitle export

- SRT export now splits each source script into sentence/short-phrase cues (target maximum 42 Unicode code points per cue).
- Cue timestamps are estimated by distributing each source clip's measured duration in proportion to cue text length. The cues preserve the full source script text and remain within that clip's timeline.
- These are approximate timestamps, not measured speech alignment or ASR word timings. Always review and adjust subtitle timing in a video editor before publication.
- ZIP manifest version and attribution/readme labels are updated to v1.3.6.


## v1.3.8 sentence-boundary correction

- Keep each source sentence in its own subtitle cue, even when several short sentences would fit under the 42-character target.
- Split an individual long sentence at clause punctuation where possible; retain the Unicode-safe fallback for indivisible long text.
- Preserve title and paragraph boundaries, omit empty cues, and keep the full source text in order.
- Cue timing remains estimated by text length within each source clip; it is not speech-recognition alignment.

## v1.3.9 English word-boundary correction

- When a long subtitle clause must be split, prefer a whitespace boundary so English words such as `quickly` remain intact.
- Punctuation and Unicode-safe fallback splitting remain available for text without suitable spaces.
- Regression tests cover the case where an English word would otherwise be split across subtitle cues.
- Cue timing remains estimated from text length within each source clip; it is not ASR or word-level speech alignment.

## v1.3.13 iPhone export memory guard

- The exporter converts decoded audio to PCM16 in 1,048,576-sample chunks and splits long output into ordered WAV parts, each no larger than 48 MiB. A single WAV remains `combined.wav`; multi-part output uses `combined_001.wav`, `combined_002.wav`, and so on. Reassemble in filename order in an audio editor if one continuous file is needed.
- Kokoro chunk size is 160 Unicode code points, matching the actual synthesis call.
- This limit bounds output size; it does not prove that all iPhone Safari devices can process the maximum-size project.

## v1.3.13 sequential export memory reduction candidate

- Export now decodes and converts one source clip at a time, checks the cumulative PCM WAV size before allocating that clip's PCM16 buffer, and retains PCM16 chunks rather than all decoded Float32 clip arrays plus a second merged Float32 array.
- The combined WAV is assembled as a Blob from its 44-byte header and PCM16 chunks. ZIP CRC32 is calculated in 1 MiB Blob slices, and the WAV Blob is passed into the ZIP without first materializing a second full WAV ArrayBuffer.
- This reduces avoidable peak-memory copies. It does not remove the memory required to decode one source clip, nor guarantee iPhone Safari can handle the 48 MiB output cap. Real-device long-duration and memory-pressure acceptance remains required.

## Current release note

- The GitHub main release candidate is v1.3.14. Render Live deployment is tracked separately.
- This README update records the release and subtitle behavior; it does not claim that every long-duration Kokoro workload or every iPhone memory-pressure scenario has passed device acceptance testing.


## v1.3.13 long narration WAV splitting

- Long projects are no longer rejected solely because the combined PCM WAV would exceed 48 MiB. The ZIP contains ordered WAV parts, each capped at 48 MiB including its header.
- PCM16 conversion is performed in 1,048,576-sample slices. A single-part export retains the familiar `combined.wav` name; multi-part exports use `combined_001.wav`, `combined_002.wav`, etc. The manifest lists every audio part in playback order.
- The SRT remains one continuous timeline across all source clips. Combine the WAV parts in filename order if a single continuous file is required.
- This does not eliminate Web Audio's requirement to decode one source clip into an AudioBuffer. A very long single source clip can still exceed iPhone Safari memory limits; splitting the source audio into shorter clips remains the safest route for constrained devices. Physical iPhone acceptance is still required.


## v1.3.13 iPhone Safari draft audio persistence

- Draft audio is stored in IndexedDB as structured-cloned `ArrayBuffer` bytes rather than Blob/File objects. This avoids Safari cases where a restored Blob retains metadata/size but its backing object cannot be read (for example, `The object can not be found here.`).
- Draft schema 2 validates each saved buffer's type, byte length, and boundary bytes before the transaction is accepted.
- Existing schema 1 Blob drafts are migrated on restore by reading the Blob and writing the next autosave in schema 2. A FileReader fallback is used if `Blob.arrayBuffer()` fails.
- Restore is atomic: if any stored audio cannot be read, the current in-memory item list is not replaced. The UI identifies the affected filename and requests re-selection of the original WAV/MP3 rather than silently substituting an empty file.
- This change requires iPhone Safari acceptance: reload the page, confirm the restored audio player works, then export the ZIP. Node tests cannot prove iOS IndexedDB persistence behavior.


## v1.3.14 per-clip audio recovery

- Each clip now has an **音声を再選択** action. If an older iPhone Safari IndexedDB Blob cannot be read, choose the original WAV/MP3 for that clip without deleting and recreating its script.
- Replacing a clip preserves its script and order, resets duration and manual audio-review confirmation, and queues an autosave using the v1.3.13 ArrayBuffer storage format.
- The user must replay the replacement and confirm the audio matches the retained script before export.


## v1.3.15 partial draft recovery when Safari audio bytes are unreadable

- Restore clip metadata and scripts even when an individual audio Blob/ArrayBuffer cannot be read. Affected clips remain visible with an **音声を再選択** control and an explicit warning.
- Never save placeholder/empty audio over the existing IndexedDB draft. Autosave pauses while any clip needs its original audio reselected.
- A failed IndexedDB open/read no longer calls `render()` on an empty list, which previously could schedule an empty autosave and overwrite the recoverable draft. The page now leaves the current empty view untouched and stops autosave on restore failure.
- Once all missing audio has been replaced, autosave resumes using ArrayBuffer schema 2. Each replaced clip must be replayed and manually checked before ZIP export.
- If a retained script is sufficient to regenerate a missing clip, successful Kokoro or VOICEVOX synthesis clears the pending-audio-reselection state so autosave can resume. The generated audio still requires playback and manual script-match confirmation.
- Real iPhone Safari acceptance is required to confirm the behavior with the affected device's existing IndexedDB records.

## IndexedDB restore race protection

- Initial automatic restoration must finish before autosave is allowed to write.
- An empty in-memory clip list does not overwrite an existing recoverable draft during startup, rendering, or page exit.
- The explicit 「一覧をクリア」 action remains the intentional path for saving an empty list.
- This protects a saved draft when Safari reloads or closes while the initial IndexedDB read is still pending.

## Draft metadata recovery backup

- Every successful non-empty draft save keeps one lightweight metadata-only backup of the previous snapshot (scripts, filenames, duration and voice metadata; no audio bytes).
- If the primary IndexedDB draft is unexpectedly empty, restoration falls back to that metadata backup and marks each restored clip as needing audio reselection.
- The backup is a recovery aid, not an audio backup. Users must keep exported ZIPs and original audio files in iPhone Files.

## Accurate empty-restore status

- If the primary draft is empty and no non-empty metadata backup exists, restoration returns an unsuccessful result.
- The UI must report that zero clips were recovered and must not show the generic successful-restore message.
- A successful restore message is shown only when clip data was actually recovered.

## iPhone Safari audio file import fallback

- The audio picker is associated with a semantic label for reliable activation on iOS Safari.
- File intake handles both `change` and `input` events and checks the selected FileList again when Safari returns focus from the Files picker.
- A selected file is added only once per selection, and the UI reports the number and total size of files received.


### iPhone Safari file picker fallback

After returning from the iOS Files picker, the app rechecks the selected FileList on focus, pageshow, and visibility restoration. If Safari exposes the FileList late, it retries at 250 ms intervals for up to 3 seconds. The normal change/input handlers remain the primary path, with duplicate protection retained.


### Manual iPhone Safari audio import fallback

The audio picker now has a visible “選択済み音声を取り込む” action. If iOS Safari returns from Files without dispatching the expected picker events, the user can explicitly retry reading the current FileList. A status message explains when no file is available and asks the user to reselect it. Automatic change/input/focus/pageshow/visibility retries remain in place.


### iPhone Safari staged audio import

The file picker now stages the selected File objects without clearing the input. The user confirms import with the visible button; only then are the clips added and the input reset. If Safari returns an empty FileList, the page reports that exact condition instead of silently appearing unchanged. The automatic focus/pageshow/visibility retry path only stages files and does not consume them.


### iPhone Safari audio import

After choosing audio in the native Files picker, the app attempts to add the selected files to the clip list automatically when Safari returns. If the list remains empty, use 「選択済み音声を取り込む」 as a manual retry. Confirm that the filename and playback control appear in the audio list before continuing.
