# Visual Finisher for ComfyUI v3.21 · 릴리즈 노트

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · 기본언어 · 한국어</summary><p><a href="RELEASE_NOTES.md">English</a> · <a href="RELEASE_NOTES_KO.md"><strong>한국어</strong></a> · <a href="docs/ja/RELEASE_NOTES.md">日本語</a> · <a href="docs/zh/RELEASE_NOTES.md">简体中文</a><br><a href="docs/zh-TW/RELEASE_NOTES.md">繁體中文</a> · <a href="docs/fr/RELEASE_NOTES.md">Français</a> · <a href="docs/es/RELEASE_NOTES.md">Español</a> · <a href="docs/ru/RELEASE_NOTES.md">Русский</a><br><a href="docs/pt-BR/RELEASE_NOTES.md">Português (Brasil)</a> · <a href="docs/tr/RELEASE_NOTES.md">Türkçe</a> · <a href="docs/it/RELEASE_NOTES.md">Italiano</a></p></details></td><td valign="top"><a href="docs/uk/RELEASE_NOTES.md">Українська</a></td></tr></table>

[사용 안내](README_KO.md) · [다운로드 · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](workflows/Visual_Finisher_SDXL_Advanced.json)

최초 공개일 2026-12-03 · 개정일 2026-12-16 (KST)

> **v3.21 · Patch 1** — 이제 ‘다른 이름으로 저장’에서 이름을 바꿔도 원본 확장자가 유지됩니다. 이전에 PNG 파일을 `02`로 저장했다면 윈도우에서 F2를 눌러 `02.png`로 바꾸세요.

저장해 둔 한 장을 골라 원하는 보정만 적용하고 원본과 비교할 수 있습니다. 미리보기 옆에서 프롬프트 편집부터 생성과 후처리까지 이어서 작업합니다.

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[고화질 다운로드](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38.6 MB

영상과 스크린샷에 표시된 **v3.15.11**은 최종 테스트와 디버깅 전의 개발 버전입니다. 영상에 나온 모든 기능과 구현 방식은 정식 버전 **v3.21**과 동일합니다.

![Visual Finisher · 이미지 갤러리](docs/images/01_hero.webp)

*스크린샷마다 설정이 다릅니다. 설치 후 패널에는 v3.21이 표시됩니다.*

## v3.21 주요 변경 사항

### 이미지 복원 · 이미지 갤러리

ComfyUI에서 **저장한 이미지 최대 20,000장**을 갤러리로 다시 불러옵니다. 원본을 보존하면서 마음에 드는 한 장만 골라 확대하거나 보정할 수 있습니다. 무료 오픈소스 확장 기능이며 PNG, JPEG, WebP를 복원할 때는 체크포인트나 별도 갤러리 확장이 필요 없습니다.

**이미지 저장** 또는 **이미지 미리보기** 노드가 있는 워크플로를 엽니다. 상단의 **Visual Finisher**를 누르고 출력 노드를 고릅니다. <strong>원본 폴더 설정</strong>을 확인하고 처음에는 <strong>복원할 이미지 수</strong>에 1&#126;3을 입력한 뒤 <strong>이미지 복원</strong>을 누릅니다. 기본 위치는 `ComfyUI/output`이며, 최근에 수정한 파일부터 한 페이지에 최대 20장씩 표시합니다.

지정한 결과 폴더에는 후처리를 실행할 때마다 하위 폴더가 생깁니다. 재시작 후에도 처리 전후를 비교하려면 원본과 결과를 모두 임시 폴더 밖에 보관하고 <strong>재시작 시 이력 이어보기</strong>를 켭니다. 일반 생성 이미지의 저장 위치는 출력 노드에서 정합니다.

### ✦ 후처리 실행

<strong>오토 하이레스</strong>는 체크가 꺼져 있어도 이번 한 번만 현재 배율로 Hires fix를 적용합니다. <strong>개인설정</strong>은 체크한 단계만 실행합니다. 두 방식 모두 기존 스위치 설정을 유지합니다. ComfyUI가 작업별 취소를 지원하면 <strong>후처리 취소</strong>로 해당 작업을 중단할 수 있습니다.

선택한 파일을 기준으로 확대합니다. 배율이 2배일 때 두 번 연속 확대하면 **1360 × 768 → 2720 × 1536 → 5440 × 3072**가 됩니다. 같은 조건으로 비교하려면 원본을 다시 선택합니다. 메모리 경고는 배치 크기와 가용 그래픽 메모리를 고려한 예상치입니다. 필요하면 해상도, 배율 또는 배치 크기를 낮춥니다.

![후처리 취소 · ADetailer 프리뷰](docs/images/05_postprocess_progress.webp)

### 샘플러 · 스케줄러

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

### 프롬프트 편집 · 스타일 파일

긍정·부정 프롬프트를 좌우로 나란히 편집합니다. 고급형 캔버스의 일반 프롬프트를 직접 수정하면 긍정과 부정 중 수정한 쪽의 동적 프롬프트만 꺼집니다. 예제 6종은 개인 파일과 별도로 갱신됩니다. 파일 열기를 취소해도 편집창은 유지됩니다.

슈퍼카 00 - 오리지널 · 슈퍼카 01 - 3D 렌더링 · 슈퍼카 02 - 수채화 · 슈퍼카 03 - 유화 · 슈퍼카 04 - 애니메이션 · 슈퍼카 05 - 사이버펑크

### 디테일러 · 라이브 프리뷰

디테일러 8개는 번호순으로 실행합니다. 모델이 모두 설치돼 있으면 1&#126;4번은 켜지고 5&#126;8번은 프롬프트가 비어 있는 상태로 꺼져 있습니다. 숫자는 켜진 슬롯 수입니다. 실제 검출 여부는 마스크와 결과 이미지로 확인합니다.

디테일러가 바뀔 때 이전 미리보기를 지웁니다. 여러 개를 사용하면서 미리보기 출처를 확인할 수 없으면 안내를 표시하고 처리를 계속합니다. 미리보기의 긴 변은 최대 4096픽셀이며 저장 해상도와 독립적입니다.

호환되는 워크플로에서는 <strong>체크하면 자동 연결</strong> 항목을 선택해 기능을 연결합니다. 부족한 구성 요소와 이미 설치된 대체 모델을 안내합니다. 필요한 항목을 설치하면 자동 우회는 해제되고 사용자가 직접 지정한 우회는 유지됩니다. 캔버스에서 **Ctrl+Z**로 연결을 취소하고 **Ctrl+Y**로 복원합니다.

### 사용 설명서 · Memo · Language

<strong>사용 설명서</strong>와 **Memo(메모)**, 알림창의 위치와 크기를 조절할 수 있습니다. 정상 중지는 상태 줄에만 표시하며 같은 오류의 중복 알림은 묶어서 보여줍니다. 흰색 지구본과 <strong>Language(언어)</strong>는 어느 언어에서나 같은 위치에 보입니다.

프로그램에서 기본언어 11개 중 하나를 선택하면 ComfyUI와 패널의 언어가 함께 바뀝니다. 우크라이나어를 선택하면 패널 언어만 바뀝니다. 기본언어를 다시 선택하면 동기화를 재개합니다. 브라우저가 마지막 선택을 기억하며 번역이 없는 문구는 영어로 표시합니다.

### 생성 설정 · ComfyUI

<strong>■ 현재 생성 중지</strong>는 한 번의 실행을 중지합니다. <strong>■ 배치 전체 중지</strong>는 해당 배치의 남은 작업까지 중지합니다. 취소 요청 중 완료된 작업도 반영해 완료·취소·실패·미제출 건수를 구분합니다.

최초 생성과 랜덤 모드를 다시 켰을 때 새 시드를 사용합니다. 반복 후처리 시 PNG에 `NaN` 표시가 있어도 조건이 맞으면 저장된 동적 프롬프트 문구를 재사용할 수 있습니다. 원본은 그대로 보존합니다. 제출 전에 활성 모델과 출력 경로도 확인합니다.

노드 2.0에서 썸네일 목록으로 돌아가면 이전 선택을 해제합니다. 사진을 눌러 로딩이 끝난 뒤 **Original(원본)** 또는 <strong>선택 이미지 후처리</strong>를 사용합니다. 작업 제출 직전에 대상 파일을 다시 확인합니다.

## 설치 · 업데이트

작업 중인 워크플로와 보관할 임시 결과를 저장하고 ComfyUI를 종료합니다. [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)에서 `Visual_Finisher_v3.21_Patch1.zip` 파일을 받아 압축을 풉니다. `Visual-Finisher` 폴더를 통째로 `ComfyUI/custom_nodes` 안에 넣습니다. 아래 위치에 파일이 있는지 확인한 뒤 ComfyUI를 재시작하고 브라우저에서 **Ctrl+F5**를 누릅니다.

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

직접 수정한 예제는 따로 보관하고 ComfyUI를 종료합니다. `i18n` 폴더를 포함해 기존 설치 폴더에 새 파일을 덮어씁니다. 이중으로 설치하지 않도록 이전 `ComfyUI-Restore-Studio` 폴더는 `ComfyUI/custom_nodes` 밖으로 옮깁니다. 재시작 후 **Ctrl+F5**를 누르고 새 탭에서 [SDXL Advanced](workflows/Visual_Finisher_SDXL_Advanced.json) 파일을 열면 새 기본값을 확인할 수 있습니다. 이전 작업은 복사본에서 먼저 시험합니다.

호환되는 이전 워크플로의 복사본에서 <strong>디테일러 8개 구성</strong> 또는 <strong>5&#126;8번 추가</strong>를 사용합니다. 기준 크기만 바꾸려면 각 탭의 해당 값만 수정하고 <strong>적용</strong>을 누릅니다. <strong>기본값</strong>을 누르면 다른 항목도 초기화됩니다. 구형 노드 변환은 ComfyUI의 지원 여부에 따라 달라집니다.

---

상세 기술 안내 · [English](docs/reference/guide-en.md) · [한국어](docs/reference/guide-ko.md) · [개발 이력 (EN / 한국어)](docs/reference/history.md)

[사용 안내](README_KO.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
