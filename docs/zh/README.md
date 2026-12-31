# Visual Finisher for ComfyUI v3.21

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · 基本语言 · 简体中文</summary><p><a href="../../README.md">English</a> · <a href="../../README_KO.md">한국어</a> · <a href="../ja/README.md">日本語</a> · <a href="README.md"><strong>简体中文</strong></a><br><a href="../zh-TW/README.md">繁體中文</a> · <a href="../fr/README.md">Français</a> · <a href="../es/README.md">Español</a> · <a href="../ru/README.md">Русский</a><br><a href="../pt-BR/README.md">Português (Brasil)</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../it/README.md">Italiano</a></p></details></td><td valign="top"><a href="../uk/README.md">Українська</a></td></tr></table>

## 通知 · 下一版本发布预告

公告日期：2027 年 1 月 1 日

| 项目 | 内容 |
| --- | --- |
| 进度 | 全部功能已完成 90% 以上 |
| 剩余工作 | 添加便捷功能、基本测试 |
| 预计发布 | 2027 年 1 月 1 日起 5 天内 |
| 使用条件 | 免费 · 开源（AGPL-3.0） |
| 最新消息 | 本仓库的 [Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [Reddit FOR_000 个人主页](https://www.reddit.com/user/FOR_000/)的新帖子 |
| 意见反馈 | [GitHub Issues](https://github.com/flynbird-cyber/Visual-Finisher/issues) |

**主要变更**

| 项目 | 内容 |
| --- | --- |
| 支持的模型 | 9 种：SDXL（包含 Illustrious 和 Pony）、FLUX.1 Dev、FLUX.1 Schnell、Z-Image、Qwen-Image 2.1、Krea 2、MOSS-Image、Anima、SD 1.5 |
| 模型切换 | 自动配置工作流，保留各模型的提示词和设置 |
| 节点管理 | 按功能自动连接和移除节点 |
| LoRA | 最多保存 200 组，管理触发词 |
| ADetailer | 最多 200 个槽位 |
| Ultimate SD Upscale | 专属设置面板 |
| 图库 | 最多 2,000,000 张（目前 20,000 张） |
| 图像保存 | 11 种文件格式 |
| 设置保存 | 将当前设置保存为图片，用 COPY 还原 |
| 窗口整理 | 一键排列最小化的窗口和备忘录，并显示原来的位置 |
| 用户手册 | 从标题到对应功能位置的引导线 |
| 支持的语言 | 新增德语、印地语、波兰语和印尼语（共 16 种语言） |

⭐ 为本仓库点星有助于提前发布。

*具体内容在发布前可能会有变动。*

---

[发行说明](RELEASE_NOTES.md) · [下载 · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json)

在 ComfyUI 中将最多 **20,000 张已保存的图像**重新载入图库。选中一张即可放大或修饰，同时保留原图。这款免费开源扩展可直接恢复 PNG、JPEG 和 WebP 图像，无需加载模型或另装图库扩展。

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[下载高清视频](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38.6 MB

视频和截图中显示的 **v3.15.11** 是最终测试和调试前的开发版本。视频中展示的所有功能及其实现方式均与正式版 **v3.21** 相同。

![Visual Finisher · 图库](../images/01_hero.webp)

*各截图使用了不同的设置。安装后，面板会显示 v3.21。*

首次发布 2026-12-03 · 修订日期 2026-12-16 (KST)

## 安装

保存工作流和需要保留的临时结果，关闭 ComfyUI。从 [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) 下载 `Visual_Finisher_v3.21_Patch1.zip`，解压后将整个 `Visual-Finisher` 文件夹放入 `ComfyUI/custom_nodes`。确认下方路径中存在该文件，然后重启 ComfyUI，在浏览器中按 **Ctrl+F5**。

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

<details>
<summary>安装 · Git</summary>

`ComfyUI/custom_nodes/`

```sh
git clone https://github.com/flynbird-cyber/Visual-Finisher.git
```

</details>

### 更新

备份自行修改的示例并关闭 ComfyUI。将包括 `i18n` 在内的新文件覆盖到原安装目录。只保留一份安装，如有旧的 `ComfyUI-Restore-Studio` 文件夹，请移到 `ComfyUI/custom_nodes` 之外。重启后按 **Ctrl+F5**，在新标签页打开 [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) 查看默认设置。请使用副本测试旧工作流。

在兼容的旧工作流副本中选择<strong>设置八个槽位</strong>或<strong>添加 5–8</strong>。只改引导尺寸时，在各标签页修改该字段并点击<strong>应用</strong>。点击<strong>默认值</strong>还会重置其他字段。旧节点的转换取决于 ComfyUI 的支持情况。

仓库中 `workflows/legacy/` 文件夹内的[工作流](../../workflows/legacy/Restore_Studio_SDXL-v2.05.json)仅适用于 Restore Studio v2.05。Visual Finisher v3.21 不支持此工作流。

## 恢复图像

打开带有 **Save Image** 或 **Preview Image** 节点的工作流。点击工具栏上的 **Visual Finisher** 并选择输出节点。检查<strong>源文件夹设置</strong>，首次测试时将<strong>恢复图像数量</strong>设为 1 至 3，点击<strong>恢复图像</strong>。默认从 `ComfyUI/output` 读取，最近修改的图像排在前面，每页最多 20 张。

<details>
<summary>恢复图像 · 输出节点 · 后处理所选图像 (上一公开版本)</summary>

![恢复图像](../images/02_gallery_restore.webp)

![ComfyUI · 输出节点](../images/03_canvas_integration.webp)

![后处理所选图像](../images/04_selection_toolbox.webp)

[上一公开版本 · MP4 (24 s · 1.2 MB)](https://raw.githubusercontent.com/flynbird-cyber/Visual-Finisher/main/docs/media/visual-finisher-demo.mp4)

</details>

## 快速开始

打开随附的 Advanced 工作流，在“检查点”中选择已安装的 SDXL 模型。先关闭 Hires fix，在“风格”中选择示例，再点击“生成图像”。在“最新批次”中查看结果。

新的高级工作流默认使用“超级跑车 00 - 原版”。可选择 00 至 05。比较 04 和 02 的原始画风时，可暂时关闭 ADetailer，避免写实修饰影响效果。

### ✦ 运行后处理

选中一张图片。“自动高清修复”会在本次处理中加入 Hires fix，“自定义”只执行已勾选的步骤。对比“处理前”和“处理后”，用“另存为…”保存。也可以右键点击图片，在菜单中选择“另存为…”。

每次都从选中的文件开始放大。连续放大 2 倍时，尺寸为 **1360 × 768 → 2720 × 1536 → 5440 × 3072**。对比时请重新选择原图。显存估算会考虑批大小和可用显存，必要时请降低分辨率、倍率或批大小。

### 模型目录

请自行准备 SDXL 模型。要使用全部四项预设修复功能，请安装 **ComfyUI Impact Pack**、**Impact Subpack** 和下方四个检测模型。可用 ComfyUI Manager 安装扩展节点，也可放入 `ComfyUI/custom_nodes`。重启后重新打开工作流，点击锁定的行查看缺失项。

| 设置 | 模型 | 文件夹 |
| --- | --- | --- |
| 检查点 | `zavychromaxl_v100.safetensors` | `ComfyUI/models/checkpoints/` |
| 1 · 面部 | `face_yolov8m.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 2 · 手部 | `hand_yolov8s.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 3 · 全身 | `person_yolov8m-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| 4 · 服装 | `deepfashion2_yolov8s-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| 实时预览 | `taesdxl_decoder.pth` | `ComfyUI/models/vae_approx/` |

在兼容路径上选择<strong>勾选以连接</strong>。面板会列出缺失项和已安装的替代模型。依赖齐全后取消自动跳过，手动跳过的设置保持不变。可在画布上用 **Ctrl+Z** 撤销连接，用 **Ctrl+Y** 重做。

## 编辑提示词 · 风格

左侧输入想画的内容，右侧输入要避免的元素。点击“应用”或按 Ctrl+Enter 应用。在画布上按 Ctrl+Z 可撤销。Esc 保留草稿并收起编辑器，“取消”会丢弃修改。

在高级工作流的画布上直接输入或粘贴普通提示词时，只有编辑的一侧（正向或负向）会关闭动态提示词。生成图像即可查看效果。重新打开对应开关即可继续使用原来的动态提示词。

“＋ 添加风格”将当前提示词对加入已打开的风格集合。“风格文件”可切换集合。要单独保存提示词对，请选择“默认文件夹”或“用户文件夹”。

在编辑器内按 **Ctrl+S** 可单独保存一对提示词，不会应用到画布。只读 CSV 可导入为 JSON 副本。仅切换文件会保留画布上的提示词。在默认文件夹确认删除文件时，文件内的全部条目也将删除。

| 文件夹 | 默认文件夹 | 用户文件夹 |
| --- | --- | --- |
| `ComfyUI/user/default/Visual-Finisher/styles/` | `Style001.json` | `UserStyle001.json` |
| `ComfyUI/user/default/Visual-Finisher/memos/` | `Memo001.txt` | `UserMemo001.txt` |

### 示例

超级跑车 00 - 原版 · 超级跑车 01 - 3D 渲染 · 超级跑车 02 - 水彩 · 超级跑车 03 - 油画 · 超级跑车 04 - 动漫 · 超级跑车 05 - 赛博朋克

<details>
<summary>编辑提示词 · 风格文件</summary>

![编辑提示词](../images/09_prompts.webp)

![风格](../images/10_styles.webp)

</details>

## 生成设置

设置宽度和高度。批次数决定运行次数，批次大小决定每次生成的图片数。要比较不同设置，请关闭“随机种子”并使用相同的种子。“■ 停止当前任务”停止当前轮次，“■ 停止整批”也会停止本批的剩余任务。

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

<details>
<summary>采样器名称 · 调度器 · 实时预览</summary>

![采样器名称](../images/12_sampler.webp)

![调度器](../images/13_scheduler.webp)

![实时预览 · 基础生成](../images/08_generation_console.webp)

</details>

## 后处理 · 细节修复

Hires fix 的“缩放比例”决定放大倍数，“降噪”越高，图像变化可能越大。开启 ADetailer，按编号设置检测模型和提示词，点击“应用”。启用的编号依次执行。出现显存警告时请降低分辨率或减小批量大小。

空白提示词继承相应的输入条件。星号表示有修改尚未应用。在每个修改过的标签页点击<strong>应用</strong>，再保存工作流。要单独测试面部修复，只开启第 1 项，关闭 Hires fix 和 Refiner，选中原图并点击<strong>自定义</strong>。

切换修复项时会清除上一项的预览。启用多项但无法识别画面来源时，面板会提示并继续处理。预览图长边最大为 4096 像素，不影响保存尺寸。

![取消后处理 · ADetailer 预览](../images/05_postprocess_progress.webp)

## 图库 · 结果存储

用“选择源文件夹…”选择文件夹，点击“恢复图像”载入已有图片。画布生成的图片用“载入已生成图像”载入。“放大查看”可放大，“适应窗口”显示整张图片。用“选择结果文件夹…”设置后处理结果的保存位置。临时文件可能在重启时被清除。

每次运行都会在指定的结果文件夹下创建子文件夹。若要在重启后继续比较，请将原图和结果都存放在临时文件夹之外，并开启<strong>重启后恢复历史记录</strong>。常规生成图像的存储位置由输出节点决定。

双击打开大图，滚轮缩放，放大后拖动平移。**1:1** 显示实际像素，**Esc** 返回面板。右键可复制图像或查看元数据。分享 PNG 前请检查其中的提示词。

在 Nodes 2.0 中返回缩略图列表会清除上次选择。打开图像并等它加载完毕，再使用 **Original** 或<strong>后处理所选图像</strong>。提交前会再次确认目标文件。

<details>
<summary>放大查看 (上一公开版本)</summary>

![放大查看](../images/07_view_larger.webp)

</details>

## 用户手册

Visual Finisher 将常用工具放在预览图旁，让你专注于图像创作，边看效果边调整参数。

## Memo · 通知

点击左侧的 Memo 可记录设置、提示词和想法。草稿保存在当前浏览器中。点击“保存文件”后可使用 Memo001.txt 或自定义文件名。“用户文件夹”建议使用 UserMemo001.txt。“打开文件”可打开 UTF-8 文本。

拖动标题栏移动窗口，拖动右下角调整大小。通知会保留到你点击 ×。在地球图标旁的 Language 处切换语言。

正常停止时，结果只显示在状态栏中。通知窗口会显示 ComfyUI 发来的错误消息原文。

<details>
<summary>Memo</summary>

![Memo](../images/11_memo.webp)

</details>

### 🌐 Language

第一个选择框中的 11 种语言与 ComfyUI 双向同步。乌克兰语只切换面板语言。重新选择基本语言即可恢复同步。浏览器会记住选择，缺少的译文显示为英语。

## 许可与联系

标准版按 [GNU AGPL-3.0](../../LICENSE) 免费提供。独立的企业与研究版仍在设计中，目标是管理最多 **200 亿张图像的记录**。如需商业许可、部署、技术咨询或合作，请联系开发者。

Copyright (C) 2026 Taesoo Hong · [u/FOR_000](https://www.reddit.com/user/FOR_000/) · [flynbird-cyber](https://github.com/flynbird-cyber) · <for999dev@gmail.com>

相关项目 · [Restore · AUTOMATIC1111](https://github.com/flynbird-cyber/Restore)

---

技术指南 · [English](../reference/guide-en.md) · [한국어](../reference/guide-ko.md) · [开发记录 (EN / 한국어)](../reference/history.md)

[发行说明](RELEASE_NOTES.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
