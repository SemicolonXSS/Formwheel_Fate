# Formwheel_Fate

랜덤한 선택과 결과를 이용해 플레이하는 운 게임.

- 실행: https://semicolonxss.github.io/Formwheel_Fate/
- 프로젝트 목록: https://semicolonxss.github.io/Formwheel/
- 진행 상태: https://semicolonxss.github.io/Formwheel_Check/

## 사용

브라우저에서 실행 링크를 여세요. 화면에 표시된 설명과 버튼으로 진행합니다. 온라인 기능은 Firebase 연결이 필요하며, 방 게임은 같은 코드로 참가합니다. 로컬 저장은 현재 브라우저에만 남습니다.

## 개발 및 검증

정적 HTML/JavaScript 프로젝트입니다. HTTP 서버로 제공하세요. Firebase 운영 설정·Rules는 이 저장소의 화면 파일만 배포해서 바뀌지 않습니다.

```sh
node scripts/check-syntax.cjs
```

첫 검사는 JavaScript 구문과 상대경로 파일 존재를 확인합니다. 모든 앱의 실제 멀티플레이와 운영 권한을 보증하는 검사는 아닙니다.

## 데이터 및 운영 보안

공통 안내: https://semicolonxss.github.io/Formwheel/privacy.html

닉네임·답안·점수·채팅 등이 서버에 저장될 수 있습니다. 새 보안 스키마와 서버 코드는 [Formwheel/firebase-security](https://github.com/SemicolonXSS/Formwheel/tree/main/firebase-security)에 준비했습니다. 현재 운영 적용 및 기존 경로 전환이 완료되었다고 가정하지 마세요. 계정/제공자 설정, 서버 보안 검증이 필요한 항목은 Check에서 별도로 남겨둡니다.

화면 마크업은 `index.html`, 앱별 스타일과 실행 코드는 `assets/`에 분리했습니다. 공통 UI는 Formwheel 저장소의 `shared/`를 사용합니다.

## 🎮 게임 가이드

**운명 카드 전략 게임** — 룰렛과 운명 카드의 효과를 활용하여 점수를 얻거나 다른 플레이어를 견제합니다.

### 플레이 방법

1. 방 생성 및 참가
2. 룰렛/카드 선택
3. 안전·탐욕·복수·스틸 등의 효과 적용
4. 라운드 결과와 최종 점수 확인

### 주요 기능

- 최대 6인
- 운명 카드
- 점수 탈취·교환 효과

> 지원 모드와 버튼 이름은 배포 버전에 따라 달라질 수 있습니다.

### Fate UID V2 (후보, 운영 Rules 적용 전)
- 새 `fateRoomsV2` 경로만 사용합니다. 기존 `fateRooms`, 공개 통계 및 리더보드 데이터는 변경하지 않습니다.
- 최대 6개의 UID 슬롯, 각 라운드 한 번만 확정되는 자기 선택, 방장만 모든 참여자의 선택이 완료된 뒤 진행 가능. 점수·빚·상대 교환 및 결과는 불변 선택 기록에서 모든 클라이언트가 동일하게 계산합니다. 클라이언트가 점수나 글로벌 순위를 기록하지 않습니다.
- 친선 모드로 공개된 선택/seed 때문에 결과를 미리 계산할 수 있습니다. 검증 가능한 경쟁 무작위성, 전역 순위 및 통계는 신뢰할 수 있는 백엔드가 필요합니다. 방장 또는 참가자가 떠나면 동일 UID와 코드로 복귀할 수 있으며 다른 사용자의 교체나 삭제는 금지됩니다. 혼자 연습은 네트워크가 없어도 가능합니다.
- `firebase/fate-v2.rules-fragment.json`은 별도 검토 및 통합용입니다. 기존 규칙을 덮어쓰지 마세요. 실제 서비스 적용은 아직 수행하지 않았습니다.
