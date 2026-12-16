# Visual Finisher for ComfyUI v3.21 · 版本說明

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · 基本語言 · 繁體中文</summary><p><a href="../../RELEASE_NOTES.md">English</a> · <a href="../../RELEASE_NOTES_KO.md">한국어</a> · <a href="../ja/RELEASE_NOTES.md">日本語</a> · <a href="../zh/RELEASE_NOTES.md">简体中文</a><br><a href="RELEASE_NOTES.md"><strong>繁體中文</strong></a> · <a href="../fr/RELEASE_NOTES.md">Français</a> · <a href="../es/RELEASE_NOTES.md">Español</a> · <a href="../ru/RELEASE_NOTES.md">Русский</a><br><a href="../pt-BR/RELEASE_NOTES.md">Português (Brasil)</a> · <a href="../tr/RELEASE_NOTES.md">Türkçe</a> · <a href="../it/RELEASE_NOTES.md">Italiano</a></p></details></td><td valign="top"><a href="../uk/RELEASE_NOTES.md">Українська</a></td></tr></table>

[使用指南](README.md) · [下載 · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json)

首次發布 2026-12-03 · 修訂日期 2026-12-16 (KST)

> **v3.21 · Patch 1** — 使用「另存新檔」變更檔名時會保留原圖的副檔名。如果先前將 PNG 存成 `02`，請在 Windows 中按 F2，將檔名改為 `02.png`。

選取已儲存的影像，只做需要的修復，再與原圖比較。編輯提示詞、產生影像和後處理都能在預覽圖旁完成。

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[下載高畫質影片](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38.6 MB

影片與螢幕截圖中顯示的 **v3.15.11** 是最終測試與除錯前的開發版本。影片中展示的所有功能及其實作方式均與正式版 **v3.21** 相同。

![Visual Finisher · 圖庫](../images/01_hero.webp)

*各張螢幕截圖使用不同的設定。安裝後，面板會顯示 v3.21。*

## v3.21 更新內容

### 還原影像 · 圖庫

在 ComfyUI 中將最多 **20,000 張已儲存的影像**重新載入圖庫。選一張進行放大或修飾，同時保留原圖。這款免費的開放原始碼擴充功能可直接還原 PNG、JPEG 和 WebP 影像，無須載入模型或另裝圖庫套件。

開啟含有 **Save Image** 或 **Preview Image** 節點的工作流程。按工具列上的 **Visual Finisher** 並選取輸出節點。檢查<strong>來源資料夾設定</strong>，初次測試時將<strong>還原影像數量</strong>設為 1 至 3，按下<strong>還原影像</strong>。預設從 `ComfyUI/output` 讀取，最近修改的影像排在前面，每頁最多 20 張。

每次執行都會在指定的結果資料夾建立子資料夾。若要在重新啟動後繼續比較，請將原圖和成果都存放在暫存資料夾以外的位置，並開啟<strong>重新啟動後還原歷程記錄</strong>。一般產生的影像由輸出節點決定儲存位置。

### ✦ 執行後處理

即使未勾選 Hires fix，<strong>自動高畫質修復</strong>也會以目前倍率在這次執行加入該步驟。<strong>自訂</strong>只會執行已勾選的步驟。兩種模式都會保留開關設定。若 ComfyUI 支援個別取消工作，可按<strong>取消後處理</strong>停止目前的處理。

每次都從選取的檔案開始放大。連續放大 2 倍時，尺寸為 **1360 × 768 → 2720 × 1536 → 5440 × 3072**。比較時請重新選取原圖。估算會考量批次大小與可用顯示記憶體，必要時請降低解析度、倍率或批次大小。

![取消後處理 · ADetailer 預覽](../images/05_postprocess_progress.webp)

### 取樣器名稱 · 排程器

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

### 編輯提示詞 · 風格檔案

正負提示詞可左右並排編輯。在 Advanced 畫布上修改一般提示詞，只會關閉該側的動態提示詞。六個範例與個人檔案分開更新。取消選取檔案時，編輯器仍會開啟。

超級跑車 00 - 原版 · 超級跑車 01 - 3D 渲染 · 超級跑車 02 - 水彩 · 超級跑車 03 - 油畫 · 超級跑車 04 - 動漫 · 超級跑車 05 - 賽博龐克

### 細節修復 · 即時預覽

八個修復項目依編號執行。模型齊全時預設開啟 1 至 4，關閉 5 至 8 並將提示詞留空。計數代表已啟用的項目數。請查看遮罩和結果影像，確認是否成功偵測。

切換修復項目時會清除上一項預覽。啟用多個項目卻無法辨識畫面來源時，面板會通知並繼續處理。預覽圖長邊最多 4096 像素，不影響儲存尺寸。

在相容的路徑上選取<strong>勾選以連接</strong>。面板會列出缺少的元件和已安裝的替代模型。相依元件齊備後會取消自動略過，手動略過的設定保留。可在畫布上用 **Ctrl+Z** 復原連線變更，用 **Ctrl+Y** 重做。

### 使用手冊 · Memo · Language

<strong>使用手冊</strong>、**Memo** 和通知視窗都能移動並調整大小。正常停止顯示於狀態列，相同的錯誤會合併。無論選取何種語言，白色地球圖示和 **Language** 都維持不變。

第一個選單中的 11 種語言與 ComfyUI 雙向同步。選擇烏克蘭語只會切換面板語言。重新選取基本語言即可恢復同步。瀏覽器會記住選擇，尚未翻譯的內容以英文顯示。

### 產生設定 · ComfyUI

<strong>■ 停止目前工作</strong>停止目前這一次執行，<strong>■ 停止整批</strong>也會停止本批次剩餘的工作。統計分別列出已完成、已取消、失敗與未送出的次數，並計入等待取消期間完成的工作。

首次執行和重新開啟隨機模式時會產生新種子。即使 PNG 含有 `NaN` 標記，只要條件相符，重複處理時也能沿用已儲存的動態提示詞。原圖保持不變。送出前會檢查使用中的模型和輸出路徑。

在 Nodes 2.0 中返回縮圖清單會清除上次的選取狀態。開啟影像並等候載入完成，再使用 **Original** 或<strong>後處理所選影像</strong>。送出前會再次確認目標檔案。

## 安裝 · 更新

儲存工作流程和需要保留的暫存成果，關閉 ComfyUI。從 [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) 下載 `Visual_Finisher_v3.21_Patch1.zip`，解壓縮後將整個 `Visual-Finisher` 資料夾放入 `ComfyUI/custom_nodes`。確認下方路徑中有這個檔案，重新啟動 ComfyUI，並在瀏覽器中按 **Ctrl+F5**。

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

備份自行修改的範例並關閉 ComfyUI。將包含 `i18n` 的新檔案覆蓋至原安裝資料夾。只保留一份安裝，若有舊的 `ComfyUI-Restore-Studio` 資料夾，請移至 `ComfyUI/custom_nodes` 以外的位置。重新啟動後按 **Ctrl+F5**，在新分頁開啟 [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) 查看預設值。請以副本測試舊工作流程。

在相容的舊工作流程副本中選取<strong>設定八個槽位</strong>或<strong>添加 5–8</strong>。若只要變更引導尺寸，在各分頁修改該欄位並按<strong>應用</strong>。按下<strong>預設值</strong>也會重設其他欄位。舊節點的轉換取決於 ComfyUI 的支援程度。

---

技術指南 · [English](../reference/guide-en.md) · [한국어](../reference/guide-ko.md) · [開發紀錄 (EN / 한국어)](../reference/history.md)

[使用指南](README.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
