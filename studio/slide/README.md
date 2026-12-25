# slide — 5,184枚のスライドパズル

54×96 = 5,184枚のスライドパズルが拍に合わせて揃い、1枚の写真になる縦型ショート（文字なし・16.9秒・ループ）。

```bash
npm install
node render.mjs                  # → out/sagrada.mp4（1080×1920 / 30fps）
node render.mjs --still 0,9.6    # 静止画だけ確認
```

- `timeline.mjs` … 128BPM の16分音符で書いた時間表と、パズルの手順。完成形から逆に崩して作るので必ず解ける
- `stage.js` … 牌・カメラ・光（Three.js）
- `audio.mjs` … 牌の音・伴奏・鐘。すべて数式で合成し、素材音源は使わない
- `render.mjs` … 書き出し

## 写真

写真はリポジトリに入れない。次の場所に置く（縦2:3、幅1,900px以上）。

| 置き場所 | 出典 | 撮影者 | ライセンス |
|---|---|---|---|
| `photo/sagrada.jpg` | [Fachada de la Sagrada Familia - 2026 - a.jpg](https://commons.wikimedia.org/wiki/File:Fachada_de_la_Sagrada_Familia_-_2026_-_a.jpg) | ProtoplasmaKid | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

投稿の概要欄に必ず書く:

> Photo: "Fachada de la Sagrada Familia - 2026 - a" by ProtoplasmaKid, CC BY 4.0, via Wikimedia Commons (cropped, color-adjusted, animated)

## 写真を替えるとき

`timeline.mjs` の `HOLE`（最後の1枚が入るマス）を写真の見せ場に合わせ、`CROP_X`（切り出しの左端、写真幅に対する割合）でその中心にマスを合わせる。
