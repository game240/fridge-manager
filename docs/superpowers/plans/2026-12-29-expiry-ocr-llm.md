# OCR 결과 LLM parser 구현 계획

## 전제

- 브라우저 OCR과 규칙 기반 날짜 파서는 이미 구현되어 있다.
- 날짜가 명확한 경우 LLM 호출을 생략한다.
- LLM parser는 애매한 OCR 결과의 보조 경로다.
- 이미지는 서버로 보내지 않고 OCR line 데이터만 전달한다.

## 작업 순서

### 1. OCR 결과 계약 확장

대상 파일

- `frontend/src/components/pages/items/ocr/ocrTypes.ts`
- `frontend/src/components/pages/items/ocr/ocrEngine.ts`

작업

- OCR line에 `text`, `score`, `box`를 포함
- 규칙 기반 파서의 `needsConfirmation`과 후보 이유를 유지
- LLM 호출 조건을 순수 함수로 분리
- OCR line이 하나라도 있으면 전체 OCR 결과를 LLM 호출 대상으로 표시

완료 기준

- 현재 이미지 OCR 흐름의 반환 형식이 깨지지 않음
- 애매한 후보만 LLM 호출 대상으로 표시됨

### 2. 백엔드 LLM parser endpoint 추가

대상 파일

- `backend/src/ocr.module.ts`
- `backend/src/ocr.controller.ts`
- `backend/src/ocr.service.ts`
- `backend/src/app.module.ts`

작업

- `POST /api/ocr/expiry/parse` 추가
- 요청 DTO에 OCR line, 오늘 날짜, 타임존 검증 추가
- 기존 access code guard 적용
- 환경 변수가 없으면 비활성 응답 반환
- 설정된 OpenAI 호환 endpoint에 서버에서 요청
- temperature를 0에 가깝게 설정
- JSON schema 또는 구조화 출력 사용
- timeout과 upstream 오류 처리

완료 기준

- API key가 브라우저 번들에 포함되지 않음
- 비활성 상태에서 서버가 안정적으로 응답
- upstream 오류가 500으로 원문을 노출하지 않음

### 3. 응답 검증과 날짜 정규화

대상 파일

- `backend/src/date.util.ts`
- `backend/src/ocr.service.ts`

작업

- JSON 타입과 필수 필드 검증
- `YYYY-MM-DD`와 실제 달력 날짜 검증
- 허용 연도 범위 적용
- `confidence` 범위 검증
- LLM evidence와 OCR line의 연결 여부를 확인할 수 있도록 응답에 보존

완료 기준

- 잘못된 JSON과 날짜는 사용되지 않음
- LLM이 만든 존재하지 않는 날짜가 데이터베이스까지 도달하지 않음

### 4. 프론트엔드 fallback 연결

대상 파일

- `frontend/src/api.ts`
- `frontend/src/components/pages/items/ocr/llmExpiryParser.ts`
- `frontend/src/components/pages/items/ocr/ExpiryOcrCapture.tsx`

작업

- OCR line이 있으면 `/api/ocr/expiry/parse` 호출
- 응답이 유효하면 후보 또는 자동 입력 제안으로 반영
- `needsConfirmation`이 참이면 선택 UI 유지
- 오류·timeout은 기존 규칙 기반 후보 UI로 복귀
- LLM 처리 중 상태와 재시도 메시지 표시

완료 기준

- LLM이 꺼진 상태에서도 기존 OCR 기능이 동일하게 작동
- LLM 결과가 규칙 기반 명확한 후보를 조용히 덮어쓰지 않음
- 사용자는 LLM 제안 날짜를 확인하거나 수정할 수 있음

### 5. 환경 설정과 운영 문서

대상 파일

- `.env.development.example`
- `.env.production.example`
- `README.md`

추가 설정

```env
EXPIRY_LLM_ENABLED=false
EXPIRY_LLM_BASE_URL=http://localhost:8000/v1
EXPIRY_LLM_MODEL=replace-with-a-vision-or-text-model
EXPIRY_LLM_API_KEY=
EXPIRY_LLM_TIMEOUT_MS=5000
```

작업

- 기본값은 비활성화
- vLLM·OpenAI 호환 서버 설정 예시를 문서화
- key와 endpoint를 프론트엔드 환경 변수로 두지 않음
- OCR 원본 이미지를 저장하지 않는 정책을 문서화

### 6. 검증

정적 검증

```bash
pnpm --filter fridge-manager-frontend format:check
pnpm --filter fridge-manager-frontend exec eslint src
pnpm --filter fridge-manager-backend lint
pnpm build
git diff --check
```

시나리오 검증

- 명확한 `EXP 2026.12.30`
- `유통기한 2026.01.01부터 2026.01.31까지`
- 제조일자와 유통기한이 함께 있는 텍스트
- 유통기한과 소비기한이 함께 있는 텍스트
- 날짜 후보가 없는 OCR
- LLM timeout
- 잘못된 날짜를 반환하는 LLM
- LLM 비활성 상태

## 현재 이미지 테스트에서 확인된 한계

현재 OCR 모델은 숫자는 인식했지만 한글 라벨을 자주 놓쳤다. LLM에 OCR 텍스트만 보내면 라벨이 OCR 결과에서 사라진 사례를 완전히 복구할 수 없다. 이 경우에는 한국어 OCR 모델 교체 또는 이미지까지 보내는 VLM fallback을 별도 단계로 평가해야 한다.
