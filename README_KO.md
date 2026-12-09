# Visual Finisher for ComfyUI

![README 조회수](https://visitor-badge.laobi.icu/badge?page_id=flynbird-cyber.Visual-Finisher&left_text=README%20views) [![AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue)](LICENSE)

**Output Gallery Recovery & Post-Processing for ComfyUI.** **ComfyUI**에서 이미지를 배치로 생성하고, 저장한 이미지를 최대 **20,000장**까지 갤러리로 복원하거나 선택한 이미지를 후처리·검수하는 무료 오픈소스 확장 기능입니다.

[설치](#설치) · [업데이트](#visual-finisher-업데이트) · [첫 복원](#첫-복원) · [시연](#시연-영상) · [English](README.md)

[v2.05 릴리스 노트](https://github.com/flynbird-cyber/Visual-Finisher/releases/tag/v2.05) · [상업 라이선스 문의](#개발자-및-문의) · [협업 문의 환영](#개발자-및-문의)

![일반판에서 저장 이미지 385장을 복원한 Visual Finisher 갤러리와 후처리 패널](https://github.com/user-attachments/assets/46ca25fd-eb2c-4288-9eee-a839a54fa015)

*일반판 출시 빌드에서 저장 이미지 385장을 복원한 화면입니다.*

<a name="빠른-시작"></a>

## 설치

1. ComfyUI를 종료합니다.
2. 다음 방법 중 하나를 선택합니다. 공식 설치 파일은 이 GitHub 저장소에서 받을 수 있습니다.
   - **릴리스 ZIP** — [일반판 설치 ZIP](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v2.05/Visual-Finisher-v2.05-Standard.zip)을 받고 압축을 풉니다. `Visual-Finisher` 폴더를 `ComfyUI/custom_nodes`에 넣습니다.
   - **Git** — `ComfyUI/custom_nodes`에서 터미널을 열고 `git clone https://github.com/flynbird-cyber/Visual-Finisher.git`을 실행합니다.
3. `Visual-Finisher` 폴더 바로 아래에 `__init__.py`가 있는지 확인합니다. 설치 폴더는 한 개만 둡니다.

### Visual Finisher 업데이트

1. 보관할 임시 결과를 저장한 뒤 ComfyUI를 종료합니다.
2. 이전 Visual Finisher 폴더만 `ComfyUI/custom_nodes` 밖으로 옮깁니다. 폴더 이름은 `Visual-Finisher` 또는 `ComfyUI-Restore-Studio`일 수 있습니다.
3. 위 ZIP 또는 Git 설치 절차를 따릅니다. 저장한 폴더 설정과 유효한 복원 수량은 업데이트 후에도 사용합니다.

### 설치 또는 업데이트 직후 재시작

ComfyUI를 재시작하고 브라우저 탭에서 **Ctrl+F5**를 누릅니다. 캔버스 상단의 **Visual Finisher**로 패널을 열고, 패널 오른쪽 위 **×**로 기존 워크플로우 캔버스로 돌아갑니다.

패널 제목 옆에 **v2.05**가 표시되면 설치 버전을 확인한 것입니다.

## 첫 복원

1. 후처리 단계가 연결된 워크플로우를 엽니다. 동봉 예제는 [Restore_Studio_SDXL-v2.05.json](workflows/Restore_Studio_SDXL-v2.05.json)입니다. `ComfyUI/models/checkpoints`에 있는 SDXL 체크포인트를 **Base SDXL · Select checkpoint**에서 선택하고 긍정·부정 프롬프트를 입력합니다.
2. 캔버스에서 **Visual Finisher**를 엽니다. 처음이라 저장 이미지가 없으면 PNG, JPEG 또는 WebP를 `ComfyUI/output`에 넣습니다.
3. **복원할 이미지 수**(Images to Restore)를 입력하고 **이미지 복원**(Restore Images)을 누릅니다. 기본값은 **20,000장**, 범위는 **1–20,000장**이며, 페이지당 썸네일을 최대 **20장** 표시합니다. 최근 수정된 파일부터 불러옵니다.
4. 다른 폴더를 쓰려면 **원본 폴더 설정**(Source Folder Settings)에서 현재 경로를 눌러 시스템 폴더 선택 창을 엽니다. **기본 폴더 사용**(Use Default Folder)은 ComfyUI 출력 폴더로 돌아갑니다. 선택한 출력 노드에 이미 나온 이미지는 **생성 이미지 불러오기**(Load Generated Images)로 가져옵니다.

방금 생성한 이미지나 실수로 **실행**을 눌러 사라진 이미지를 찾으려면 복원 수량을 **1–3장**으로 시작하세요. 그사이 더 많은 파일이 저장됐다면 수량을 늘리면 됩니다.

## 선택한 이미지 후처리

1. 동봉된 SDXL 예제는 **Hires fix**가 기본으로 켜져 있습니다. 복원한 썸네일을 하나 선택하고 **✦ 후처리 실행**(Run Post-Processing)을 누릅니다.
2. 완료되면 **결과 이미지**(Result Images)에서 **처리 전**(Before)과 **처리 후**(After)로 원본과 결과를 비교합니다. **이미지 갤러리**(Image Gallery)로 돌아가면 마지막으로 선택한 이미지와 페이지를 다시 볼 수 있습니다.

## 시연 영상

갤러리를 복원하고, 선택한 이미지를 후처리한 뒤 처리 전후를 비교하는 시연입니다.

https://github.com/user-attachments/assets/5589fc06-82ba-49ed-aa74-67aaec8acc5b

[MP4 내려받기 (24초 · 1.2MB)](https://raw.githubusercontent.com/flynbird-cyber/Visual-Finisher/main/docs/media/visual-finisher-demo.mp4)

## 자세한 사용법

**결과 이미지**(Result Images) 탭에서 결과를 확인합니다. **처리 전**과 **처리 후**로 원본과 후처리 결과를 한 단계씩 오갑니다. 패널에 **원본**(Original) 또는 **결과 3 / 5**처럼 현재 위치가 표시됩니다. **이미지 갤러리**(Image Gallery)는 마지막으로 선택한 이미지와 페이지로 돌아갑니다. 패널에서 이미지 위의 휠을 돌려 확대·축소하고, 확대된 이미지를 끌어 이동합니다. 이미지를 더블클릭하거나 **⛶ 크게 보기**(View Larger)를 누르면 검수창이 열립니다. 이미지에 포인터를 올리면 휠 확대·축소와 더블클릭 안내가 두 줄로 표시됩니다. 검수창에서 **↑** 키로 확대하고 **↓** 키로 축소합니다. **1:1**은 실제 픽셀 크기, **화면 맞춤**(Fit to Window)은 이미지 전체를 창에 맞춰 표시합니다. 이미지를 한 번 클릭하면 두 보기 사이를 전환합니다. 이미지를 더블클릭하거나 `Esc` 또는 **×** 버튼을 누르면 패널로 돌아가 같은 이미지에서 보던 확대율과 위치를 복원합니다. **ComfyUI 캔버스로 돌아가기**(Back to ComfyUI Canvas)를 누르면 캔버스로 바로 이동합니다. 좌우 방향키로 이미지를 바꿀 수 있으며, 선택한 썸네일은 노란색 테두리로 표시합니다. 썸네일은 왼쪽부터 표시하고 이미지 이동과 페이지 조작은 오른쪽 끝에 배치합니다. 페이지 번호를 입력하면 해당 페이지로 바로 이동합니다. **Page Up**과 **Page Down**은 이전·다음 페이지, **Home**과 **End**는 첫·마지막 페이지로 이동합니다. 썸네일 갤러리에 포커스가 있으면 키보드에서도 사용할 수 있습니다.

이미지를 우클릭하면 **다른 이름으로 저장**… (Save as…), **이미지 복사**(Copy image), **원본 크기로 보기**(View at 1:1), **이미지 정보**(Image information)를 사용할 수 있습니다.

<details>
<summary>스크린샷 더 보기</summary>

![비주얼 피니셔 패널과 이미지 갤러리](docs/images/01_hero.webp)

![저장 이미지를 복원한 갤러리](docs/images/02_gallery_restore.webp)

![ComfyUI 캔버스의 비주얼 피니셔 도구와 복원된 썸네일](docs/images/03_canvas_integration.webp)

![ComfyUI 선택 도구 모음의 선택 이미지 후처리 버튼](docs/images/04_selection_toolbox.webp)

![후처리 진행률과 ADetailer 미리보기](docs/images/05_postprocess_progress.webp)

![화면 맞춤과 1:1 버튼이 있는 이미지 검수 화면](docs/images/07_view_larger.webp)

![비주얼 피니셔의 배치 생성 진행률과 중지 버튼](docs/images/08_generation_console.webp)

</details>

## 패널에서 이미지 생성

1. 워크플로우를 연 뒤 Visual Finisher를 엽니다. **Save Image** 또는 **Preview Image** 노드가 여러 개라면 검수할 출력 노드를 패널에서 선택합니다.
2. **배치 횟수**(Batch Count)는 ComfyUI 실행 큐에 넣을 실행 횟수이고 **배치 크기**(Batch Size)는 한 번에 생성할 이미지 수입니다. 배치 횟수는 ComfyUI 도구 모음과 연동합니다. 배치 크기는 선택한 출력의 생성 경로에서 직접 값을 바꿀 수 있는 `batch_size` 노드가 하나일 때 연동합니다. 값이 다른 노드에 연결되어 있거나 대상 노드가 여러 개라면 캔버스에서 배치 크기를 설정합니다.
3. **이미지 생성**(Generate Images)을 누르면 **최신 생성 배치**(Latest Batch)에 지정한 출력의 이미지가 썸네일로 표시됩니다. 배치 횟수 3, 배치 크기 10이라면 한 회차가 완료될 때마다 새로 나온 10장으로 교체합니다. 확대 검수창에도 같은 배치가 표시됩니다. 이전에 저장한 이미지는 **이미지 갤러리**에서 복원하고, 생성이 끝나면 **최신 생성 배치**에서 고른 이미지를 바로 후처리할 수 있습니다. 생성 중에는 **이미지 생성** 버튼이 **생성 중지**(Stop Generation)로 바뀝니다. 이번 배치의 실행 중·대기 중 작업을 중지하며, 완료한 이미지는 그대로 볼 수 있습니다.

현재 프런트엔드 배치에서 패널이 실행 큐 설정을 읽을 수 없으면 캔버스의 **실행**과 피니셔의 **생성 이미지 불러오기**를 사용합니다.

이미지 생성과 후처리가 **전체**(Overall)와 **현재 단계**(Current stage) 막대를 함께 사용합니다. 생성 중 전체 진행률은 완료한 회차와 현재 회차의 진행 상황을 합산한 추정치입니다. 현재 단계에는 실행 중인 노드와 ComfyUI가 보낸 단계 수치를 표시합니다. 요청한 회차가 모두 성공하면 100%를 표시합니다.

![Visual Finisher 패널에서 배치 생성하는 화면](https://github.com/user-attachments/assets/e197e136-3843-4a33-ae50-c1cb5c22b7a5)

## 새 Windows 포터블에서 첫 테스트

Windows 포터블을 별도 폴더에 새로 풀고, 이 테스트에서는 동봉된 SDXL 워크플로우를 사용합니다. Visual Finisher를 설치한 뒤 체크포인트 1개를 `ComfyUI/models/checkpoints`에, 테스트용 이미지 몇 장을 `ComfyUI/output`에 복사합니다. 브라우저 시크릿 창에서 ComfyUI를 열면 Visual Finisher 기본 설정으로 시작할 수 있습니다.

1. 테스트 이미지를 복원하고 그중 한 장에 **Hires fix**를 실행해 결과를 저장합니다. 이후 실행을 비교할 때는 같은 이미지와 설정을 사용합니다.
2. 동봉 워크플로우와 패널의 스위치로 **FreeU V2**를 테스트합니다. FreeU V2는 ComfyUI 기본 노드입니다. 기본 생성 스위치는 ComfyUI의 일반 생성에, 후처리 스위치는 Hires의 모델 경로에 적용됩니다.
3. LoRA를 쓰는 워크플로우라면 사용하는 파일을 `ComfyUI/models/loras`에 넣고, 기본 **Load LoRA** 노드를 MODEL과 CLIP 경로에 연결합니다. 동봉 워크플로우는 일반 텍스트 프롬프트를 사용하며 SDXL 체크포인트만으로 실행할 수 있습니다.
4. **Dynamic Prompts**와 **ADetailer**는 하나씩 설치하고 테스트합니다. 설치할 때마다 ComfyUI를 재시작한 뒤 아래 설명대로 노드를 연결합니다. YOLO 감지를 쓰려면 **Impact Pack**과 **Impact Subpack**을 설치하고 감지 모델을 종류에 따라 `ComfyUI/models/ultralytics/bbox` 또는 `segm`에 넣은 뒤 **UltralyticsDetectorProvider**에서 선택합니다.

## 캔버스 상단 도구

캔버스 상단의 **복원**(Restore) 왼쪽에 수량을 입력합니다. 패널의 **복원할 이미지 수**와 같은 값이 저장되며 어느 쪽에서 바꿔도 연동됩니다. 마우스로 **복원** 또는 **이미지 복원**을 누르면 실행됩니다. 수량 칸에서 Enter를 눌러도 현재 표시된 이미지는 그대로입니다.

노란 테두리는 비주얼 피니셔 도구를 묶어 표시합니다.

**복원**은 **Save Image** 또는 **Preview Image** 노드에 페이지당 최대 20장을 표시합니다. 도구 모음의 좌우 화살표로 페이지를 이동합니다. 결과 노드가 여러 개면 사용할 노드를 먼저 선택합니다. 썸네일 갤러리에서 이미지 한 장을 클릭해 크게 연 뒤, 키보드의 **← / →** 키로 이전·다음 이미지를 볼 수 있습니다. 기본 캔버스 보기에서 복원 이미지를 확대해 보는 중에는 이미지 더블클릭 또는 파란색 **×** 버튼을 눌러 같은 썸네일 배열로 돌아갈 수 있습니다.

복원은 지정 폴더를 검색한 뒤 **전체** 위에 복원된 썸네일 수를 요청 수량으로 나눈 진행률을 표시합니다. 이미지가 부족하면 마지막 썸네일에서 99%, 작업이 끝나면 100%입니다. 처음 접수한 복원만 실행하고, 수량 변경은 다음 복원에 적용합니다. 복원 시작 때의 워크플로우와 출력 노드에 이미지를 보냅니다.

결과 노드에서 이미지를 클릭한 뒤 노란 **✦** 버튼을 누르면 그래프에서 켜 둔 후처리를 실행하고 같은 노드에 결과를 표시합니다. 이미지가 한 장이면 **✦** 버튼을 바로 누르면 됩니다. 썸네일 목록에서 **원본**을 사용하려면 이미지 한 장을 먼저 선택합니다. **원본**은 선택한 이미지와 연결된 원본을 보여 줍니다. **Visual Finisher**는 전체 패널을 엽니다. 상단 도구도 패널에서 지정한 원본 폴더와 결과 폴더를 사용합니다.

후처리 단계가 연결된 결과 노드의 도구 모음에서 **✦ 선택 이미지 후처리**(Finish Selected Image)를 사용할 수 있습니다. 이미지가 여러 장이면 썸네일 하나를 선택합니다. ComfyUI 기본 실행 버튼은 노드 도구 모음에 있습니다. 패널의 결과 노드 선택은 캔버스를 따르며, 패널에서 선택을 바꾸면 캔버스에서도 같은 노드를 선택합니다. 작업별 중지를 지원하는 ComfyUI에서는 **전체** 줄의 **■ 중지**(Stop)로 해당 후처리 작업을 중지할 수 있습니다. 다른 환경에서는 ComfyUI 작업 목록을 사용합니다.

![Save Image 노드 위 ComfyUI 선택 도구 모음의 Finish Selected Image](https://github.com/user-attachments/assets/add6bef5-93f9-47a0-b2be-4f3d065e9ad2)

## 결과 보관

이 설정은 후처리 결과의 저장 위치를 정합니다. 패널에서 일반 이미지를 생성할 때는 워크플로우에서 선택한 출력 노드의 저장 방식을 따릅니다.
- **기본값** — ComfyUI의 임시 폴더에 결과를 저장합니다. 임시 파일 정리는 ComfyUI 설정을 따르며 재시작 때 지워질 수 있습니다.
- **모든 결과 보관** — 패널 오른쪽 상단의 **결과 보관**(Result Storage)에서 **결과 폴더 선택**… (Choose Results Folder…)을 누른 뒤 시스템 창에서 기존 폴더를 고르거나 새로 만듭니다. 상단에는 전체 경로를 표시합니다. 두 줄을 넘는 경로는 해당 영역에서 스크롤해 끝까지 볼 수 있습니다. 이후 후처리를 실행할 때마다 선택한 폴더 아래에 작업별 하위 폴더를 만들고 결과 PNG를 모두 저장합니다. 보관한 파일은 사용자가 관리합니다.
- **원하는 곳에 따로 저장** — 마음에 드는 이미지를 우클릭하고 **다른 이름으로 저장**…을 선택합니다. 시스템 파일 저장 창을 사용할 수 있으면 원하는 위치와 파일명을 지정할 수 있습니다. 그 외에는 브라우저 다운로드 설정을 따릅니다. 전용 폴더를 지정했다면 그곳에 보관된 파일과 원하는 곳에 저장한 파일이 각각 남습니다.
- **재시작 시 이력 이어보기**(Resume history after restart)는 기본값이 꺼짐입니다. 켜면 원본과 결과가 임시 폴더 외부에 보관된 이력을 기억합니다. ComfyUI를 다시 실행한 뒤 패널을 열면 저장된 이력을 불러옵니다. 스위치를 끄고 확인하면 재시작용 이력 기록을 삭제합니다. 현재 세션의 결과와 저장된 이미지 파일은 계속 사용할 수 있습니다. 다시 켜면 이후 완료된 결과부터 저장합니다.
- 두 보관 버튼은 항상 표시됩니다. 체크 표시로 다음 후처리 결과가 저장될 위치를 확인할 수 있습니다. **임시 폴더 사용**(Use Temporary Folder)을 누르면 ComfyUI 임시 폴더로 돌아갑니다.

## 노드 연결

**Visual Finisher · Base Image**를 기본 이미지의 디코딩 출력 뒤에 놓습니다. 그 출력을 후처리 노드에 연결하고, 최종 이미지는 기존 **Save Image** 또는 **Preview Image**로 보냅니다. 출력 노드 하나당 **Base Image** 노드 하나를 연결합니다.

**FaceDetailer**가 이미 **이미지 저장**(Save Image)에 연결돼 있으면, **Base Image**의 출력을 FaceDetailer의 이미지 입력과 **Image Stage**(이미지 단계)의 `on_false` 입력에 연결합니다. Image Stage의 종류를 `detailer`로 선택하고, FaceDetailer의 이미지 출력을 `on_true`에 연결합니다. 마지막으로 Image Stage의 출력을 **이미지 저장**에 연결합니다. 일반 생성에서도 기존처럼 FaceDetailer를 적용하려면 이 스위치를 켜 둡니다.

기본 워크플로우의 연결 순서는 **Hires → Refiner → ADetailer → Ultimate SD Upscale**입니다. **Hires fix**는 기본으로 켜져 있습니다. **Refiner**는 연결되어 있으므로 패널에서 켤 수 있습니다. **ADetailer**와 **Ultimate SD Upscale**을 사용하려면 노드를 연결하고 켭니다.

출력이 여러 개라면 패널의 **결과 노드**(Output Node)에서 선택합니다. 같은 워크플로우에서 패널을 다시 열면 지정한 출력을 사용합니다. 패널과 캔버스는 같은 노드 스위치를 제어합니다. 해당 노드 경로를 사용하는 ComfyUI 일반 실행에도 바꾼 값이 적용됩니다. 이 값을 유지하려면 워크플로우를 저장합니다.

패널은 후처리 사용 여부와 필요한 노드·연결·모델을 표시합니다. 직접 연결된 **Dynamic Prompts**(동적 프롬프트)는 노드에서 제어합니다. 긍정·부정 경로를 패널에서 각각 제어하려면 각 경로에 **Prompt Stage** 스위치를 연결합니다.

기본 생성은 KSampler 하나로 처리합니다. **스텝(Sampling Steps)** 노드에서 1~150스텝을 선택하며, 기본값은 35입니다. 오른쪽 패널의 **FreeU V2 · 기본 생성**(FreeU V2 · Base Generation)은 ADetailer 옆 그래프 스위치와 상태를 공유합니다. 기본값은 꺼짐이며, 켜면 기본 생성의 전체 샘플링 구간에 적용됩니다. 설정은 다음에 대기열에 넣는 생성 작업부터 반영됩니다.

| 기능 | 연결 방법 |
| --- | --- |
| Hires fix | 기본 경로는 이미지 확대 → 타일 VAE 인코딩 → 재샘플링 → 타일 VAE 디코딩 순서입니다. 재샘플링 기본값은 **10스텝, 디노이즈 0.10**입니다. 스텝과 디노이즈는 Hires 샘플러에서, 해상도는 확대 노드에서 조정합니다. |
| Refiner | 예제는 기본 체크포인트를 공유해 이미지를 재샘플링합니다. 전용 SDXL Refiner를 쓰려면 별도 **Checkpoint Loader**의 `MODEL`, `CLIP`, `VAE`를 Refiner 샘플러, 텍스트 인코더, VAE 노드에 각각 연결합니다. |
| ADetailer | Image Stage의 `on_false`에 들어가는 이미지를 첫 Detailer의 이미지 입력에도 연결합니다. 여러 Detailer를 쓰면 처리 순서대로 연결하고 마지막 `IMAGE` 출력을 `on_true`에 연결합니다. 단계별로 켜고 끄려면 Detailer마다 Image Stage를 두고 `enabled`를 설정합니다. 감지 모델과 보정 해상도는 Detailer 노드에서 지정합니다. |
| FreeU V2 | 기본 제공 예제에는 기본 생성 샘플러와 Hires 샘플러에 각각 Model Stage가 있습니다. 각 노드는 기존 모델과 FreeU 모델 사이를 전환합니다. **FreeU V2 · 후처리**(FreeU V2 · Post-Processing)는 연결된 후처리 경로에 적용됩니다. |
| Dynamic Prompts | **Random Prompts**의 `STRING` 출력을 해당 Prompt Stage의 `on_true`에 연결하고 고정 숫자 시드를 지정합니다. `on_false`에는 스위치를 끌 때 사용할 텍스트를 지정합니다. Prompt Stage의 출력은 후처리용 텍스트 인코더에 연결합니다. 연결된 경로마다 해당 노드나 패널에서 스위치를 켭니다. 선택한 PNG에 확장된 프롬프트가 있고 해당 노드, 템플릿, 시드가 현재 설정과 같으면 저장된 프롬프트를 재사용할 수 있습니다. 그 외에는 현재 템플릿과 시드를 사용합니다. |
| Ultimate SD Upscale | **Ultimate SD Upscale** 또는 **No Upscale** 노드의 `IMAGE` 출력을 해당 Image Stage의 `on_true`에 연결합니다. 나머지 입력과 타일 설정은 해당 노드에서 지정합니다. |

선택 확장기능을 설치하고 ComfyUI를 재시작하면 Visual Finisher에서 사용 가능한 노드를 감지합니다.

- [ComfyUI Impact Pack](https://github.com/ltdrdata/ComfyUI-Impact-Pack)
- [ComfyUI Impact Subpack](https://github.com/ltdrdata/ComfyUI-Impact-Subpack)
- [Dynamic Prompts](https://github.com/adieyal/comfyui-dynamicprompts)
- [Ultimate SD Upscale](https://github.com/ssitu/ComfyUI_UltimateSDUpscale)

## 폴더 선택

ComfyUI가 실행되는 컴퓨터에서 ComfyUI를 열면 시스템 폴더 선택 창을 사용할 수 있습니다. Windows에서는 시스템 폴더 대화상자가 열립니다. Linux에서 폴더를 고르려면 데스크톱 환경과 Python Tk가 필요합니다. ComfyUI 출력 폴더 밖의 이미지는 Visual Finisher 패널에 표시됩니다. `RESTORE_STUDIO_IMAGE_ROOTS`로 등록해 둔 폴더는 **등록된 폴더**(Configured folders)에서 선택할 수 있습니다.

## 터미널 콘솔 진행률

ComfyUI 로그 수준이 `INFO`(기본값), `DETAIL` 또는 `DEBUG`이면 대화형 터미널에 피니셔의 진행 막대가 표시됩니다. `--verbose WARNING`으로 실행하면 피니셔의 일반 진행·완료 메시지와 막대가 숨겨집니다. 패널의 진행 막대는 계속 표시됩니다.
피니셔에서 이미지 생성을 시작하면 ComfyUI 터미널에 요청한 전체 회차 중 완료한 회차 수를 표시합니다. 후처리는 전체 진행률(추정), 현재 단계, 경과 시간을 별도 한 줄로 갱신합니다. ComfyUI가 결과 저장을 마치고 성공을 확인하면 100%를 표시합니다. 완료·중지·실패 상태는 한 줄로 남습니다. ComfyUI 기본 샘플러의 스텝 표시도 함께 나올 수 있습니다.

피니셔의 진행률과 완료 문구에는 프롬프트 본문이 표시되지 않습니다. 피니셔에서 실행한 이미지 생성과 후처리의 기본 Random Prompts 본문 출력을 숨깁니다. 템플릿에서 프롬프트가 생성되지 않았다는 경고에도 템플릿 본문을 표시하지 않습니다. 다른 노드 확장의 콘솔 출력은 각 확장 설정을 따릅니다.

## 라이브 프리뷰

- **라이브 프리뷰**(Live Preview)는 선택한 이미지의 왼쪽 위에 가로·세로 20% 크기로 표시됩니다. 전체 이미지와 ADetailer 프리뷰는 ComfyUI에서 받은 프레임을 긴 변 기준 최대 **1024px**까지 표시합니다. 실행 중 각 프리뷰에 실제 표시 해상도가 나옵니다.
- 새 SDXL 환경에서는 ComfyUI의 간이 프리뷰를 볼 수 있습니다. 더 선명하게 보려면 `taesdxl_decoder.pth`를 `ComfyUI/models/vae_approx`에 넣습니다. 프리뷰 프레임의 크기 상한을 높이려면 ComfyUI 실행 옵션에 `--preview-size 1024`를 추가한 뒤 재시작합니다. [TAESDXL 디코더](https://github.com/madebyollin/taesd)
- **라이브 프리뷰**와 **ADetailer**를 켜면 후처리 전에도 빈 미니창을 배치할 수 있습니다. **ADetailer 창 크기**(ADetailer Window Size) 슬라이더에서 미리보기 크기를 선택합니다. 중앙 이미지 기준으로 **소**는 25%, **중**은 50%(기본값), **대**는 100%입니다. 제목줄을 끌어 창을 옮기고, 오른쪽 아래 모서리를 끌어 크기를 자유롭게 조절할 수 있습니다. 창 위치와 크기는 다음 실행에도 유지됩니다. 실제 보정 해상도는 Detailer 노드에서 설정합니다.
- 프리뷰는 실행 중인 노드가 중간 이미지를 보낼 때 표시됩니다. 단계별 진행률은 전달받은 스텝을 기준으로 표시하며 전체 진행률은 단계별 추정값입니다.
- 결과 PNG에는 원본 PNG의 텍스트 메타데이터가 복사됩니다. 후처리 프롬프트와 워크플로우 정보는 별도 PNG 메타데이터 항목에 저장합니다.

![후처리 중 ADetailer 얼굴 실시간 미리보기 및 진행률](https://github.com/user-attachments/assets/145935a4-7499-4286-bf65-f8d4f9fb882a)

## 호환성 및 문제 해결

- 갤러리 복원은 PNG, JPEG, WebP를 지원하며 기본 출력 폴더는 `ComfyUI/output`입니다. 갤러리 복원에는 별도 확장 기능, 추가 패키지, 모델이 필요하지 않습니다.
- 추가 모델과 패키지는 연결한 워크플로우에 따라 필요합니다. [노드 연결](#노드-연결)에서 동봉 예제와 선택 기능을 확인하세요.
- 폴더 선택 창이 열리지 않으면 ComfyUI가 실행 중인 컴퓨터에서 접속하세요. Windows는 시스템 창을 사용하며 Linux는 데스크톱 환경과 Python Tk가 필요합니다. [폴더 선택](#폴더-선택)
- 패널이 실행 큐 설정을 읽을 수 없으면 캔버스의 **실행**과 **생성 이미지 불러오기**를 이용합니다. [패널에서 이미지 생성](#패널에서-이미지-생성)

## 문제 제보

이 프로젝트는 GitHub Issues에서 버그 제보와 기능 요청을 받습니다. 사용 중인 호스트·확장 기능 버전, 재현 단계, 관련 로그를 함께 남겨 주세요. 코드는 개발자가 관리합니다. [버그 제보·기능 요청](https://github.com/flynbird-cyber/Visual-Finisher/issues)

## 라이선스

- 일반판은 [GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE)의 조건에 따라 사용, 수정 및 재배포할 수 있습니다. 이 조건을 준수하는 상업적 사용도 허용됩니다.
- **별도 상업 라이선스** — [개발자에게 문의](#개발자-및-문의)해 주세요.

## 개발자 및 문의

[u/FOR_000](https://www.reddit.com/user/FOR_000/) · [for999dev@gmail.com](mailto:for999dev@gmail.com)

협업·자문·연구 문의를 환영합니다.

[전체 변경 이력](CHANGELOG_KO.md)

## 관련 프로젝트

- [Restore](https://github.com/flynbird-cyber/Restore/blob/main/README_KO.md) — **txt2img Gallery Recovery for Stable Diffusion web UI (AUTOMATIC1111).** **Restore v2.01이 출시됐습니다.** 저장 PNG를 생성정보와 함께 최대 **5,000장**까지 txt2img 갤러리로 복원합니다. Stable Diffusion web UI 전용이며 ComfyUI에서는 작동하지 않습니다. [v2.01 릴리스 노트](https://github.com/flynbird-cyber/Restore/releases/tag/v2.01)
- [기업·연구용 에디션](#에디션) — 대규모 이미지 자료 검수를 위한 설계 단계.

## 에디션

| | 일반판(Standard Edition) | 기업·연구용 에디션 |
| --- | --- | --- |
| 대상 | ComfyUI 사용자 | 기업, 연구소, 스튜디오 |
| 규모 | 저장 이미지 1회 최대 20,000장 복원 | 최대 200억 장의 이미지 항목 관리가 설계 목표 |
| 상태 | v2.05 | 설계 단계 |
| 제공 방식 | GitHub Releases 또는 git clone | 도입 및 기술 자문 문의 |

기업·연구용 에디션은 대규모 이미지 자료에서 필요한 결과를 찾고 검토하는 기관을 위해 별도로 설계하고 있습니다.
