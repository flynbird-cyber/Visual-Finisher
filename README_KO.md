# Visual Finisher for ComfyUI v3.21

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · 기본언어 · 한국어</summary><p><a href="README.md">English</a> · <a href="README_KO.md"><strong>한국어</strong></a> · <a href="docs/ja/README.md">日本語</a> · <a href="docs/zh/README.md">简体中文</a><br><a href="docs/zh-TW/README.md">繁體中文</a> · <a href="docs/fr/README.md">Français</a> · <a href="docs/es/README.md">Español</a> · <a href="docs/ru/README.md">Русский</a><br><a href="docs/pt-BR/README.md">Português (Brasil)</a> · <a href="docs/tr/README.md">Türkçe</a> · <a href="docs/it/README.md">Italiano</a></p></details></td><td valign="top"><a href="docs/uk/README.md">Українська</a></td></tr></table>

## 공지 · 차기 버전 공개 안내

게시일: 2027년 1월 1일

| 구분 | 내용 |
| --- | --- |
| 진행 상황 | 전체 기능 구현 90% 이상 완료 |
| 남은 작업 | 사용자 편의 기능 추가, 기본 테스트 |
| 공개 예정 | 2027년 1월 1일부터 5일 이내 |
| 이용 조건 | 무료 · 오픈소스(AGPL-3.0) |
| 소식 확인 | 이 저장소의 [Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [레딧 FOR_000 프로필](https://www.reddit.com/user/FOR_000/)의 새 게시물 |
| 의견 접수 | [GitHub Issues](https://github.com/flynbird-cyber/Visual-Finisher/issues) |

**주요 변경 사항**

| 항목 | 내용 |
| --- | --- |
| 지원 모델 | 9종: SDXL(Illustrious, Pony 포함), FLUX.1 Dev, FLUX.1 Schnell, Z-Image, Qwen-Image 2.1, Krea 2, MOSS-Image, Anima, SD 1.5 |
| 모델 전환 | 워크플로 자동 구성, 모델별 프롬프트와 설정 유지 |
| 노드 관리 | 기능별 노드 자동 연결 및 해제 |
| 로라 | 세트 최대 200개 저장, 트리거 단어 관리 |
| 에이디테일러 | 슬롯 최대 200개 |
| 얼티밋 SD 업스케일 | 전용 설정 패널 |
| 이미지 갤러리 | 최대 2,000,000장(현재 20,000장) |
| 이미지 저장 | 11개 파일 형식 |
| 설정 보관 | 현재 설정을 이미지로 저장, COPY로 복원 |
| 창 정리 | 최소화한 창과 메모 일괄 정렬, 원래 위치 표시 |
| 사용 설명서 | 제목에서 해당 기능 위치로 안내선 표시 |
| 지원 언어 | 독일어, 힌디어, 폴란드어, 인도네시아어 추가(총 16개 언어) |

⭐ 이 저장소의 별(Star)은 공개를 앞당기는 데 도움이 됩니다.

*세부 사양은 공개 전까지 변경될 수 있습니다.*

---

[릴리즈 노트](RELEASE_NOTES_KO.md) · [다운로드 · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](workflows/Visual_Finisher_SDXL_Advanced.json)

ComfyUI에서 **저장한 이미지 최대 20,000장**을 갤러리로 다시 불러옵니다. 원본을 보존하면서 마음에 드는 한 장만 골라 확대하거나 보정할 수 있습니다. 무료 오픈소스 확장 기능이며 PNG, JPEG, WebP를 복원할 때는 체크포인트나 별도 갤러리 확장이 필요 없습니다.

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[고화질 다운로드](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38.6 MB

영상과 스크린샷에 표시된 **v3.15.11**은 최종 테스트와 디버깅 전의 개발 버전입니다. 영상에 나온 모든 기능과 구현 방식은 정식 버전 **v3.21**과 동일합니다.

![Visual Finisher · 이미지 갤러리](docs/images/01_hero.webp)

*스크린샷마다 설정이 다릅니다. 설치 후 패널에는 v3.21이 표시됩니다.*

최초 공개일 2026-12-03 · 개정일 2026-12-16 (KST)

![README 조회수](https://visitor-badge.laobi.icu/badge?page_id=flynbird-cyber.Visual-Finisher&left_text=README%20views) [![AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue)](LICENSE)

## 설치

작업 중인 워크플로와 보관할 임시 결과를 저장하고 ComfyUI를 종료합니다. [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)에서 `Visual_Finisher_v3.21_Patch1.zip` 파일을 받아 압축을 풉니다. `Visual-Finisher` 폴더를 통째로 `ComfyUI/custom_nodes` 안에 넣습니다. 아래 위치에 파일이 있는지 확인한 뒤 ComfyUI를 재시작하고 브라우저에서 **Ctrl+F5**를 누릅니다.

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

<details>
<summary>설치 · Git</summary>

`ComfyUI/custom_nodes/`

```sh
git clone https://github.com/flynbird-cyber/Visual-Finisher.git
```

</details>

### 업데이트

직접 수정한 예제는 따로 보관하고 ComfyUI를 종료합니다. `i18n` 폴더를 포함해 기존 설치 폴더에 새 파일을 덮어씁니다. 이중으로 설치하지 않도록 이전 `ComfyUI-Restore-Studio` 폴더는 `ComfyUI/custom_nodes` 밖으로 옮깁니다. 재시작 후 **Ctrl+F5**를 누르고 새 탭에서 [SDXL Advanced](workflows/Visual_Finisher_SDXL_Advanced.json) 파일을 열면 새 기본값을 확인할 수 있습니다. 이전 작업은 복사본에서 먼저 시험합니다.

호환되는 이전 워크플로의 복사본에서 <strong>디테일러 8개 구성</strong> 또는 <strong>5&#126;8번 추가</strong>를 사용합니다. 기준 크기만 바꾸려면 각 탭의 해당 값만 수정하고 <strong>적용</strong>을 누릅니다. <strong>기본값</strong>을 누르면 다른 항목도 초기화됩니다. 구형 노드 변환은 ComfyUI의 지원 여부에 따라 달라집니다.

저장소의 `workflows/legacy/` 폴더에 보관된 [워크플로](workflows/legacy/Restore_Studio_SDXL-v2.05.json)는 Restore Studio v2.05 전용이며 Visual Finisher v3.21에서는 지원하지 않습니다.

## 이미지 복원

**이미지 저장** 또는 **이미지 미리보기** 노드가 있는 워크플로를 엽니다. 상단의 **Visual Finisher**를 누르고 출력 노드를 고릅니다. <strong>원본 폴더 설정</strong>을 확인하고 처음에는 <strong>복원할 이미지 수</strong>에 1&#126;3을 입력한 뒤 <strong>이미지 복원</strong>을 누릅니다. 기본 위치는 `ComfyUI/output`이며, 최근에 수정한 파일부터 한 페이지에 최대 20장씩 표시합니다.

<details>
<summary>이미지 복원 · 결과 노드 · 선택 이미지 후처리 (이전 공개판)</summary>

![이미지 복원](docs/images/02_gallery_restore.webp)

![ComfyUI · 결과 노드](docs/images/03_canvas_integration.webp)

![선택 이미지 후처리](docs/images/04_selection_toolbox.webp)

[이전 공개판 · MP4 (24 s · 1.2 MB)](https://raw.githubusercontent.com/flynbird-cyber/Visual-Finisher/main/docs/media/visual-finisher-demo.mp4)

</details>

## 빠른 시작

동봉한 고급형 워크플로를 열고 체크포인트에서 설치한 SDXL 모델을 고르세요. 처음에는 Hires fix를 끄고 스타일에서 예제 하나를 선택합니다. 이미지 생성을 누르면 최신 생성 배치에서 결과를 볼 수 있습니다.

새 고급형은 슈퍼카 00 - 오리지널로 시작합니다. 00&#126;05번 중 하나를 고르세요. 04 애니메이션과 02 수채화를 비교할 때는 ADetailer를 잠시 끄면 실사 보정 전의 결과를 볼 수 있습니다.

### ✦ 후처리 실행

마음에 드는 사진을 한 장 선택하세요. ‘오토 하이레스’는 체크 여부와 관계없이 이번 작업에만 Hires fix를 포함합니다. ‘개인설정’은 체크한 기능만 적용합니다. 처리 전과 처리 후를 번갈아 확인하세요. 결과를 저장하려면 상단의 ‘다른 이름으로 저장…’ 버튼을 누르세요. 이미지 위에서 마우스 오른쪽 버튼을 누른 뒤 메뉴에서 ‘다른 이름으로 저장…’을 선택해도 됩니다.

선택한 파일을 기준으로 확대합니다. 배율이 2배일 때 두 번 연속 확대하면 **1360 × 768 → 2720 × 1536 → 5440 × 3072**가 됩니다. 같은 조건으로 비교하려면 원본을 다시 선택합니다. 메모리 경고는 배치 크기와 가용 그래픽 메모리를 고려한 예상치입니다. 필요하면 해상도, 배율 또는 배치 크기를 낮춥니다.

### 모델 설치 위치

SDXL 체크포인트는 별도로 준비합니다. 기본 보정 네 가지를 모두 사용하려면 **ComfyUI Impact Pack**과 **Impact Subpack**, 아래 검출 모델 네 개를 설치합니다. 추가 노드는 ComfyUI 매니저로 설치하거나 `ComfyUI/custom_nodes`에 넣습니다. 재시작 후 워크플로를 다시 열고 잠긴 항목을 누르면 부족한 구성 요소를 확인할 수 있습니다.

| 설정 | 모델 | 폴더 |
| --- | --- | --- |
| 체크포인트 | `zavychromaxl_v100.safetensors` | `ComfyUI/models/checkpoints/` |
| 1 · 얼굴 | `face_yolov8m.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 2 · 손 | `hand_yolov8s.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 3 · 인물 전체 | `person_yolov8m-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| 4 · 의상 | `deepfashion2_yolov8s-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| 라이브 프리뷰 | `taesdxl_decoder.pth` | `ComfyUI/models/vae_approx/` |

호환되는 워크플로에서는 <strong>체크하면 자동 연결</strong> 항목을 선택해 기능을 연결합니다. 부족한 구성 요소와 이미 설치된 대체 모델을 안내합니다. 필요한 항목을 설치하면 자동 우회는 해제되고 사용자가 직접 지정한 우회는 유지됩니다. 캔버스에서 **Ctrl+Z**로 연결을 취소하고 **Ctrl+Y**로 복원합니다.

## 프롬프트 편집

왼쪽에는 화면에 담을 대상과 분위기를, 오른쪽에는 피하고 싶은 요소를 적습니다. 적용 또는 Ctrl+Enter로 캔버스에 반영합니다. 캔버스에서 Ctrl+Z를 한 번 누르면 직전 적용을 되돌립니다.

고급형 캔버스의 일반 프롬프트에 직접 입력하거나 붙여 넣으면 긍정과 부정 중 편집한 쪽만 동적 프롬프트가 꺼집니다. 이미지 생성을 눌러 새 결과를 확인하세요. 해당 스위치를 다시 켜면 기존 동적 문구를 사용할 수 있습니다.

Esc는 편집창만 접습니다. 취소는 편집 내용을 버립니다. 파일 열기로 저장한 프롬프트 한 쌍을 불러오고 파일 저장 또는 Ctrl+S로 파일에 보관합니다.

## 스타일 · 스타일 파일

＋ 스타일 추가를 누르면 현재 편집 중인 두 문구가 열려 있는 스타일 모음에 추가됩니다. 스타일 파일에서 다른 모음을 열거나 스타일 이름을 바꿀 수 있습니다. CSV는 읽기 전용입니다. 수정하려면 JSON 사본을 만드세요.

기본 폴더는 ComfyUI/user/default/Visual-Finisher/styles/입니다. 파일 하나에 한 쌍씩 저장하려면 기본 폴더 또는 사용자 폴더를 선택하세요. 제안된 이름을 그대로 쓰거나 원하는 이름을 입력하세요.

편집창에서 **Ctrl+S**를 누르면 캔버스에 적용하지 않고 프롬프트 한 쌍을 저장합니다. 읽기 전용 CSV는 JSON 사본으로 가져옵니다. 스타일 파일만 바꾸면 캔버스의 문구는 그대로 유지됩니다. 기본 폴더에서 파일 삭제를 확정하면 그 안의 스타일도 모두 삭제됩니다.

| 폴더 | 기본 폴더 | 사용자 폴더 |
| --- | --- | --- |
| `ComfyUI/user/default/Visual-Finisher/styles/` | `Style001.json` | `UserStyle001.json` |
| `ComfyUI/user/default/Visual-Finisher/memos/` | `Memo001.txt` | `UserMemo001.txt` |

### 예제

슈퍼카 00 - 오리지널 · 슈퍼카 01 - 3D 렌더링 · 슈퍼카 02 - 수채화 · 슈퍼카 03 - 유화 · 슈퍼카 04 - 애니메이션 · 슈퍼카 05 - 사이버펑크

<details>
<summary>프롬프트 편집 · 스타일 파일</summary>

![프롬프트 편집](docs/images/09_prompts.webp)

![스타일](docs/images/10_styles.webp)

</details>

## 생성 설정

가로와 세로로 이미지 크기를 바꿉니다. 회전 화살표는 두 값을 맞바꿉니다. 스텝스는 샘플링 단계 수이며 CFG는 프롬프트를 따르는 강도입니다. 같은 조건에서 차이를 비교할 때는 랜덤 시드를 끄고 같은 시드를 입력하세요.

배치 횟수는 실행 횟수이고 배치 크기는 한 번에 생성할 장수입니다. 예를 들어 3회에 2장씩이면 총 6장입니다. ■ 현재 생성 중지는 진행 중인 회차를, ■ 배치 전체 중지는 이 배치에 남은 작업까지 중지합니다.

샘플러와 스케줄러를 선택하면 기본 생성과 하이레스에 함께 적용됩니다. 하이레스가 꺼져 있어도 설정값은 바뀌며 스위치는 그대로 유지됩니다. 디테일러 8개는 캔버스에서 각각 조정합니다. 모두 오일러 A(euler_ancestral)와 카라스(karras)가 기본값입니다.

설치 압축 파일에는 고급형 워크플로 한 개가 들어 있습니다. 모델은 별도로 준비합니다. 기본 생성용 FreeU V2와 사용 가능한 동적 프롬프트 두 개는 켜져 있습니다. Hires fix, Refiner, 후처리용 FreeU V2는 꺼져 있습니다.

| 설정 | 기본값 |
| --- | --- |
| 해상도 | 1360 × 768 (85:48) |
| 스텝스 / CFG | 47 / 7 |
| 랜덤 시드 | 켜짐 |
| 배치 횟수 / 배치 크기 | 1 / 1 |
| 샘플러 / 스케줄러 | Euler a (`euler_ancestral`) / Karras (`karras`) |
| Hires fix | 꺼짐 · 배율 2× · Hires 스텝스 10 · 디노이즈 강도 0.10 |
| ADetailer | 1–4 켜짐 · 5–8 꺼짐 · 기준 크기 1024 / 최대 크기 1024 |

<details>
<summary>샘플러 · 스케줄러 · 라이브 프리뷰</summary>

![샘플러](docs/images/12_sampler.webp)

![스케줄러](docs/images/13_scheduler.webp)

![라이브 프리뷰 · 기본 생성](docs/images/08_generation_console.webp)

</details>

## 후처리 · 디테일러

Hires fix는 이미지를 확대하고 세부를 다시 그립니다. 배율은 확대 비율입니다. 디노이즈 강도가 높을수록 원본이 크게 달라질 수 있습니다. Refiner는 마무리 모델을 사용합니다. FreeU V2는 기본 생성과 후처리에서 각각 켤 수 있습니다.

ADetailer를 켜고 디테일러에서 번호를 선택하면 해당 보정의 검출 모델과 프롬프트를 편집할 수 있습니다. 수정 후 적용을 누르세요. 켜 둔 번호를 오름차순으로 실행합니다. 기본 예제는 1&#126;4번을 켜고 5&#126;8번을 꺼 둡니다. 필요한 모델이 설치되어 있는지 확인하세요.

라이브 프리뷰에서 생성 중인 화면을 봅니다. 프리뷰 단계에서 확인할 단계를 고릅니다. 메모리 경고가 나오면 먼저 해상도, 배치 크기 또는 확대 비율을 줄이세요. 예상치는 실제 사용량과 다를 수 있습니다.

빈 프롬프트 칸에는 연결된 입력이 적용됩니다. 별표는 아직 적용하지 않은 수정 사항을 뜻합니다. 수정한 탭마다 <strong>적용</strong>을 누른 뒤 워크플로를 저장합니다. 얼굴만 보정하려면 1번만 켜고 Hires fix와 Refiner를 끈 상태에서 원본을 선택해 <strong>개인설정</strong>을 누릅니다.

디테일러가 바뀔 때 이전 미리보기를 지웁니다. 여러 개를 사용하면서 미리보기 출처를 확인할 수 없으면 안내를 표시하고 처리를 계속합니다. 미리보기의 긴 변은 최대 4096픽셀이며 저장 해상도와 독립적입니다.

![후처리 취소 · ADetailer 프리뷰](docs/images/05_postprocess_progress.webp)

## 이미지 갤러리 · 결과 이미지

이미 저장한 이미지는 원본 폴더 선택…에서 위치를 고르고 복원할 이미지 수를 지정한 뒤 이미지 복원으로 불러옵니다. 기본 위치는 ComfyUI/output입니다. 캔버스에서 생성했다면 생성 이미지 불러오기를 누르세요.

썸네일을 고르고 크게 보기로 확대해 보세요. 1:1은 원본 픽셀 크기, 화면 맞춤은 창 안에 전체를 표시합니다. 확대 상태에서는 드래그로 이미지를 움직일 수 있습니다.

## 결과 보관

결과 폴더 선택…에서 후처리 결과를 보관할 위치를 지정하세요. 임시 폴더 사용을 선택하면 재시작 때 파일이 사라질 수 있습니다. 기본 생성 파일은 워크플로의 출력 노드 설정을 따릅니다.

지정한 결과 폴더에는 후처리를 실행할 때마다 하위 폴더가 생깁니다. 재시작 후에도 처리 전후를 비교하려면 원본과 결과를 모두 임시 폴더 밖에 보관하고 <strong>재시작 시 이력 이어보기</strong>를 켭니다. 일반 생성 이미지의 저장 위치는 출력 노드에서 정합니다.

더블클릭으로 크게 보고 마우스 휠로 확대한 뒤 드래그해 이동합니다. **1:1**은 실제 픽셀 크기이며 **Esc**를 누르면 패널로 돌아갑니다. 마우스 오른쪽 버튼으로 이미지를 복사하거나 이미지 정보를 확인합니다. PNG를 공유하기 전에 파일에 포함된 프롬프트도 확인합니다.

노드 2.0에서 썸네일 목록으로 돌아가면 이전 선택을 해제합니다. 사진을 눌러 로딩이 끝난 뒤 **Original(원본)** 또는 <strong>선택 이미지 후처리</strong>를 사용합니다. 작업 제출 직전에 대상 파일을 다시 확인합니다.

<details>
<summary>크게 보기 (이전 공개판)</summary>

![크게 보기](docs/images/07_view_larger.webp)

</details>

## 사용 설명서

비주얼 피니셔는 이미지 생성과 작품의 완성도에 집중할 수 있도록 만들었습니다. 자주 쓰는 도구를 이미지 곁에 두어 처음 쓰는 분도 결과를 보면서 바로 조정할 수 있습니다.

## Memo · 알림

왼쪽의 Memo를 눌러 설정값, 프롬프트 또는 아이디어를 붙여 넣으세요. 메모는 워크플로를 바꾸지 않습니다. 입력한 내용은 현재 브라우저에 임시 보존됩니다. 브라우저 데이터를 지우기 전에 중요한 메모를 파일로 저장하세요.

파일 저장에서 제안된 Memo001.txt를 그대로 저장하거나 이름을 바꾸세요. 기본 폴더는 ComfyUI/user/default/Visual-Finisher/memos/입니다. 사용자 폴더를 누르면 원하는 위치에 UserMemo001.txt부터 저장합니다. 파일 열기로 UTF-8 텍스트 파일을 열 수 있습니다. 수정한 메모는 새 이름으로 저장하세요.

제목줄을 끌면 창이 이동하고 오른쪽 아래 모서리로 크기를 바꿉니다. 알림은 ×로 닫을 때까지 남습니다. 정상적으로 중지하면 상태줄에만 결과가 표시됩니다. ComfyUI가 보낸 오류 메시지는 알림창에서 원문으로 확인할 수 있습니다. 언어는 상단 지구본 옆의 Language에서 변경합니다.

<details>
<summary>Memo</summary>

![Memo](docs/images/11_memo.webp)

</details>

### 🌐 Language

프로그램에서 기본언어 11개 중 하나를 선택하면 ComfyUI와 패널의 언어가 함께 바뀝니다. 우크라이나어를 선택하면 패널 언어만 바뀝니다. 기본언어를 다시 선택하면 동기화를 재개합니다. 브라우저가 마지막 선택을 기억하며 번역이 없는 문구는 영어로 표시합니다.

## 라이선스 및 문의

일반판은 [GNU AGPL-3.0](LICENSE)에 따라 무료로 사용할 수 있습니다. 별도의 기업·연구용 에디션은 최대 **200억 장의 이미지 항목** 관리를 목표로 설계 중입니다. 상업 라이선스, 도입, 기술 자문 및 협업은 개발자에게 문의해 주십시오.

Copyright (C) 2026 Taesoo Hong · [u/FOR_000](https://www.reddit.com/user/FOR_000/) · [flynbird-cyber](https://github.com/flynbird-cyber) · <for999dev@gmail.com>

관련 프로젝트 · [Restore · AUTOMATIC1111](https://github.com/flynbird-cyber/Restore)

---

상세 기술 안내 · [English](docs/reference/guide-en.md) · [한국어](docs/reference/guide-ko.md) · [개발 이력 (EN / 한국어)](docs/reference/history.md)

[릴리즈 노트](RELEASE_NOTES_KO.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
