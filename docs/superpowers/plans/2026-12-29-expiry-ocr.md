# 유통기한 브라우저 OCR 구현 계획

## 전제

- 현재 앱은 React PWA이며 `AddItemModal.tsx`에서 `DateField`로 유통기한을 입력한다.
- OCR은 서버나 vLLM 없이 일반 브라우저에서 실행한다.
- 이미지 업로드와 OCR API는 추가하지 않는다.
- 기존 `POST /api/items` 계약과 `YYYY-MM-DD` 저장 형식은 유지한다.
- 1차 촬영 UI는 `capture="environment"` 파일 입력으로 제공하고, 라이브 카메라 가이드는 실제 실패 사진을 확인한 뒤 추가한다.
- PaddleOCR.js Worker 번들은 현재 Vite 의존성 호환 문제가 있어 main thread로 실행한다.

## 작업 순서

### 1. 브라우저 OCR 검증용 최소 스파이크

대상 파일

- `frontend/package.json`
- `frontend/src/components/pages/items/ocr/ocrEngine.ts`

작업

- `@paddleocr/paddleocr-js` 의존성 추가
- 실제 한국어 식품 라벨 샘플을 사용해 모델 언어와 PP-OCR 버전 확인
- `Blob` 또는 `File`을 받아 OCR 항목과 bounding box를 반환하는 최소 래퍼 작성
- 브라우저 모델 자산을 외부 CDN으로 둘지 동일 출처 정적 자산으로 둘지 모델 크기와 배포 안정성을 확인
- 샘플 페이지나 개발용 버튼으로 초기화·추론·실패 메시지를 확인

완료 기준

- 최신 Chrome과 Safari에서 모델 초기화와 사진 1장 추론이 성공
- 모델 로딩 실패, 브라우저 미지원, 파일 형식 오류가 구분되어 반환됨

### 2. 날짜 후보 추출 모듈 작성

대상 파일

- `frontend/src/components/pages/items/ocr/expiryDateParser.ts`
- `frontend/src/components/pages/items/ocr/expiryDateParser.test.ts`

작업

- OCR 원문에서 구분자와 공백을 정규화
- `YYYY.MM.DD`, `YYYY-MM-DD`, `YY.MM.DD`, `YYYY년 M월 D일` 후보 추출
- `유통기한`, `소비기한`, `까지`, `EXP`, `Best before` 주변 텍스트에 가중치 부여
- `제조일자`, `제조`, `MFG`는 유통기한 후보에서 우선순위를 낮춤
- 두 자리 연도 변환 규칙을 명시하고 실제 날짜인지 검증
- 과거 날짜를 무조건 제거하지 않고, 실제 만료 상품 사진을 허용하되 낮은 우선순위로 처리
- 결과를 `ExpiryOcrResult` 형식으로 변환

완료 기준

- 정상 형식, 잘못된 날짜, 날짜 여러 개, 제조일자와 유통기한 동시 표기 테스트 통과
- 파서는 브라우저 API나 React 상태에 의존하지 않음

### 3. 이미지 전처리와 OCR 실행

대상 파일

- `frontend/src/components/pages/items/ocr/imagePreprocess.ts`

작업

- 촬영 이미지에서 가이드 영역을 crop
- EXIF 회전과 세로·가로 방향 처리
- 긴 변 최대 크기와 JPEG 품질을 제한해 메모리 사용량 절감
- OCR 엔진을 브라우저 main thread에서 초기화하고 추론
- `idle`, `loading`, `ready`, `recognizing`, `success`, `error` 상태 정의
- 모달이 닫히거나 재촬영하면 Worker와 미디어 스트림을 정리

완료 기준

- OCR 중 진행 상태가 표시됨
- 이미지 처리 후 임시 Blob과 엔진 상태가 화면 종료 시 남지 않음
- 모바일 Safari에서 회전된 사진도 올바른 방향으로 처리

### 4. 촬영 UI 작성

대상 파일

- `frontend/src/components/pages/items/ocr/ExpiryOcrCapture.tsx`
- `frontend/src/components/pages/items/ocr/ExpiryOcrReview.tsx`
- 필요 시 `frontend/src/components/pages/items/ocr/ocrTypes.ts`

구조 원칙

- 유통기한 전용 UI이므로 `pages/items/ocr/`에 둔다.
- `atoms`, `molecules`, `organisms`에는 올리지 않는다.
- 반복되는 버튼 스타일은 기존 `cn()` 유틸을 사용한다.
- 새 툴팁이 필요하면 네이티브 `title` 대신 공유 `Tooltip`을 사용한다.

작업

- `input type="file"`과 `capture="environment"`를 사용한 모바일 카메라·파일 선택
- 라이브 카메라 미리보기와 날짜 영역 가이드는 후속 개선 항목으로 남김
- 카메라 권한 요청과 권한 거부 안내
- 재촬영, 사진 선택, 취소 버튼
- 모델 준비, OCR 진행, 실패 상태 표시
- 후보가 하나일 때 자동 선택
- 후보가 여러 개일 때 날짜와 주변 라벨을 함께 보여주는 선택 화면
- 선택한 날짜를 `YYYY-MM-DD`로 상위 컴포넌트에 전달

완료 기준

- 권한 거부·취소·재촬영·파일 선택이 모두 동작
- 저신뢰 결과가 자동 저장되지 않음
- 수동 `DateField` 입력으로 언제든 전환 가능

### 5. `AddItemModal` 연결

대상 파일

- `frontend/src/components/pages/items/AddItemModal.tsx`

작업

- 유통기한 영역에 `사진으로 입력` 진입 버튼 추가
- OCR 캡처 컴포넌트를 모달 내부 조건부 렌더링
- OCR 성공 시 `setExpiryDate(normalizedDate)` 호출
- 성공 메시지와 인식된 원문 일부를 짧게 표시
- OCR 오류가 품목 등록 오류와 섞이지 않도록 별도 상태로 관리
- 기존 빠른 날짜 버튼과 `DateField` 동작 유지

완료 기준

- OCR 없이 기존 등록 흐름이 이전과 동일하게 동작
- OCR로 날짜를 채운 뒤 품목 등록 API 요청이 기존 형식으로 전송됨
- 모달 닫기 시 카메라와 OCR 상태가 정리됨

### 6. 모델 캐시와 배포 설정

대상 파일

- `frontend/vite.config.ts`
- 필요 시 `frontend/public/ocr-models/`
- 필요 시 `frontend/src/components/pages/items/ocr/modelCache.ts`

작업

- 모델 버전과 자산 URL을 한 곳에서 관리
- 동일 출처 제공이 필요하면 모델 자산을 정적 빌드 결과에 포함
- 외부 CDN을 사용하면 버전 고정, CORS, 장애 시 오류 메시지 확인
- Service Worker 또는 Cache Storage에 모델을 캐시하는 전략 검증
- 모델을 Git에 넣기 전에 크기와 라이선스를 확인

완료 기준

- 첫 실행 이후 재실행에서 불필요한 모델 재다운로드가 발생하지 않음
- 새 모델 배포 시 이전 캐시가 잘못 재사용되지 않음
- 모델 자산을 불러오지 못해도 수동 입력은 사용 가능

### 7. 백엔드 검증 보강

대상 파일

- `backend/src/date.util.ts`
- `backend/src/items.module.ts`
- 관련 테스트 파일

작업

- 현재 `parseKstDate`의 `YYYY-MM-DD` 형식 검증을 유지
- 잘못된 달력 날짜가 조용히 넘어가지 않도록 날짜 유효성 검증 확인
- OCR 전용 API는 추가하지 않음
- 클라이언트가 조작한 날짜도 기존 API에서 동일하게 검증

완료 기준

- 유효한 날짜는 KST 자정으로 저장
- 잘못된 형식과 존재하지 않는 날짜는 4xx 응답
- 기존 품목 등록·수정 테스트 통과

### 8. 검증과 출시 전 점검

명령

```bash
pnpm --filter fridge-manager-frontend lint
pnpm --filter fridge-manager-frontend build
pnpm --filter fridge-manager-frontend format:check
pnpm --filter fridge-manager-backend lint
pnpm --filter fridge-manager-backend test
```

수동 테스트 기기

- Android Chrome 최신 버전
- iPhone Safari 최신 버전
- 데스크톱 Chrome 파일 선택
- 저사양 또는 오래된 모바일 브라우저 1종

사진 샘플

- 정면의 검은색 날짜 인쇄
- 약간 기울어진 날짜
- 반사가 있는 비닐 포장
- 제조일자와 유통기한이 함께 있는 포장
- `2026.12.30`, `26.12.30`, `2026년 12월 30일` 형식
- 날짜가 흐리거나 없는 사진

## 구현 후 확인할 지표

- 첫 모델 준비 시간
- 사진 촬영부터 후보 표시까지의 시간
- 자동 선택 성공률
- 후보 여러 개 표시 비율
- OCR 실패 후 수동 입력 전환 비율
- 브라우저별 실패율

원본 사진이나 OCR 원문은 수집하지 않는다. 품질 개선이 필요하면 사용자의 명시적 동의가 있는 테스트 데이터만 별도로 사용한다.

## 이후 확장 조건

다음 문제가 확인될 때만 서버 OCR fallback을 검토한다.

- 대상 휴대폰에서 자동 선택 성공률이 기준 이하
- 저사양 기기에서 체감 지연이 큼
- 여러 날짜와 상품 정보를 함께 추출해야 함
- 사용자가 촬영한 이미지를 서버에서 재처리해야 함

서버 fallback을 추가할 때도 클라이언트 OCR을 기본 경로로 유지하고, 실패·저신뢰 상황에만 제한한다.
