# Visual Finisher for ComfyUI v3.21

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · 基本語言 · 繁體中文</summary><p><a href="../../README.md">English</a> · <a href="../../README_KO.md">한국어</a> · <a href="../ja/README.md">日本語</a> · <a href="../zh/README.md">简体中文</a><br><a href="README.md"><strong>繁體中文</strong></a> · <a href="../fr/README.md">Français</a> · <a href="../es/README.md">Español</a> · <a href="../ru/README.md">Русский</a><br><a href="../pt-BR/README.md">Português (Brasil)</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../it/README.md">Italiano</a></p></details></td><td valign="top"><a href="../uk/README.md">Українська</a></td></tr></table>

## 通知 · 下一版本推出預告

公告日期：2027 年 1 月 1 日

| 項目 | 內容 |
| --- | --- |
| 進度 | 全部功能已完成 90% 以上 |
| 剩餘工作 | 加入便利功能、基本測試 |
| 預計推出 | 2027 年 1 月 1 日起 5 天內 |
| 使用條件 | 免費 · 開放原始碼（AGPL-3.0） |
| 最新消息 | 本儲存庫的 [Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [Reddit FOR_000 個人檔案](https://www.reddit.com/user/FOR_000/)的新貼文 |
| 意見回饋 | [GitHub Issues](https://github.com/flynbird-cyber/Visual-Finisher/issues) |

**主要變更**

| 項目 | 內容 |
| --- | --- |
| 支援的模型 | 9 種：SDXL（包含 Illustrious 與 Pony）、FLUX.1 Dev、FLUX.1 Schnell、Z-Image、Qwen-Image 2.1、Krea 2、MOSS-Image、Anima、SD 1.5 |
| 模型切換 | 自動設定工作流程，保留各模型的提示詞與設定 |
| 節點管理 | 依功能自動連接與移除節點 |
| LoRA | 最多儲存 200 組，管理觸發詞 |
| ADetailer | 最多 200 個欄位 |
| Ultimate SD Upscale | 專屬設定面板 |
| 圖庫 | 最多 2,000,000 張（目前 20,000 張） |
| 影像儲存 | 11 種檔案格式 |
| 設定保存 | 將目前設定存成圖片，用 COPY 還原 |
| 視窗整理 | 一鍵排列最小化的視窗與備忘錄，並顯示原本的位置 |
| 使用手冊 | 從標題到對應功能位置的引導線 |
| 支援的語言 | 新增德語、印地語、波蘭語和印尼語（共 16 種語言） |

⭐ 為本儲存庫加上星號，有助於提早推出。

*詳細內容在推出前可能會有變動。*

---

[版本說明](RELEASE_NOTES.md) · [下載 · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json)

在 ComfyUI 中將最多 **20,000 張已儲存的影像**重新載入圖庫。選一張進行放大或修飾，同時保留原圖。這款免費的開放原始碼擴充功能可直接還原 PNG、JPEG 和 WebP 影像，無須載入模型或另裝圖庫套件。

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[下載高畫質影片](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38.6 MB

影片與螢幕截圖中顯示的 **v3.15.11** 是最終測試與除錯前的開發版本。影片中展示的所有功能及其實作方式均與正式版 **v3.21** 相同。

![Visual Finisher · 圖庫](../images/01_hero.webp)

*各張螢幕截圖使用不同的設定。安裝後，面板會顯示 v3.21。*

首次發布 2026-12-03 · 修訂日期 2026-12-16 (KST)

## 安裝

儲存工作流程和需要保留的暫存成果，關閉 ComfyUI。從 [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) 下載 `Visual_Finisher_v3.21_Patch1.zip`，解壓縮後將整個 `Visual-Finisher` 資料夾放入 `ComfyUI/custom_nodes`。確認下方路徑中有這個檔案，重新啟動 ComfyUI，並在瀏覽器中按 **Ctrl+F5**。

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

<details>
<summary>安裝 · Git</summary>

`ComfyUI/custom_nodes/`

```sh
git clone https://github.com/flynbird-cyber/Visual-Finisher.git
```

</details>

### 更新

備份自行修改的範例並關閉 ComfyUI。將包含 `i18n` 的新檔案覆蓋至原安裝資料夾。只保留一份安裝，若有舊的 `ComfyUI-Restore-Studio` 資料夾，請移至 `ComfyUI/custom_nodes` 以外的位置。重新啟動後按 **Ctrl+F5**，在新分頁開啟 [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) 查看預設值。請以副本測試舊工作流程。

在相容的舊工作流程副本中選取<strong>設定八個槽位</strong>或<strong>添加 5–8</strong>。若只要變更引導尺寸，在各分頁修改該欄位並按<strong>應用</strong>。按下<strong>預設值</strong>也會重設其他欄位。舊節點的轉換取決於 ComfyUI 的支援程度。

儲存庫中 `workflows/legacy/` 資料夾內的[工作流程](../../workflows/legacy/Restore_Studio_SDXL-v2.05.json)僅適用於 Restore Studio v2.05。Visual Finisher v3.21 不支援此工作流程。

## 還原影像

開啟含有 **Save Image** 或 **Preview Image** 節點的工作流程。按工具列上的 **Visual Finisher** 並選取輸出節點。檢查<strong>來源資料夾設定</strong>，初次測試時將<strong>還原影像數量</strong>設為 1 至 3，按下<strong>還原影像</strong>。預設從 `ComfyUI/output` 讀取，最近修改的影像排在前面，每頁最多 20 張。

<details>
<summary>還原影像 · 輸出節點 · 後處理所選影像 (上一個公開版本)</summary>

![還原影像](../images/02_gallery_restore.webp)

![ComfyUI · 輸出節點](../images/03_canvas_integration.webp)

![後處理所選影像](../images/04_selection_toolbox.webp)

[上一個公開版本 · MP4 (24 s · 1.2 MB)](https://raw.githubusercontent.com/flynbird-cyber/Visual-Finisher/main/docs/media/visual-finisher-demo.mp4)

</details>

## 快速入門

開啟隨附的 Advanced 工作流程，在「檢查點」選擇已安裝的 SDXL 模型。先關閉 Hires fix，在「風格」選擇範例，按下「產生影像」。在「最新批次」查看成果。

新的進階工作流程預設使用「超級跑車 00 - 原版」。可選擇 00 至 05。比較 04 和 02 的原始畫風時，可暫時關閉 ADetailer，避免寫實修飾影響效果。

### ✦ 執行後處理

選取一張圖。「自動高畫質修復」會在本次處理中加入 Hires fix，「自訂」只執行已勾選的步驟。比較「處理前」和「處理後」，用「另存新檔…」儲存。也可以在圖片上按滑鼠右鍵，從選單中選擇「另存新檔…」。

每次都從選取的檔案開始放大。連續放大 2 倍時，尺寸為 **1360 × 768 → 2720 × 1536 → 5440 × 3072**。比較時請重新選取原圖。估算會考量批次大小與可用顯示記憶體，必要時請降低解析度、倍率或批次大小。

### 模型資料夾

請自行準備 SDXL 模型。若要使用全部四個預設修復步驟，請安裝 **ComfyUI Impact Pack**、**Impact Subpack** 及下方四個偵測模型。可透過 ComfyUI Manager 安裝額外節點，或放入 `ComfyUI/custom_nodes`。重新啟動後再開啟工作流程，點選鎖定的項目即可查看缺少的元件。

| 設定 | 模型 | 資料夾 |
| --- | --- | --- |
| 檢查點 | `zavychromaxl_v100.safetensors` | `ComfyUI/models/checkpoints/` |
| 1 · 臉部 | `face_yolov8m.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 2 · 手部 | `hand_yolov8s.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 3 · 全身 | `person_yolov8m-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| 4 · 服裝 | `deepfashion2_yolov8s-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| 即時預覽 | `taesdxl_decoder.pth` | `ComfyUI/models/vae_approx/` |

在相容的路徑上選取<strong>勾選以連接</strong>。面板會列出缺少的元件和已安裝的替代模型。相依元件齊備後會取消自動略過，手動略過的設定保留。可在畫布上用 **Ctrl+Z** 復原連線變更，用 **Ctrl+Y** 重做。

## 編輯提示詞 · 風格

左側輸入想要的內容，右側輸入要避免的元素。按下「應用」或 Ctrl+Enter 套用。在畫布按 Ctrl+Z 可復原。Esc 保留草稿並收合編輯器，「取消」會捨棄變更。

在進階工作流程的畫布上直接輸入或貼上一般提示詞時，只有編輯的那一側（正向或負向）會關閉動態提示詞。產生圖片即可查看效果。重新開啟對應的開關即可繼續使用原本的動態提示詞。

「＋ 新增風格」將目前的提示詞組加入已開啟的風格集。「風格檔案」可切換風格集。若要單獨儲存一組提示詞，請選擇「預設資料夾」或「使用者資料夾」。

在編輯器內按 **Ctrl+S** 可單獨儲存一對提示詞，畫布內容不會改變。唯讀 CSV 可匯入成 JSON 副本。只切換檔案時，畫布上的提示詞會保留。在預設資料夾確認刪除檔案後，該檔案內的所有項目也會刪除。

| 資料夾 | 預設資料夾 | 使用者資料夾 |
| --- | --- | --- |
| `ComfyUI/user/default/Visual-Finisher/styles/` | `Style001.json` | `UserStyle001.json` |
| `ComfyUI/user/default/Visual-Finisher/memos/` | `Memo001.txt` | `UserMemo001.txt` |

### 範例

超級跑車 00 - 原版 · 超級跑車 01 - 3D 渲染 · 超級跑車 02 - 水彩 · 超級跑車 03 - 油畫 · 超級跑車 04 - 動漫 · 超級跑車 05 - 賽博龐克

<details>
<summary>編輯提示詞 · 風格檔案</summary>

![編輯提示詞](../images/09_prompts.webp)

![風格](../images/10_styles.webp)

</details>

## 產生設定

設定寬度和高度。批次數決定執行次數，批次大小決定每次產生的張數。比較不同設定時，請關閉「隨機種子」並使用相同的種子。「■ 停止目前工作」停止這一輪，「■ 停止整批」也會停止這一批剩餘的工作。

取樣器和排程器的選擇會同時套用至基本生成和 Hires fix。即使 Hires fix 已關閉，設定也會更新，開關維持關閉。請在畫布上分別調整 8 個細節修復節點。預設值均為 Euler a（euler_ancestral）和 Karras（karras）。

ZIP 內含一個 Advanced 工作流程，模型需另行準備。預設開啟基本產生的 FreeU V2 和兩個可用的動態提示詞開關，關閉 Hires fix、Refiner 及後處理的 FreeU V2。

| 設定 | 預設值 |
| --- | --- |
| 解析度 | 1360 × 768 (85:48) |
| 步數 / CFG | 47 / 7 |
| 隨機種子 | 開啟 |
| 批次數 / 批次大小 | 1 / 1 |
| 取樣器名稱 / 排程器 | Euler a (`euler_ancestral`) / Karras (`karras`) |
| Hires fix | 關閉 · 縮放比例 2× · 高清步數 10 · 降噪 0.10 |
| ADetailer | 1–4 開啟 · 5–8 關閉 · 引導尺寸 1024 / 最大尺寸 1024 |

<details>
<summary>取樣器名稱 · 排程器 · 即時預覽</summary>

![取樣器名稱](../images/12_sampler.webp)

![排程器](../images/13_scheduler.webp)

![即時預覽 · 基礎產生](../images/08_generation_console.webp)

</details>

## 後處理 · 細節修復

Hires fix 的「縮放比例」決定放大倍數，「降噪」越高，影像變化可能越大。開啟 ADetailer，依編號設定偵測模型和提示詞，按下「應用」。啟用的編號會依序執行。出現記憶體警告時請降低解析度或減少每批張數。

空白提示詞沿用對應的輸入條件。星號表示還有變更尚未套用。在每個修改過的分頁按<strong>應用</strong>，再儲存工作流程。若只要測試臉部修復，僅開啟第 1 項，關閉 Hires fix 和 Refiner，選取原圖並按<strong>自訂</strong>。

切換修復項目時會清除上一項預覽。啟用多個項目卻無法辨識畫面來源時，面板會通知並繼續處理。預覽圖長邊最多 4096 像素，不影響儲存尺寸。

![取消後處理 · ADetailer 預覽](../images/05_postprocess_progress.webp)

## 圖庫 · 結果儲存

用「選擇來源資料夾…」選擇資料夾，按下「還原影像」載入現有圖片。用「載入已產生影像」載入畫布產生的圖片。「放大查看」可放大，「符合視窗大小」顯示整張圖片。用「選擇結果資料夾…」指定後製成果的位置。暫存檔可能在重新啟動時清除。

每次執行都會在指定的結果資料夾建立子資料夾。若要在重新啟動後繼續比較，請將原圖和成果都存放在暫存資料夾以外的位置，並開啟<strong>重新啟動後還原歷程記錄</strong>。一般產生的影像由輸出節點決定儲存位置。

按兩下開啟大圖，以滾輪縮放，放大後拖曳平移。**1:1** 顯示實際像素，**Esc** 返回面板。按右鍵可複製影像或查看中繼資料。分享 PNG 前請先檢查內嵌的提示詞。

在 Nodes 2.0 中返回縮圖清單會清除上次的選取狀態。開啟影像並等候載入完成，再使用 **Original** 或<strong>後處理所選影像</strong>。送出前會再次確認目標檔案。

<details>
<summary>放大查看 (上一個公開版本)</summary>

![放大查看](../images/07_view_larger.webp)

</details>

## 使用手冊

Visual Finisher 將常用工具放在預覽圖旁，讓你專心創作影像，邊看成果邊調整設定。

## Memo · 通知

按左側的 Memo 記下設定、提示詞和想法。草稿保存在這個瀏覽器中。按下「儲存檔案」後可接受 Memo001.txt 或自訂檔名。「使用者資料夾」建議使用 UserMemo001.txt。「開啟檔案」可開啟 UTF-8 文字檔。

拖曳標題列移動視窗，拖曳右下角調整大小。通知會保留到你按下 ×。在地球圖示旁的 Language 切換語言。

正常停止時，結果只會顯示在狀態列。通知視窗會顯示 ComfyUI 傳來的錯誤訊息原文。

<details>
<summary>Memo</summary>

![Memo](../images/11_memo.webp)

</details>

### 🌐 Language

第一個選單中的 11 種語言與 ComfyUI 雙向同步。選擇烏克蘭語只會切換面板語言。重新選取基本語言即可恢復同步。瀏覽器會記住選擇，尚未翻譯的內容以英文顯示。

## 授權與聯絡方式

標準版依 [GNU AGPL-3.0](../../LICENSE) 免費提供。獨立的企業與研究版仍在設計階段，目標為管理最多 **200 億張影像的紀錄**。如需商業授權、部署、技術諮詢或合作，請聯絡開發者。

Copyright (C) 2026 Taesoo Hong · [u/FOR_000](https://www.reddit.com/user/FOR_000/) · [flynbird-cyber](https://github.com/flynbird-cyber) · <for999dev@gmail.com>

相關專案 · [Restore · AUTOMATIC1111](https://github.com/flynbird-cyber/Restore)

---

技術指南 · [English](../reference/guide-en.md) · [한국어](../reference/guide-ko.md) · [開發紀錄 (EN / 한국어)](../reference/history.md)

[版本說明](RELEASE_NOTES.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
