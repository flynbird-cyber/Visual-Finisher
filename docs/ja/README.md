# Visual Finisher for ComfyUI v3.21

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · 基本言語 · 日本語</summary><p><a href="../../README.md">English</a> · <a href="../../README_KO.md">한국어</a> · <a href="README.md"><strong>日本語</strong></a> · <a href="../zh/README.md">简体中文</a><br><a href="../zh-TW/README.md">繁體中文</a> · <a href="../fr/README.md">Français</a> · <a href="../es/README.md">Español</a> · <a href="../ru/README.md">Русский</a><br><a href="../pt-BR/README.md">Português (Brasil)</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../it/README.md">Italiano</a></p></details></td><td valign="top"><a href="../uk/README.md">Українська</a></td></tr></table>

## お知らせ · 次期バージョン公開のご案内

掲載日：2027年1月1日

| 項目 | 内容 |
| --- | --- |
| 進捗状況 | 全機能の90%以上を実装済み |
| 残りの作業 | 使いやすさを高める機能の追加、基本テスト |
| 公開予定 | 2027年1月1日から5日以内 |
| 利用条件 | 無料 · オープンソース（AGPL-3.0） |
| 最新情報 | 本リポジトリの[Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [RedditのFOR_000プロフィール](https://www.reddit.com/user/FOR_000/)の新しい投稿 |
| ご意見 | [GitHub Issues](https://github.com/flynbird-cyber/Visual-Finisher/issues) |

**主な変更点**

| 項目 | 内容 |
| --- | --- |
| 対応モデル | 9種類：SDXL（Illustrious、Ponyを含む）、FLUX.1 Dev、FLUX.1 Schnell、Z-Image、Qwen-Image 2.1、Krea 2、MOSS-Image、Anima、SD 1.5 |
| モデルの切り替え | ワークフローの自動構成、モデルごとのプロンプトと設定の保持 |
| ノード管理 | 機能ごとのノードの自動接続と取り外し |
| LoRA | 最大200セットを保存、トリガーワードの管理 |
| ADetailer | 最大200スロット |
| Ultimate SD Upscale | 専用の設定パネル |
| 画像ギャラリー | 最大2,000,000枚（現在20,000枚） |
| 画像の保存 | 11種類のファイル形式 |
| 設定の保存 | 現在の設定を画像として保存、COPYで復元 |
| ウィンドウの整理 | 最小化したウィンドウとメモの一括整列、元の位置の表示 |
| 使い方 | 見出しから該当する機能の位置への案内線 |
| 対応言語 | ドイツ語、ヒンディー語、ポーランド語、インドネシア語を追加（全16言語） |

⭐ 本リポジトリへのスターは、公開を早める助けになります。

*詳細は公開までに変更される場合があります。*

---

[リリースノート](RELEASE_NOTES.md) · [ダウンロード · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json)

ComfyUI で**保存済みの画像を最大 20,000 枚**までギャラリーに呼び戻せます。気に入った 1 枚を選び、原本を残したまま拡大や補正ができます。無料のオープンソース拡張機能です。PNG、JPEG、WebP の復元にはチェックポイントも追加のギャラリー拡張機能も不要です。

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[高画質版をダウンロード](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38.6 MB

動画とスクリーンショットに表示されている **v3.15.11** は、最終テストとデバッグ前の開発版です。動画で紹介しているすべての機能とその実装は、正式版 **v3.21** と同じです。

![Visual Finisher · 画像ギャラリー](../images/01_hero.webp)

*スクリーンショットごとに設定が異なります。インストール後のパネルには v3.21 と表示されます。*

初公開 2026-12-03 · 改訂 2026-12-16 (KST)

## インストール

ワークフローと必要な一時保存画像を保存し、ComfyUI を終了します。[GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) から `Visual_Finisher_v3.21_Patch1.zip` をダウンロードし、展開した `Visual-Finisher` フォルダーを丸ごと `ComfyUI/custom_nodes` に入れます。下記のファイルがあることを確認し、ComfyUI を再起動してブラウザーで **Ctrl+F5** を押します。

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

<details>
<summary>インストール · Git</summary>

`ComfyUI/custom_nodes/`

```sh
git clone https://github.com/flynbird-cyber/Visual-Finisher.git
```

</details>

### 更新方法

編集した作例をバックアップして ComfyUI を終了します。`i18n` を含め、同じフォルダーに上書きします。二重インストールを避けるため、旧 `ComfyUI-Restore-Studio` フォルダーは `ComfyUI/custom_nodes` の外に移します。再起動後に **Ctrl+F5** を押し、[SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) を新しいタブで開くと初期設定を確認できます。以前のワークフローはコピーでお試しください。

対応する旧ワークフローのコピーで <strong>8スロットを設定</strong> または <strong>5～8を追加</strong> を選びます。基準サイズだけを変える場合は各タブでその値を直して <strong>適用</strong> を押します。<strong>既定値</strong> では他の項目もリセットされます。旧ノードの変換は ComfyUI の対応状況によります。

リポジトリの `workflows/legacy/` フォルダーにある[ワークフロー](../../workflows/legacy/Restore_Studio_SDXL-v2.05.json)は Restore Studio v2.05 専用です。Visual Finisher v3.21 ではサポートしていません。

## 画像を復元

**Save Image** または **Preview Image** のあるワークフローを開きます。上部の **Visual Finisher** から出力先のノードを選びます。<strong>読み込み元の設定</strong> を確認し、まず <strong>復元する画像数</strong> を 1～3 にして <strong>画像を復元</strong> を押します。初期設定では `ComfyUI/output` の画像が更新日時の新しい順に 1 ページ最大 20 枚表示されます。

<details>
<summary>画像を復元 · 出力ノード · 選択画像を後処理 (以前の公開版)</summary>

![画像を復元](../images/02_gallery_restore.webp)

![ComfyUI · 出力ノード](../images/03_canvas_integration.webp)

![選択画像を後処理](../images/04_selection_toolbox.webp)

[以前の公開版 · MP4 (24 s · 1.2 MB)](https://raw.githubusercontent.com/flynbird-cyber/Visual-Finisher/main/docs/media/visual-finisher-demo.mp4)

</details>

## クイックスタート

付属の Advanced ワークフローを開き、チェックポイントでインストール済みの SDXL モデルを選びます。Hires fix をオフにし、スタイルで作例を選んで「画像を生成」を押します。結果は「最新のバッチ」に表示されます。

新しい Advanced ワークフローは「スーパーカー 00 - オリジナル」で始まります。00～05 から選べます。04 と 02 の元の画風を比べるには、ADetailer を一時的にオフにします。

### ✦ 後処理を実行

画像を 1 枚選びます。「自動 Hires」は今回のみ Hires fix を追加し、「カスタム」はチェックした処理だけを実行します。「処理前」と「処理後」を比べて「名前を付けて保存…」で保存します。画像を右クリックし、メニューから「名前を付けて保存…」を選んでも保存できます。

選択中の画像から拡大します。2 倍を繰り返すと **1360 × 768 → 2720 × 1536 → 5440 × 3072** になります。比較するときは原本を選び直してください。メモリの目安はバッチサイズと空き VRAM によって変わります。必要に応じて解像度、倍率、バッチサイズを下げます。

### モデルの配置先

SDXL のチェックポイントは別途用意してください。標準の補正を 4 種類とも使うには **ComfyUI Impact Pack**、**Impact Subpack** と下記の検出モデル 4 つが必要です。追加ノードは ComfyUI Manager か `ComfyUI/custom_nodes` にインストールし、再起動してワークフローを開き直します。ロックされた行を押すと不足項目が分かります。

| 項目 | モデル | フォルダー |
| --- | --- | --- |
| チェックポイント | `zavychromaxl_v100.safetensors` | `ComfyUI/models/checkpoints/` |
| 1 · 顔 | `face_yolov8m.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 2 · 手 | `hand_yolov8s.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 3 · 全身 | `person_yolov8m-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| 4 · 衣服 | `deepfashion2_yolov8s-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| ライブプレビュー | `taesdxl_decoder.pth` | `ComfyUI/models/vae_approx/` |

対応する経路で <strong>チェックして接続</strong> を選びます。不足項目と使用可能な代替モデルが表示されます。依存関係がそろうと自動バイパスだけが解除されます。手動設定は保持されます。キャンバスで **Ctrl+Z** で接続を戻し、**Ctrl+Y** でやり直せます。

## プロンプト編集 · スタイル

左に描きたいもの、右に避けたいものを入力します。「適用」または Ctrl+Enter で反映し、キャンバスの Ctrl+Z で戻せます。Esc は下書きを残し、「キャンセル」は変更を破棄します。

上級版のキャンバスで通常のプロンプトに直接入力したり貼り付けたりすると、ポジティブとネガティブのうち編集した側だけ動的プロンプトがオフになります。「画像を生成」で結果を確認できます。スイッチをオンに戻すと、元の動的プロンプトを再び使えます。

「＋ スタイル追加」で現在のスタイル集に追加し、「スタイルファイル」で別のスタイル集に切り替えます。プロンプトのペアを個別に保存するには「既定のフォルダー」か「ユーザーフォルダー」を選びます。

編集画面の **Ctrl+S** でキャンバスに適用せずにプロンプトの組を保存できます。読み取り専用の CSV は JSON のコピーとして取り込みます。ファイルを切り替えただけではプロンプトは変わりません。既定フォルダーでファイル削除を確定すると、その中の全項目も削除されます。

| フォルダー | 既定のフォルダー | ユーザーフォルダー |
| --- | --- | --- |
| `ComfyUI/user/default/Visual-Finisher/styles/` | `Style001.json` | `UserStyle001.json` |
| `ComfyUI/user/default/Visual-Finisher/memos/` | `Memo001.txt` | `UserMemo001.txt` |

### 作例

スーパーカー 00 - オリジナル · スーパーカー 01 - 3D レンダリング · スーパーカー 02 - 水彩 · スーパーカー 03 - 油彩 · スーパーカー 04 - アニメ · スーパーカー 05 - サイバーパンク

<details>
<summary>プロンプト編集 · スタイルファイル</summary>

![プロンプト編集](../images/09_prompts.webp)

![スタイル](../images/10_styles.webp)

</details>

## 生成設定

幅と高さでサイズを指定します。バッチ回数は実行回数、バッチサイズは 1 回あたりの枚数です。条件を比較するには「ランダムシード」をオフにして同じシードを使います。「■ 現在の処理を停止」は今回のみ、「■ バッチ全体を停止」は残りも停止します。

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

<details>
<summary>サンプラー名 · スケジューラー · ライブプレビュー</summary>

![サンプラー名](../images/12_sampler.webp)

![スケジューラー](../images/13_scheduler.webp)

![ライブプレビュー · 基本生成](../images/08_generation_console.webp)

</details>

## 後処理 · ディテイラー

Hires fix の倍率を上げるほど画像が大きくなり、ノイズ除去を上げるほど元画像から変化します。ADetailer を有効にし、番号ごとに検出モデルとプロンプトを確認して「適用」を押します。処理は番号順です。メモリ警告が出たら解像度かバッチサイズを下げます。

空欄には入力側の条件が引き継がれます。星印は未適用の変更です。編集した各タブで <strong>適用</strong> を押し、ワークフローを保存します。顔だけを試すには 1 番だけを有効にし、Hires fix と Refiner をオフにして原本を選び、<strong>カスタム</strong> を押します。

スロットが切り替わるとプレビューを消去します。複数スロット使用時にフレームの出所が不明な場合は通知を出して処理を続けます。プレビューは長辺最大 4096 px で、保存サイズには影響しません。

![後処理をキャンセル · ADetailer プレビュー](../images/05_postprocess_progress.webp)

## 画像ギャラリー · 結果の保存先

「元のフォルダーを選択…」でフォルダーを指定し、「画像を復元」で既存の画像を読み込みます。「生成画像を読み込む」はキャンバスで生成した画像用です。「拡大表示」で拡大し、「ウィンドウに合わせる」で全体を表示します。後処理結果は「結果フォルダーを選択…」で保存先を指定します。一時ファイルは再起動時に消えることがあります。

指定した結果フォルダーには実行ごとにサブフォルダーが作られます。再起動後も比較するには、原本と結果を一時フォルダーの外に保存し、<strong>再起動後に履歴を復元</strong> を有効にします。通常生成の保存先は出力ノードが決めます。

ダブルクリックで大きく表示し、ホイールで拡大・縮小、ドラッグで移動します。**1:1** は実寸表示、**Esc** でパネルに戻ります。右クリックからコピーや画像情報の確認ができます。PNG を共有する前に埋め込まれたプロンプトを確認してください。

Nodes 2.0 で一覧に戻ると選択が解除されます。画像を開いて読み込みが終わってから **Original** か <strong>選択画像を後処理</strong> を使ってください。送信直前にも対象ファイルを確認します。

<details>
<summary>拡大表示 (以前の公開版)</summary>

![拡大表示](../images/07_view_larger.webp)

</details>

## 使い方

Visual Finisher は画像づくりに集中できるよう、よく使う操作をプレビューのそばにまとめています。結果を見ながら設定を調整できます。

## Memo · お知らせ

左側の Memo に設定やプロンプトを書き留めます。下書きはこのブラウザーに残ります。「ファイルに保存」で Memo001.txt をそのまま使うか、名前を変更します。「ユーザーフォルダー」の候補は UserMemo001.txt です。「ファイルを開く」で UTF-8 のテキストを開きます。

タイトルバーをドラッグして移動し、右下でサイズを変更します。通知は × で閉じるまで残ります。言語の変更は地球儀の横の Language から行います。

正常に停止した場合はステータス欄にのみ結果が表示されます。ComfyUIのエラーメッセージは通知ウィンドウに原文で表示されます。

<details>
<summary>Memo</summary>

![Memo](../images/11_memo.webp)

</details>

### 🌐 Language

先頭の 11 言語は ComfyUI と双方向に同期します。ウクライナ語はパネルのみ切り替えます。基本言語を選ぶと同期に戻ります。ブラウザーが選択を記憶し、未翻訳の項目は英語で表示します。

## ライセンスとお問い合わせ

標準版は [GNU AGPL-3.0](../../LICENSE) で無料公開しています。別途設計中の企業・研究機関向け Enterprise & Research Edition は最大 **200 億枚**の画像情報の管理を目標としています。商用ライセンス、導入、技術相談、共同開発については開発者にお問い合わせください。

Copyright (C) 2026 Taesoo Hong · [u/FOR_000](https://www.reddit.com/user/FOR_000/) · [flynbird-cyber](https://github.com/flynbird-cyber) · <for999dev@gmail.com>

関連プロジェクト · [Restore · AUTOMATIC1111](https://github.com/flynbird-cyber/Restore)

---

技術ガイド · [English](../reference/guide-en.md) · [한국어](../reference/guide-ko.md) · [開発履歴 (EN / 한국어)](../reference/history.md)

[リリースノート](RELEASE_NOTES.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
