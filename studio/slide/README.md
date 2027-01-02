# slide — 5,184枚のスライドパズル

54×96 = 5,184枚のスライドパズルが拍に合わせて揃い、1枚の写真になる縦型ショート（画面の文字なし・18.75秒・ループ）。同じ映像から、声なし・日本語・英語の3本を作る。

## 流れ（1ステップ = 128BPM の16分音符）

| ステップ | 映像 | 狙い |
|---|---|---|
| 0–16 | 1枚ずつ、だんだん速く | ルールを一目で伝える |
| 16–30 | 一斉に跳ねて引く | 枚数で驚かせる |
| 30–47 | ピラミッド状の輪が逆回転 | 動きを変えて中だるみを防ぐ |
| 47–59 | 牌の波の上を低空飛行 | カメラを変える |
| 59–66 | 牌が浮き、音が消える → 叩きつけ | 緩急の底と山 |
| 66–84 | 大ブロックどうしが噛み合う | 断片でヒントを出す |
| 84–99 | ゆがみが拍ごとに収まる | 追い込み |
| 99–108 | 音が消え、最後の1枚 | ため |
| 108–139 | 写真から建物が立体になってせり上がる | 正解の見せ場 |
| 139–150 | 継ぎ目の消えた1枚の写真 | 答え合わせ |
| 150–160 | 崩れて冒頭へ | ループ |

## 2本目以降

題材ごとに `giza/` のようなフォルダを作り、`timeline.mjs`（時間表と手順）、`stage.js`（映像）、`music.mjs`・`audio.mjs`（音）を置く。声の台本は `voice.json` の `en_<題材>`。

```bash
node check.mjs giza
node render.mjs --ep giza                  # → out/giza.mp4（声なし）と out/giza_en_giza.mp4
node render.mjs --ep giza --still 3.9,14.2
```

3本目は `--ep liberty`（自由の女神）、4本目は `--ep moai`（モアイ）、5本目は `--ep pisa`（ピサの斜塔）。構成と狙いは `../channel/DOPAMINE.md`。

## 使い方

```bash
npm install
sudo apt-get install -y fluidsynth musescore-general-soundfont ffmpeg
node check.mjs                   # 手順どおりに解けるかを確認
node render.mjs                  # → out/sagrada.mp4 と、声のある言語の版
node render.mjs --still 0,9.6    # 静止画だけ確認
node render.mjs --from 17.5       # 17.5秒以降の映像だけ描き直す
node render.mjs --audio          # 映像はそのまま、音だけ作り直す
```

- `timeline.mjs` … 時間表とパズルの手順。完成形から逆に崩して作るので必ず解ける
- `stage.js` … 牌・カメラ・光・立体（Three.js）
- `audio.mjs` … 牌の音（数式で合成）と全体のミックス
- `music.mjs` … 伴奏の譜面。fluidsynth と MuseScore General（MIT）で楽器の音にする
- `voice.json` / `voice.py` … 煽りの台本と読み上げ

## 声

本命は Gemini の声（`voice.json` の `en_gemini` / `ja_gemini`）。

```bash
NODE_USE_ENV_PROXY=1 GEMINI_API_KEY=… node voice_gemini.mjs en_gemini --takes 3
node render.mjs --audio --lang none,en_gemini
```

- 演技の指示は `act`、枠の長さ（秒）は `max` に書く
- Gemini 3.8 の TTS は渡した文をすべて台詞として読む。演技の指示は `speechMetadata.style` に分けて渡す
- 録った声は、台詞を伏せたまま別のモデルに聴き取らせて照合する。言葉が違うテイクは採用しない
- 無料枠は1モデル1日10回まで（2026年12月時点）。`TTS_MODEL` でモデルを替えられる

比較用に、VOICEVOX（青山龍星）と Kokoro（am_fenrir）で作る `voice.py` も残してある。`VOICE_HOME` に VOICEVOX ONNX Runtime 1.17.3（`ort/`）、Open JTalk 辞書 1.11（`dic/`）、kokoro-onnx の `kokoro.onnx` と `voices.bin` を、`VVM` に voicevox_vvm 0.16.4 の `15.vvm` を指定する。VOICEVOX の声を使う場合は、概要欄に「VOICEVOX:青山龍星」と書く（個人は商用可、企業が関わる場合は事前確認が要る）。

## 投稿用ファイル

YouTube・TikTok・Instagram で同じファイルを使う。元の動画は約 27 Mbps と重いので、約 14 Mbps に落とす。

```bash
ffmpeg -i out/sagrada_en_gemini.mp4 -c:v libx264 -preset fast -crf 21 -maxrate 14M -bufsize 20M \
  -pix_fmt yuv420p -g 60 -c:a copy -movflags +faststart out/sagrada_post.mp4
```

ブラウザ経由で10MB未満にしたいときは、`libx265` の2パス（映像 約3,650〜3,850kbps、音 160kbps、`-tag:v hvc1`）で作る。動きの激しい場面で細い線が少し甘くなる。

音の真のピークが 0 dB を超える回（4本目）は、`-c:a copy` の代わりに `-af "aresample=192000,alimiter=limit=0.84:attack=2:release=40:level=0,aresample=48000" -c:a aac -b:a 256k` を使う。

## 写真

写真はリポジトリに入れない。次の場所に置く（縦2:3、幅1,900px以上）。

| 置き場所 | 出典 | 撮影者 | ライセンス |
|---|---|---|---|
| `photo/sagrada.jpg` | [Fachada de la Sagrada Familia - 2026 - a.jpg](https://commons.wikimedia.org/wiki/File:Fachada_de_la_Sagrada_Familia_-_2026_-_a.jpg) | ProtoplasmaKid | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `photo/giza.jpg`（3840px 版） | [Giza and Pyramid of Khafra.jpg](https://commons.wikimedia.org/wiki/File:Giza_and_Pyramid_of_Khafra.jpg) | Radosław Botev（Fundacja Nomos） | [CC BY 3.0 PL](https://creativecommons.org/licenses/by/3.0/pl/) |
| `photo/liberty.jpg`（1920px 版） | [Paris - Statue of Liberty Tour Eiffel - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Paris_-_Statue_of_Liberty_Tour_Eiffel_-_panoramio.jpg) | giggel | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `photo/moai.jpg`（1920px 版） | [Tahai - Ahu Ko Te Riku - Velikonoční ostrov - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Tahai_-_Ahu_Ko_Te_Riku_-_Velikono%C4%8Dn%C3%AD_ostrov_-_panoramio.jpg) | Pavel Špindler | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `photo/pisa.jpg`（1920px 版） | [Leaning Tower of Pisa (51352272775).jpg](https://commons.wikimedia.org/wiki/File:Leaning_Tower_of_Pisa_(51352272775).jpg) | Nan Palmero | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |

どの版でも、投稿の概要欄に必ず書く（2本目以降の文は `../channel/SETUP.md`）:

> Photo: "Fachada de la Sagrada Familia - 2026 - a" by ProtoplasmaKid, CC BY 4.0, via Wikimedia Commons (cropped, color-adjusted, animated)

## 写真を替えるとき

`timeline.mjs` の `HOLE`（最後の1枚が入るマス）を写真の見せ場に合わせ、`CROP_X`（切り出しの左端、写真幅に対する割合）でその中心にマスを合わせる。 立体の範囲は `stage.js` の `RELIEF` の輪郭（`poly`）で決まる。
