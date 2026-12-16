# Visual Finisher for ComfyUI v3.21 · 发行说明

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · 基本语言 · 简体中文</summary><p><a href="../../RELEASE_NOTES.md">English</a> · <a href="../../RELEASE_NOTES_KO.md">한국어</a> · <a href="../ja/RELEASE_NOTES.md">日本語</a> · <a href="RELEASE_NOTES.md"><strong>简体中文</strong></a><br><a href="../zh-TW/RELEASE_NOTES.md">繁體中文</a> · <a href="../fr/RELEASE_NOTES.md">Français</a> · <a href="../es/RELEASE_NOTES.md">Español</a> · <a href="../ru/RELEASE_NOTES.md">Русский</a><br><a href="../pt-BR/RELEASE_NOTES.md">Português (Brasil)</a> · <a href="../tr/RELEASE_NOTES.md">Türkçe</a> · <a href="../it/RELEASE_NOTES.md">Italiano</a></p></details></td><td valign="top"><a href="../uk/RELEASE_NOTES.md">Українська</a></td></tr></table>

[使用指南](README.md) · [下载 · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json)

首次发布 2026-12-03 · 修订日期 2026-12-16 (KST)

> **v3.21 · Patch 1** — 使用“另存为”更改文件名时会保留原图的扩展名。如果之前将 PNG 存为 `02`，请在 Windows 中按 F2，将其重命名为 `02.png`。

选择已保存的图像，只做需要的修复，然后与原图对比。提示词编辑、生成和后处理都可以在预览图旁完成。

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[下载高清视频](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38.6 MB

视频和截图中显示的 **v3.15.11** 是最终测试和调试前的开发版本。视频中展示的所有功能及其实现方式均与正式版 **v3.21** 相同。

![Visual Finisher · 图库](../images/01_hero.webp)

*各截图使用了不同的设置。安装后，面板会显示 v3.21。*

## v3.21 更新内容

### 恢复图像 · 图库

在 ComfyUI 中将最多 **20,000 张已保存的图像**重新载入图库。选中一张即可放大或修饰，同时保留原图。这款免费开源扩展可直接恢复 PNG、JPEG 和 WebP 图像，无需加载模型或另装图库扩展。

打开带有 **Save Image** 或 **Preview Image** 节点的工作流。点击工具栏上的 **Visual Finisher** 并选择输出节点。检查<strong>源文件夹设置</strong>，首次测试时将<strong>恢复图像数量</strong>设为 1 至 3，点击<strong>恢复图像</strong>。默认从 `ComfyUI/output` 读取，最近修改的图像排在前面，每页最多 20 张。

每次运行都会在指定的结果文件夹下创建子文件夹。若要在重启后继续比较，请将原图和结果都存放在临时文件夹之外，并开启<strong>重启后恢复历史记录</strong>。常规生成图像的存储位置由输出节点决定。

### ✦ 运行后处理

即使未勾选 Hires fix，<strong>自动高清修复</strong>也会按当前倍率在本次运行中加入该步骤。<strong>自定义</strong>仅执行已勾选的步骤。两种模式均保留开关设置。若 ComfyUI 支持单独取消任务，可点击<strong>取消后处理</strong>停止当前处理。

每次都从选中的文件开始放大。连续放大 2 倍时，尺寸为 **1360 × 768 → 2720 × 1536 → 5440 × 3072**。对比时请重新选择原图。显存估算会考虑批大小和可用显存，必要时请降低分辨率、倍率或批大小。

![取消后处理 · ADetailer 预览](../images/05_postprocess_progress.webp)

### 采样器名称 · 调度器

采样器和调度器的选择会同时应用于基础生成和 Hires fix。即使 Hires fix 已关闭，设置也会更新，开关保持关闭。请在画布上分别调整 8 个细节修复节点。默认值均为 Euler a（euler_ancestral）和 Karras（karras）。

ZIP 内含一个 Advanced 工作流，模型需单独准备。默认开启基础生成的 FreeU V2 和两个可用的动态提示词开关，关闭 Hires fix、Refiner 及后处理的 FreeU V2。

| 设置 | 默认值 |
| --- | --- |
| 分辨率 | 1360 × 768 (85:48) |
| 步数 / CFG | 47 / 7 |
| 随机种子 | 开启 |
| 批次数 / 批次大小 | 1 / 1 |
| 采样器名称 / 调度器 | Euler a (`euler_ancestral`) / Karras (`karras`) |
| Hires fix | 关闭 · 缩放比例 2× · 高清步数 10 · 降噪 0.10 |
| ADetailer | 1–4 开启 · 5–8 关闭 · 引导尺寸 1024 / 最大尺寸 1024 |

### 编辑提示词 · 风格文件

正负提示词可左右并排编辑。在 Advanced 画布上修改普通提示词，只会关闭对应一侧的动态提示词。六个示例和个人文件分别更新。取消选择文件时，编辑器保持打开。

超级跑车 00 - 原版 · 超级跑车 01 - 3D 渲染 · 超级跑车 02 - 水彩 · 超级跑车 03 - 油画 · 超级跑车 04 - 动漫 · 超级跑车 05 - 赛博朋克

### 细节修复 · 实时预览

八个修复项按编号依次执行。模型齐全时，默认开启 1 至 4，关闭 5 至 8 且提示词留空。计数表示已开启的项数。请查看蒙版和结果图像确认是否检测成功。

切换修复项时会清除上一项的预览。启用多项但无法识别画面来源时，面板会提示并继续处理。预览图长边最大为 4096 像素，不影响保存尺寸。

在兼容路径上选择<strong>勾选以连接</strong>。面板会列出缺失项和已安装的替代模型。依赖齐全后取消自动跳过，手动跳过的设置保持不变。可在画布上用 **Ctrl+Z** 撤销连接，用 **Ctrl+Y** 重做。

### 用户手册 · Memo · Language

<strong>用户手册</strong>、**Memo** 和通知窗口都可以移动和调整大小。正常停止显示在状态栏，相同的错误会合并。不论选择何种语言，白色地球图标和 **Language** 都保持不变。

第一个选择框中的 11 种语言与 ComfyUI 双向同步。乌克兰语只切换面板语言。重新选择基本语言即可恢复同步。浏览器会记住选择，缺少的译文显示为英语。

### 生成设置 · ComfyUI

<strong>■ 停止当前任务</strong>停止当前一次执行，<strong>■ 停止整批</strong>还会停止本批次余下的任务。统计时分别列出完成、取消、失败及未提交的次数，并计入等待取消时已完成的任务。

首次运行和重新开启随机模式时会生成新种子。即使 PNG 含有 `NaN` 标记，只要条件匹配，重复处理也能复用已保存的动态提示词。原图保持不变。提交前会检查使用中的模型和输出路径。

在 Nodes 2.0 中返回缩略图列表会清除上次选择。打开图像并等它加载完毕，再使用 **Original** 或<strong>后处理所选图像</strong>。提交前会再次确认目标文件。

## 安装 · 更新

保存工作流和需要保留的临时结果，关闭 ComfyUI。从 [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) 下载 `Visual_Finisher_v3.21_Patch1.zip`，解压后将整个 `Visual-Finisher` 文件夹放入 `ComfyUI/custom_nodes`。确认下方路径中存在该文件，然后重启 ComfyUI，在浏览器中按 **Ctrl+F5**。

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

备份自行修改的示例并关闭 ComfyUI。将包括 `i18n` 在内的新文件覆盖到原安装目录。只保留一份安装，如有旧的 `ComfyUI-Restore-Studio` 文件夹，请移到 `ComfyUI/custom_nodes` 之外。重启后按 **Ctrl+F5**，在新标签页打开 [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) 查看默认设置。请使用副本测试旧工作流。

在兼容的旧工作流副本中选择<strong>设置八个槽位</strong>或<strong>添加 5–8</strong>。只改引导尺寸时，在各标签页修改该字段并点击<strong>应用</strong>。点击<strong>默认值</strong>还会重置其他字段。旧节点的转换取决于 ComfyUI 的支持情况。

---

技术指南 · [English](../reference/guide-en.md) · [한국어](../reference/guide-ko.md) · [开发记录 (EN / 한국어)](../reference/history.md)

[使用指南](README.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
