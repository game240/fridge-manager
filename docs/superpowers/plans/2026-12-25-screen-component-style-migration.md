# 화면별 컴포넌트 분리 및 CSS 최소화 계획

## 목표

`App.tsx`에 모여 있는 화면별 구현을 도메인 화면 폴더로 분리하고, 화면 전용 스타일을 Tailwind 유틸리티로 이전한다. `styles.css`에는 전역 초기화, 폰트, 공통 상태 스타일만 남긴다.

## 현재 상태

- `App.tsx`에 입장 화면, 대시보드, 품목 등록, 상세, 수정, 처리 확인 modal이 함께 있다.
- `styles.css`는 입장 화면과 대시보드, modal, 품목 카드, 입력 UI 스타일을 모두 포함한다.
- Tailwind CSS v4와 Vite 플러그인은 설치되어 있다.
- `Switch`와 `Tooltip`은 `components/atoms`에 있다.

## 구현 순서

### 1. 화면 폴더 구성

다음 구조로 이동한다.

```text
frontend/src/components/pages/
  access/
    EntryPage.tsx
  items/
    DashboardPage.tsx
    AddItemModal.tsx
    ItemDetailModal.tsx
    ItemEditModal.tsx
    ItemActionModal.tsx
    SharedItemSwitch.tsx
    itemDisplay.ts
```

`App.tsx`는 session 상태에 따라 `EntryPage` 또는 `DashboardPage`를 선택하는 조합 역할만 담당한다.

### 2. 화면 전용 로직 이동

- 입장 코드 검증과 사용자 선택은 `access/EntryPage.tsx`에 둔다.
- 품목 날짜 계산, 표시 문구, 상태 판정은 `items/itemDisplay.ts`로 이동한다.
- 품목 조회와 처리 상태는 `DashboardPage.tsx`에서 관리한다.
- modal은 각 파일이 자체 입력 상태와 저장 이벤트를 관리한다.
- 공유 컴포넌트 계층에는 도메인 용어와 API 호출을 올리지 않는다.

### 3. Tailwind 이전 기준

- 레이아웃, 여백, 정렬, 크기, 타이포그래피, 배경, 테두리, 그림자는 JSX의 Tailwind 클래스로 옮긴다.
- `cn()`으로 상태별 클래스를 조합한다.
- `:has()`를 사용하는 Switch 상태와 Radix `data-state` 스타일은 atom 또는 최소 전역 CSS에 남긴다.
- `@media` 반응형 표현은 Tailwind breakpoint 클래스로 옮긴다.
- Tailwind canonical class 경고가 발생하는 임의 값은 디자인 토큰 또는 최소 CSS 변수로 정리한다.

### 4. styles.css 축소

최종적으로 유지할 항목은 다음과 같다.

- `@import`와 전역 font, `body`, `box-sizing`
- 기본 form control의 접근성 및 브라우저 공통 초기화
- Radix Switch 상태 스타일
- Tooltip content의 portal 표시 스타일
- Tailwind로 표현하기 어려운 전역 보조 규칙이 확인된 경우에만 추가

제거 대상은 `.entry`, `.app-shell`, `.item-card`, `.alert-card`, `.sheet`, `.confirmation-modal`, `.detail-list`, `.stepper` 등 화면 전용 selector다.

### 5. 검증

- `pnpm format`
- `pnpm format:check`
- `pnpm lint`
- `pnpm build`
- `grep`으로 화면 전용 selector가 `styles.css`에 남아 있지 않은지 확인
- 모바일 폭과 데스크톱 폭에서 입장, 목록, 등록, 상세, 수정, 처리 확인 흐름을 확인

## 완료 기준

- `App.tsx`에는 session 분기와 조합만 남는다.
- 화면별 코드가 `components/pages/<domain>`에 배치된다.
- `styles.css`가 전역 및 primitive 스타일 중심으로 축소된다.
- 기존 입장, 품목 등록, 상세·수정, 먹었어요·버렸어요 흐름이 유지된다.
- 계획 문서와 실제 컴포넌트 구조가 일치한다.

## 결정 사항

이번 작업은 동작 변경을 포함하지 않고 구조와 스타일 관리 방식을 정리한다. 화면 흐름 개선이나 새 UI 추가는 별도 계획으로 분리한다.
