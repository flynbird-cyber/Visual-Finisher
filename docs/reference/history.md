# Visual Finisher for ComfyUI v3.21

🌐 Language · [User guide](../../README.md) · [Release notes](../../RELEASE_NOTES.md)

[English guide](guide-en.md) · [한국어 사용 설명서](guide-ko.md)

## English

**Restore the gallery and finish one image at a time.** Open a compatible workflow, click **Restore Images** and pick a thumbnail. The gallery can load up to 20,000 saved images. You can inspect them without a checkpoint. To process one, choose an installed model and a workflow with the required stages.

![Restored gallery with thumbnails and page controls](../../docs/images/01_hero.webp)

### Choose how to finish the image

- **Auto Hires** includes Hires fix for this run, even if its box is clear. It keeps your other selections. **Custom** runs exactly the checked stages. Both leave the saved switches in place.
- **Sampler** and **Scheduler** apply to base generation and Hires fix together. Change the eight detailers independently on the canvas. The included example starts all ten with Euler a and Karras.
- Watch **ADetailer** work in the preview, compare **Before** and **After**, then use **Save as…** or right-click the image to save it. Copy results out of temporary storage before restarting.

![ADetailer preview during post-processing](../../docs/images/05_postprocess_progress.webp)

### Prompts and tools

Edit the positive and negative prompts side by side. A manual edit to a standard prompt on the Advanced canvas turns off Dynamic Prompts for that side. The six built-in examples update with the panel. Selecting an example changes the prompts. Opening a saved workflow preserves its current text and custom styles.

**User Manual**, **Memo** and notices open in movable windows. Use the globe beside **Language** to find the selector in any language. The screenshots show the v3.15.11 development build. The installed version is **v3.21**.

<details>
<summary>Development history through v3.15.11 · earlier example counts and defaults</summary>

**v3.15.11** Sampler and Scheduler apply to both base generation and Hires fix, even when Hires fix is off. Adjust each of the eight detailers separately on the canvas. All ten start with Euler a (euler_ancestral) and Karras (karras).

**v3.15.10** closes the two settings columns with a horizontal divider above **Run Post-Processing**. A 40 px gap separates the post-processing buttons from **Load Generated Images**.

**v3.15.9** splits panel post-processing into **Auto Hires** and **Custom**. Auto Hires includes Hires fix once at the current scale, even when unchecked. Custom follows the current switches. Both keep your workflow settings and share one cancellation control. The memory check uses the stages chosen for this run.

**v3.15.8** shows the current examples first in saved workflows without changing prompt text or user style files. Restore controls have a blue outline and a larger button with a history icon. Detailer actions sit below the model selector.

**v3.15.7** gives the Memo editor a dark gray background, light text and a visible caret. Quick start in all 12 languages now explains both ways to save an image. Use the **Save as…** button or right-click the image and choose **Save as…**.

**v3.15.6** ships six Supercar examples in order from 00 to 05. Original uses the previous Cinematic composition, followed by 3D Render, Watercolor, Oil Painting, Anime and Cyberpunk. All six specify a jacket fastened to the throat and add negative prompts for fused subjects, feet and heels. Anime uses drawing techniques without specifying a country. Open the bundled Advanced workflow in a fresh tab for the new defaults. Saved projects and personal style files retain their own lists.

**v3.15.5** keeps normal stops in the status line and ignores empty notifications. The notice window displays original ComfyUI errors, including validation details. Reports of the same failure from live execution and history count once per job. When details are missing, the panel explains this in the selected language.

**v3.15.4** adds `bad position` after `bad scale` in all eleven Supercar negative prompts, including the standard and dynamic defaults.

**v3.15.3** keeps `bad anatomy` and adds `bad figure, bad body fit, bad scale` to all eleven Supercar negative prompts. The standard and dynamic inputs start with the same revised negative prompt. Saved workflows keep their original text.

**v3.15.2** includes Supercar 00–10 in both the Advanced workflow and the panel. Open the new bundled workflow to start with 00. The eleven names follow your panel language. Saved workflows retain their own prompts and style lists. The style file is optional.

**v3.15.1** uses the standard prompt you edit directly on the Advanced canvas. Editing only the positive prompt turns off only its Dynamic Prompts switch. The negative prompt works independently. Turn the switch back on to use the stored dynamic text. Opening a saved workflow preserves its switches. For text entered before updating, turn off the corresponding switch once or paste the text again.

**v3.15** adds movable windows for the user manual, notes and notices. Open the manual or memo at the top left. Notes are independent of workflows. Save them as UTF-8 text files in the fixed folder or your own folder.

**v3.14.3** adds a white globe and the fixed English label **Language** before both language selectors. The selectors move to the right.

**v3.14.2** fixes a stale selection in Nodes 2.0. After returning to the grid, **Original** and canvas post-processing no longer use the last image you opened. Visual Finisher checks the selected file again before submitting a job. Single-image nodes still work directly.

**v3.14.1** keeps the prompt editor open when you cancel **Load file**. Both prompts and pending edits stay in place. Esc in the editor still hides it, and its own Cancel button still discards the draft.

**Style files** adds named prompt pairs, search, file switching and CSV / JSON import. The fixed default folder suggests `Style001.json`. The native user save dialog suggests `UserStyle001.json`. The two sequences are independent. You can rename and delete files in the fixed dialog without leaving that directory. A deletion confirmation applies to the entire file.

**Edit Prompts** opens separate, auto-sizing positive and negative fields. Hide the editor to keep a draft, save or load a pair as a JSON file, and choose **Apply** to update the current canvas. Save the workflow separately in ComfyUI to persist the edit in its file.

On wide screens the title line is centered between Edit Prompts and the globe. The language and storage controls align with the style field and image tools. Both storage buttons stay together with space before the close button.

The title, version and author links share one line. The language selectors have extra space before them. Both Detailer prompt fields expand and shrink with the text.

The connection error now uses the registered node name **Visual Finisher · Base Image** in all 12 languages. The Korean memory warning uses the spelling **ComfyUI**.

</details>

### Languages in v3.21

Eleven basic languages sync with ComfyUI. Ukrainian is available separately for the panel. The last choice is saved immediately. Missing translations use English. Install the complete ZIP including the `i18n` folder. The approved Advanced workflow, connections and prompts are unchanged.

### Included features

- **Edit and run from one panel.** Choose the output by node ID, name and filename prefix. Set the checkpoint, dimensions, aspect ratio, steps, CFG and seed. The right side groups Generation Settings, Post-Processing and Detailer. Both **FreeU V2** switches sit below **ADetailer** and control the base and Hires paths independently.
- **Use up to eight detailers.** The first row contains slots 1–4 and the second contains 5–8. Each slot has its own detector, positive and negative prompts and node settings. A blank prompt inherits the corresponding input. Enabled slots run in ascending order, each receiving the previous result. Click **Apply** in each edited tab before running. An asterisk marks pending edits.
- **Track each correction.** Direct generation and post-processing show live previews when the server provides frames. The panel clears the previous slot’s preview and filters late frames. If several slots are enabled and the sender cannot be identified, processing continues with a notice. The longest preview edge can reach 4096 px. Output resolution is independent.
- **Check the next size.** Generation starts from the base dimensions. Repeated post-processing starts from the selected image. The estimate accounts for simultaneous batch size and available GPU memory when assessing risk. Higher warnings let you return to settings or continue with the chosen dimensions. These estimates cannot guarantee that a job will fit in memory.
- **Connect optional features.** In a supported workflow, select the output and check a feature marked **Check to connect**. The panel shows missing components and their folders and lets you choose an installed substitute. Install dependencies separately. On the canvas, **Ctrl+Z** undoes one connection operation and **Ctrl+Y** restores it.
- **Control a batch.** **Stop Current** skips one run. **Stop Entire Batch** stops the remaining runs in that batch. The summary distinguishes completed, cancelled, failed and unsubmitted runs. **Cancel** is available during post-processing when ComfyUI supports cancellation by job.
- **Inspect the results.** Completed images now fit the window like live previews. Compare **Before** and **After** at **1:1**, pan or fit to the window. Save temporary results you want to keep before restarting.

### Examples and defaults

The Advanced SDXL example starts with **Supercar 00 - Original** in both the standard and dynamic prompt fields. Switch styles from the panel to compare all six examples.

The defaults are 1360×768 (85:48), 47 steps, CFG 7, Euler a, Karras, a random seed and batch size 1. Supply your own models.

- Base FreeU starts on. Hires fix starts off. Enlargement uses 2×, 10 steps and 0.10 denoise. Post-processing FreeU and Refiner start off.
- Both Dynamic Prompts switches start on when available. With the required nodes and detectors installed, slots 1–4 start on and run in order from face to hands, whole person and clothing. Slots 5–8 start off with blank prompts.
- The workflow bypasses optional branches missing Impact Pack, Impact Subpack or Dynamic Prompts. Follow the locked row’s instructions, restart the server and reopen the workflow. Manual bypasses are preserved.

The Advanced file saves **guide size 1024 and max size 1024** in all eight slots. New slots and **Defaults** in an eight-slot chain use a guide size of 1024 when the node permits it. The node defines the editable range. Reopening a saved workflow preserves existing custom values. The counter shows **4 / 8** when all four default slots are enabled. Check the result and any empty-mask notice to confirm detection.

### Fixes and upgrades

- The first generation and the first run after turning random mode back on use a fresh seed. Repeated post-processing refreshes random seeds and can reuse matching saved Dynamic Prompts text even when metadata contains a `NaN` cache marker. The original PNG remains unchanged.
- Checks for active models and disconnected outputs run before submission. Progress and final counts reflect cancellations, including runs that finish while a stop is pending.
- Only the ZIP name carries the version. Save workflows and temporary results, stop ComfyUI and overwrite the files in the same `Visual-Finisher` folder. Restart and press **Ctrl+F5**. The panel uses `web/studio.js` and `web/studio.css`. Leftover hash-named test scripts are excluded from loading.
- Open a fresh Advanced example for the new presets. On compatible saved graphs, use **Set up eight slots** or **Add 5–8** on a copy. Older node conversion depends on ComfyUI support. To change only guide size, edit the field in each tab and click **Apply**. Save the workflow afterwards.

## 한국어

**갤러리를 복원하고 원하는 한 장을 골라 후처리하세요.** 호환되는 워크플로를 열고 **이미지 복원**을 누른 뒤 썸네일을 선택합니다. 최대 20,000장을 불러와 체크포인트 없이 살펴볼 수 있습니다. 후처리에는 설치된 모델과 필요한 단계가 연결된 워크플로가 필요합니다.

![복원된 갤러리의 썸네일과 페이지 이동 버튼](../../docs/images/01_hero.webp)

### 후처리 방법 선택

- **오토 하이레스**는 Hires fix가 꺼져 있어도 이번 실행에만 포함합니다. 다른 선택은 그대로 유지합니다. **개인설정**은 체크한 단계만 실행합니다. 두 방식 모두 저장된 스위치 상태를 유지합니다.
- **샘플러**와 **스케줄러**는 기본 생성과 하이레스에 함께 적용됩니다. 디테일러 8개는 캔버스에서 각각 조정합니다. 동봉 예제의 열 곳 모두 오일러 A와 카라스가 기본입니다.
- **ADetailer** 미리보기에서 보정 과정을 확인하고 **처리 전**과 **처리 후**를 비교합니다. **다른 이름으로 저장**을 누르거나 이미지를 마우스 오른쪽 버튼으로 눌러 저장하세요. 임시 폴더의 결과는 재시작 전에 따로 보관하세요.

![후처리 도중 얼굴 보정 미리보기](../../docs/images/05_postprocess_progress.webp)

### 프롬프트와 편의 기능

긍정·부정 프롬프트를 좌우로 나란히 편집합니다. 고급형 캔버스에서 일반 프롬프트를 직접 수정하면 해당 쪽의 동적 프롬프트가 꺼집니다. 내장 예제 6종은 패널과 함께 갱신됩니다. 예제를 선택하면 프롬프트가 바뀝니다. 기존 워크플로를 열 때는 현재 문구와 사용자 스타일이 유지됩니다.

**사용 설명서**, **Memo(메모)**, 알림창은 원하는 위치로 옮길 수 있습니다. 어느 언어에서든 지구본 옆 **Language(언어)**에서 언어를 바꿉니다. 사진은 v3.15.11 개발판에서 촬영했으며 설치본은 **v3.21**입니다.

<details>
<summary>v3.15.11까지의 개발 이력 · 이전 예제 수와 기본값 포함</summary>

**v3.15.11** 샘플러와 스케줄러를 선택하면 기본 생성과 하이레스에 함께 적용됩니다. 하이레스가 꺼져 있어도 설정값은 바뀌며 스위치는 그대로 유지됩니다. 디테일러 8개는 캔버스에서 각각 조정합니다. 모두 오일러 A(euler_ancestral)와 카라스(karras)가 기본값입니다.

**v3.15.10**에서는 **후처리 실행** 제목 위에 가로선을 넣어 생성 설정과 후처리 두 열의 아래쪽을 마감했습니다. 후처리 버튼 묶음과 **생성 이미지 불러오기** 사이에 버튼 한 개 높이인 40픽셀의 여백을 뒀습니다.

**v3.15.9**에서는 후처리 실행을 **오토 하이레스**와 **개인설정**으로 나눴습니다. 왼쪽 버튼은 Hires fix가 꺼져 있어도 이번 작업에 현재 배율로 한 번 적용하고, 오른쪽 버튼은 체크한 단계만 실행합니다. 두 방식 모두 기존 설정을 유지하며 실행 중에는 취소 버튼이 나타납니다. 메모리 경고는 해당 작업의 예상 해상도를 기준으로 표시합니다.

**v3.15.8**에서는 기존 워크플로에도 최신 예제를 먼저 표시합니다. 현재 프롬프트와 사용자 스타일 파일을 유지합니다. 복원 영역에 파란 테두리를 두르고 복원 버튼에 시계 아이콘을 붙여 크기를 키웠습니다. 디테일러의 기본값·취소·적용은 검출 모델 아래로 옮겼습니다.

**v3.15.7**에서는 메모 입력창을 진한 회색 배경과 밝은 글자로 바꾸고 입력 커서와 선택 영역의 색을 조정했습니다. 12개 언어의 빠른 시작에 상단 저장 버튼과 이미지 우클릭 메뉴로 저장하는 두 가지 방법을 안내합니다.

**v3.15.6**에서는 슈퍼카 예제를 00 오리지널, 01 3D 렌더링, 02 수채화, 03 유화, 04 애니메이션, 05 사이버펑크 순서로 정리했습니다. 이전 시네마틱을 오리지널로 바꿔 기본값으로 지정했습니다. 여섯 예제에 목까지 잠근 재킷을 명시하고 인물과 차량의 융합, 발과 하이힐의 변형을 줄이기 위한 부정 문구를 추가했습니다. 애니메이션에서 국가 지정 표현을 뺐습니다. 동봉한 고급형을 새 탭에서 열면 바뀐 기본값을 확인할 수 있습니다. 저장된 작업과 사용자 스타일 파일은 기존 목록을 유지합니다.

**v3.15.5**에서는 정상 중지 결과를 상태줄에만 표시하고 빈 알림을 걸러냅니다. ComfyUI가 보낸 오류 원문과 입력 검증 세부 내용을 알림창에 표시합니다. 같은 작업의 실패가 실시간 신호와 실행 기록에 중복으로 들어와도 한 번만 집계합니다. 상세 메시지가 없으면 선택한 언어로 안내합니다.

**v3.15.4**에서는 슈퍼카 11종의 부정 프롬프트에서 `bad scale` 뒤에 `bad position`을 추가했습니다. 일반 입력과 동적 입력의 기본값에도 반영했습니다.

**v3.15.3**에서는 슈퍼카 11종의 부정 프롬프트에 기존 `bad anatomy`를 유지하고 `bad figure, bad body fit, bad scale`을 추가했습니다. 일반 입력과 동적 입력에 같은 시작 문구를 넣었습니다. 기존에 저장한 워크플로는 원래 문구를 유지합니다.

**v3.15.2**에서는 고급형 워크플로와 패널에 슈퍼카 00~10번을 내장했습니다. 별도 스타일 파일을 열지 않아도 동봉한 워크플로에서 00번으로 시작합니다. 11종의 이름은 패널 언어에 맞춰 표시됩니다. 이전에 저장한 워크플로의 문구와 자체 예제 목록은 유지됩니다.

**v3.15.1**에서는 고급형 캔버스의 일반 프롬프트를 직접 편집하면 다음 생성부터 그 문구를 사용합니다. 긍정과 부정 중 편집한 쪽만 동적 프롬프트가 꺼집니다. 다시 켜면 기존 동적 문구를 사용할 수 있습니다. 저장된 워크플로를 열 때는 스위치 상태를 유지합니다. 업데이트 전에 입력한 문구를 쓰려면 해당 스위치를 한 번 끄거나 문구를 다시 붙여 넣으세요.

**v3.15**에서는 왼쪽 위의 사용 설명서와 메모, 이동식 알림창을 추가했습니다. 메모는 워크플로와 별도로 보존하며 기본 폴더나 사용자 폴더에 UTF-8 텍스트 파일로 저장할 수 있습니다.

**v3.14.3**에서는 두 언어 선택창 앞에 흰색 지구본과 영문 **Language**를 고정 표시하고 선택창을 오른쪽으로 옮겼습니다.

**v3.14.2**에서 Nodes 2.0의 썸네일 목록으로 돌아간 뒤 이전 사진이 계속 선택되는 문제를 수정했습니다. 여러 장을 표시하는 노드에서는 확대된 사진을 확인한 뒤 원본 보기와 후처리를 실행합니다. 후처리 요청을 보내기 직전에도 같은 파일인지 확인합니다. 사진이 한 장이면 기존처럼 바로 실행할 수 있습니다.

**v3.14.1**에서 **파일 열기**를 취소해도 프롬프트 편집창과 입력 중인 두 문구가 그대로 유지됩니다. 편집창에서 직접 Esc를 누르면 창만 접히고, 편집창의 취소 버튼을 누르면 초안을 버립니다.

**스타일 파일**에서 원하는 프롬프트 쌍을 이름으로 저장하고 검색하거나 파일 전체를 교체할 수 있습니다. CSV / JSON 가져오기도 지원합니다. 고정된 기본 폴더는 `Style001.json`, 사용자 폴더는 `UserStyle001.json`부터 독립적으로 번호를 붙입니다. 기본 폴더 안에서 파일 이름 변경과 삭제가 가능합니다. 삭제를 확인하면 해당 파일에 있는 모든 스타일이 삭제됩니다.

**프롬프트 편집**을 누르면 길이에 따라 늘어나는 포지티브·네거티브 편집창이 열립니다. 브라우저에 초안이 임시 저장되며 두 문구를 JSON 파일 하나로 저장하거나 열 수 있습니다. **적용**을 누르면 캔버스에 반영됩니다. 워크플로 파일에 남기려면 ComfyUI에서 따로 저장하세요.

넓은 화면에서 제품명 줄은 프롬프트 편집 버튼과 지구본 사이의 중앙에 놓입니다. 언어 표시와 결과 보관 영역은 스타일 입력칸과 이미지 도구 모음의 왼쪽에 맞췄습니다. 결과 보관 버튼 두 개를 한 줄에 배치하고 닫기 버튼과 간격을 두었습니다.

제품명과 버전, 제작자 링크를 한 줄에 표시하고 언어 선택창 앞에 여백을 두었습니다. 디테일러의 긍정·부정 프롬프트 입력칸은 내용에 맞춰 높이가 바뀝니다.

12개 언어의 연결 오류 안내에 실제 노드 이름 **Visual Finisher · Base Image**를 적용했습니다. 한국어 메모리 경고창은 **ComfyUI**로 표기를 통일했습니다.

</details>

### v3.21 다국어 기능

기본언어 11개는 ComfyUI와 양방향 연동합니다. 추가언어 우크라이나어는 피니셔에만 적용합니다. 마지막 선택을 즉시 저장하며 빠진 문구는 영어로 표시합니다. `i18n` 폴더를 포함한 ZIP 전체를 설치하세요. 고급형 기준 워크플로와 연결, 프롬프트는 그대로 유지했습니다.

### 포함된 기능

- **패널에서 설정과 실행을 함께 관리합니다.** 노드 번호·이름·파일명 접두어로 출력을 구분하고 체크포인트, 해상도, 화면비, 스텝, CFG, 시드를 설정합니다. 오른쪽을 생성 설정·후처리·디테일러 세 열로 나눴습니다. **ADetailer** 아래에 **FreeU V2** 스위치 두 개를 모아 기본 생성과 고해상도 보정 경로를 각각 제어합니다.
- **디테일러를 최대 8개까지 사용합니다.** 첫 줄은 1~4번, 둘째 줄은 5~8번입니다. 각 탭에 검출 모델, 긍정·부정 프롬프트와 노드 설정을 따로 지정합니다. 문구를 비운 쪽은 기존 입력을 이어받습니다. 켜진 번호만 오름차순으로 앞 결과를 이어받아 처리합니다. 별표가 남은 탭은 실행 전에 각각 **적용**을 누르세요.
- **보정 대상을 미리보기에서 확인합니다.** 서버가 프레임을 보내면 직접 생성과 후처리에서 실시간으로 표시합니다. 디테일러가 전환될 때 이전 화면을 비우고 늦게 도착한 프레임을 걸러냅니다. 여러 번호를 켠 상태에서 출처를 확인할 수 없으면 안내를 표시하고 처리를 계속합니다. 미리보기의 긴 변은 최대 4096화소입니다. 실제 출력 해상도는 별도로 지정합니다.
- **다음 출력 크기를 미리 확인합니다.** 직접 생성은 기본 해상도, 누적 후처리는 선택한 이미지 크기를 기준으로 계산합니다. 동시 배치 크기와 조회 가능한 그래픽 메모리를 고려해 위험도를 표시합니다. 경고가 뜨면 설정으로 돌아가거나 지정한 크기 그대로 진행할 수 있습니다. 실제 메모리 사용량은 모델과 환경에 따라 달라집니다.
- **선택 기능을 자동 연결합니다.** 지원하는 워크플로우에서 출력을 고른 뒤 **체크하면 자동 연결**이 표시된 기능을 켭니다. 누락된 항목과 설치 폴더를 확인하고 이미 설치한 대체 모델을 선택할 수 있습니다. 필요한 파일은 별도로 설치합니다. 캔버스에서 **Ctrl+Z**로 한 번의 연결을 되돌리고 **Ctrl+Y**로 다시 적용합니다.
- **배치 실행을 제어합니다.** **현재 생성 중지**는 한 회차를 건너뛰고 **배치 전체 중지**는 해당 배치의 남은 회차를 중지합니다. 종료 시 완료·취소·실패·미제출 회차를 구분합니다. ComfyUI가 작업별 취소를 지원하면 실행 중 **후처리 취소**를 사용할 수 있습니다.
- **결과를 비교합니다.** 완료 이미지에도 미리보기와 같은 화면 맞춤을 적용합니다. **처리 전**과 **처리 후**에서 **1:1**로 같은 부분을 확인하고, 이미지를 끌어 이동하거나 화면에 맞춥니다. 보관할 임시 결과는 재시작 전에 저장합니다.

### 예제와 기본값

고급형 SDXL의 일반·동적 프롬프트에는 **슈퍼카 00 - 오리지널**이 들어 있습니다. 패널의 스타일 메뉴에서 6종을 바꿔 가며 비교할 수 있습니다.

기본 설정은 1360×768(85:48), 47스텝, CFG 7, Euler a, Karras, 랜덤 시드, 배치 크기 1입니다. 필요한 모델은 별도로 준비하세요.

- 기본 FreeU는 켜져 있고 Hires fix는 꺼져 있습니다. 확대는 2배, 10스텝, 디노이즈 0.10입니다. 후처리 FreeU와 Refiner는 꺼져 있습니다.
- 긍정·부정 동적 프롬프트는 사용 가능할 때 모두 켜집니다. 필요한 노드와 검출 모델이 있으면 1~4번이 켜지고 얼굴, 손, 인물 전체, 의상 순서로 보정합니다. 5~8번은 꺼져 있고 전용 문구가 비어 있습니다.
- Impact Pack, Impact Subpack, Dynamic Prompts 중 미설치 항목에 해당하는 경로를 자동 우회합니다. 잠긴 항목의 안내에 따라 설치하고 서버를 재시작한 뒤 워크플로우를 다시 여세요. 직접 우회한 노드는 그대로 유지합니다.

고급형 파일의 1~8번은 **기준 크기 1024, 최대 크기 1024**로 저장했습니다. 8개 구성에서 새 노드를 추가하거나 **기본값**을 누르면 노드가 허용하는 경우 기준 크기를 1024로 설정합니다. 편집 범위는 노드가 정합니다. 저장한 워크플로우를 다시 열면 기존 사용자 설정이 유지됩니다. 기본 보정 4개가 모두 켜지면 **4 / 8**로 표시됩니다. 검출 여부는 결과 이미지와 빈 마스크 안내를 함께 확인하세요.

### 오류 수정과 이전 방법

- 첫 생성과 랜덤 모드를 다시 켠 직후부터 새 시드를 사용합니다. 반복 후처리에서는 랜덤 시드를 갱신합니다. 메타데이터에 `NaN` 캐시 표시값이 있어도 조건이 맞는 동적 프롬프트 문구를 재사용할 수 있습니다. 원본 PNG는 그대로 유지합니다.
- 제출 전에 활성 모델과 출력 연결을 확인합니다. 취소된 회차와 중지 요청 중 완료된 회차를 구분해 진행률과 최종 집계에 반영합니다.
- 설치 ZIP 이름에만 판 번호를 붙입니다. 워크플로우와 임시 결과를 저장하고 ComfyUI를 종료한 뒤 같은 `Visual-Finisher` 폴더에 덮어쓰세요. 서버를 재시작하고 **Ctrl+F5**를 누릅니다. 패널은 `web/studio.js`와 `web/studio.css`를 사용하며 이전 시험판의 해시형 스크립트는 불러오지 않습니다.
- 새 기본값은 동봉된 고급형 예제에서 확인합니다. 호환되는 기존 워크플로우는 사본에서 **디테일러 8개 구성** 또는 **5~8번 추가**를 사용합니다. 구버전 노드의 전환 범위는 ComfyUI 지원에 따라 달라집니다. 기준 크기만 바꾸려면 각 탭에서 해당 값만 수정하고 **적용**을 누른 뒤 저장합니다.
