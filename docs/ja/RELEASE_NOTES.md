# Visual Finisher for ComfyUI v3.21 · リリースノート

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · 基本言語 · 日本語</summary><p><a href="../../RELEASE_NOTES.md">English</a> · <a href="../../RELEASE_NOTES_KO.md">한국어</a> · <a href="RELEASE_NOTES.md"><strong>日本語</strong></a> · <a href="../zh/RELEASE_NOTES.md">简体中文</a><br><a href="../zh-TW/RELEASE_NOTES.md">繁體中文</a> · <a href="../fr/RELEASE_NOTES.md">Français</a> · <a href="../es/RELEASE_NOTES.md">Español</a> · <a href="../ru/RELEASE_NOTES.md">Русский</a><br><a href="../pt-BR/RELEASE_NOTES.md">Português (Brasil)</a> · <a href="../tr/RELEASE_NOTES.md">Türkçe</a> · <a href="../it/RELEASE_NOTES.md">Italiano</a></p></details></td><td valign="top"><a href="../uk/RELEASE_NOTES.md">Українська</a></td></tr></table>

[使い方](README.md) · [ダウンロード · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json)

初公開 2026-12-03 · 改訂 2026-12-16 (KST)

> **v3.21 · Patch 1** — 「名前を付けて保存」でファイル名を変更しても、元の拡張子が維持されます。以前 `02` として保存した PNG は、Windows で F2 を押して `02.png` に変更してください。

保存した 1 枚を選んで必要な補正だけを加え、原本と見比べられます。プレビューの横でプロンプト編集から生成、後処理まで行えます。

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[高画質版をダウンロード](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38.6 MB

動画とスクリーンショットに表示されている **v3.15.11** は、最終テストとデバッグ前の開発版です。動画で紹介しているすべての機能とその実装は、正式版 **v3.21** と同じです。

![Visual Finisher · 画像ギャラリー](../images/01_hero.webp)

*スクリーンショットごとに設定が異なります。インストール後のパネルには v3.21 と表示されます。*

## v3.21 の主な変更点

### 画像を復元 · 画像ギャラリー

ComfyUI で**保存済みの画像を最大 20,000 枚**までギャラリーに呼び戻せます。気に入った 1 枚を選び、原本を残したまま拡大や補正ができます。無料のオープンソース拡張機能です。PNG、JPEG、WebP の復元にはチェックポイントも追加のギャラリー拡張機能も不要です。

**Save Image** または **Preview Image** のあるワークフローを開きます。上部の **Visual Finisher** から出力先のノードを選びます。<strong>読み込み元の設定</strong> を確認し、まず <strong>復元する画像数</strong> を 1～3 にして <strong>画像を復元</strong> を押します。初期設定では `ComfyUI/output` の画像が更新日時の新しい順に 1 ページ最大 20 枚表示されます。

指定した結果フォルダーには実行ごとにサブフォルダーが作られます。再起動後も比較するには、原本と結果を一時フォルダーの外に保存し、<strong>再起動後に履歴を復元</strong> を有効にします。通常生成の保存先は出力ノードが決めます。

### ✦ 後処理を実行

<strong>自動 Hires</strong> はチェックが外れていても今回のみ現在の倍率で Hires fix を追加します。<strong>カスタム</strong> はチェックした工程だけを実行します。どちらもスイッチの状態を保ちます。個別キャンセル対応の ComfyUI では <strong>後処理をキャンセル</strong> でその処理を止められます。

選択中の画像から拡大します。2 倍を繰り返すと **1360 × 768 → 2720 × 1536 → 5440 × 3072** になります。比較するときは原本を選び直してください。メモリの目安はバッチサイズと空き VRAM によって変わります。必要に応じて解像度、倍率、バッチサイズを下げます。

![後処理をキャンセル · ADetailer プレビュー](../images/05_postprocess_progress.webp)

### サンプラー名 · スケジューラー

サンプラーとスケジューラーの選択は、基本生成と Hires fix の両方に反映されます。Hires fix がオフでも設定は更新され、オフのままです。8 個のディテーラーはキャンバスで個別に調整します。初期値はすべて Euler a（euler_ancestral）と Karras（karras）です。

ZIP には Advanced ワークフローが 1 つ入っています。モデルは別途必要です。基本生成の FreeU V2 と使用可能な動的プロンプト 2 系統は初期状態でオン、Hires fix、Refiner、後処理の FreeU V2 はオフです。

| 項目 | 初期値 |
| --- | --- |
| 解像度 | 1360 × 768 (85:48) |
| ステップ数 / CFG | 47 / 7 |
| ランダムシード | オン |
| バッチ回数 / バッチサイズ | 1 / 1 |
| サンプラー名 / スケジューラー | Euler a (`euler_ancestral`) / Karras (`karras`) |
| Hires fix | オフ · 倍率 2× · 高解像度ステップ数 10 · ノイズ除去 0.10 |
| ADetailer | 1–4 オン · 5–8 オフ · 基準サイズ 1024 / 最大サイズ 1024 |

### プロンプト編集 · スタイルファイル

ポジティブとネガティブを左右で編集できます。Advanced のキャンバスで通常のプロンプトを書き換えると、編集した側だけ動的プロンプトがオフになります。作例 6 種は個人のファイルと別に更新されます。ファイル選択を取り消しても編集画面は閉じません。

スーパーカー 00 - オリジナル · スーパーカー 01 - 3D レンダリング · スーパーカー 02 - 水彩 · スーパーカー 03 - 油彩 · スーパーカー 04 - アニメ · スーパーカー 05 - サイバーパンク

### ディテイラー · ライブプレビュー

補正は番号順に進みます。全モデルがある場合は 1～4 がオン、5～8 はプロンプトが空でオフです。カウンターは有効な数を示します。検出結果はマスクと画像で確認してください。

スロットが切り替わるとプレビューを消去します。複数スロット使用時にフレームの出所が不明な場合は通知を出して処理を続けます。プレビューは長辺最大 4096 px で、保存サイズには影響しません。

対応する経路で <strong>チェックして接続</strong> を選びます。不足項目と使用可能な代替モデルが表示されます。依存関係がそろうと自動バイパスだけが解除されます。手動設定は保持されます。キャンバスで **Ctrl+Z** で接続を戻し、**Ctrl+Y** でやり直せます。

### 使い方 · Memo · Language

<strong>使い方</strong>、**Memo**、通知の各ウィンドウは移動とサイズ変更に対応しました。通常の停止はステータス行に表示し、同じエラーはまとめます。白い地球儀と **Language** はどの言語でも共通です。

先頭の 11 言語は ComfyUI と双方向に同期します。ウクライナ語はパネルのみ切り替えます。基本言語を選ぶと同期に戻ります。ブラウザーが選択を記憶し、未翻訳の項目は英語で表示します。

### 生成設定 · ComfyUI

<strong>■ 現在の処理を停止</strong> は実行中の 1 回を止め、<strong>■ バッチ全体を停止</strong> はそのバッチの残りも停止します。取消待ちの間に完了した分も反映し、完了、取消、失敗、未送信を区別します。

初回とランダム設定を再度オンにした直後に新しいシードを使います。PNG に `NaN` があっても、条件が合えば保存済みの動的プロンプトを再利用します。原本は保持されます。送信前に使用モデルと出力経路を確認します。

Nodes 2.0 で一覧に戻ると選択が解除されます。画像を開いて読み込みが終わってから **Original** か <strong>選択画像を後処理</strong> を使ってください。送信直前にも対象ファイルを確認します。

## インストール · 更新方法

ワークフローと必要な一時保存画像を保存し、ComfyUI を終了します。[GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) から `Visual_Finisher_v3.21_Patch1.zip` をダウンロードし、展開した `Visual-Finisher` フォルダーを丸ごと `ComfyUI/custom_nodes` に入れます。下記のファイルがあることを確認し、ComfyUI を再起動してブラウザーで **Ctrl+F5** を押します。

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

編集した作例をバックアップして ComfyUI を終了します。`i18n` を含め、同じフォルダーに上書きします。二重インストールを避けるため、旧 `ComfyUI-Restore-Studio` フォルダーは `ComfyUI/custom_nodes` の外に移します。再起動後に **Ctrl+F5** を押し、[SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) を新しいタブで開くと初期設定を確認できます。以前のワークフローはコピーでお試しください。

対応する旧ワークフローのコピーで <strong>8スロットを設定</strong> または <strong>5～8を追加</strong> を選びます。基準サイズだけを変える場合は各タブでその値を直して <strong>適用</strong> を押します。<strong>既定値</strong> では他の項目もリセットされます。旧ノードの変換は ComfyUI の対応状況によります。

---

技術ガイド · [English](../reference/guide-en.md) · [한국어](../reference/guide-ko.md) · [開発履歴 (EN / 한국어)](../reference/history.md)

[使い方](README.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
