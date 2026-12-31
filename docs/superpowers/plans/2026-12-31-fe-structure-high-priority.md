# FE 구조 개선 계획

## 범위

FE 구조 점검에서 우선순위가 높게 확인된 세 항목을 `dev` 브랜치에서 독립 작업으로 진행한다.

## 작업 1 세션 상태와 401 복귀 처리

- 세션 접근을 하나의 모듈로 모은다.
- 세션 변경을 구독할 수 있도록 하여 API 401 응답이 발생하면 화면 상태도 즉시 입장 화면으로 전환한다.
- 현재 localStorage 저장 형식과 로그아웃 동작은 유지한다.
- 세션 저장소 단위 테스트를 추가한다.

## 작업 2 KST 날짜 계산 통합

- 유통기한 날짜 전용 유틸을 분리한다.
- `dayDiff`, `dateAfter`, `formatDate`가 동일한 `Asia/Seoul` 기준을 사용하도록 정리한다.
- 자정 전후와 날짜 문자열 입력을 검증하는 테스트를 추가한다.

## 작업 3 모달 공통 동작 통합

- 모달 overlay, body scroll lock, Escape 닫기, focus 복귀 동작을 공용 컴포넌트로 통합한다.
- 품목 추가, 수정, 상세, 처리 확인, 삭제 확인 모달에 적용한다.
- 상세 화면 안의 취소 확인 모달은 중첩 모달 동작을 유지한다.

## 검증

- `pnpm --filter fridge-manager-frontend lint`
- `pnpm --filter fridge-manager-frontend build`
- `pnpm --filter fridge-manager-frontend format:check`
- 추가한 테스트 명령

## 커밋 순서

1. 계획 문서 기록
2. 세션 상태와 401 복귀 처리
3. KST 날짜 계산 통합
4. 모달 공통 동작 통합

## 중간 작업

5. DashboardPage 조회 로직과 화면 컴포넌트 분리
6. API 모듈과 도메인 타입 분리
7. 필터 변경 시 이전 API 요청 취소
8. Button과 `cn` 구현 통합
9. alias import와 미사용 의존성 정리
