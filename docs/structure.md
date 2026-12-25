# 공용 냉장고 반출입 관리 체계 구현 계획 (MVP)

8명 내외의 신뢰할 수 있는 지인들이 사용하는 경량 공용 냉장고 관리 웹 앱(모바일 퍼스트 PWA)입니다. 이미지 업로드는 제외하고, **빠른 입출고 UX**와 **단순한 유지보수**에 집중합니다.

---

## 1. 기술 스택 및 아키텍처

- **Backend**: NestJS (TypeScript), Prisma ORM, `@nestjs/schedule`
- **Database**: SQLite (단일 파일 `./data/fridge.db`, Docker 볼륨 마운트)
- **Frontend**: React (Vite) + Tailwind CSS (모바일 최적화 PWA, `vite-plugin-pwa`)
- **Validation**: `class-validator`, `class-transformer`
- **Hosting/Deploy**: Docker Compose 단일 구성 (NestJS에서 React 빌드 정적 파일 서빙 또는 Nginx 분리)
- **제외 항목**: 이미지 업로드(S3/R2), OAuth/소셜 로그인, 복잡한 JWT Refresh Token 체계, Redis/외부 큐

---

## 2. 인증 및 보안 전략 (경량)

- **방식**: 공용 입장 코드 1개(`.env`의 `ACCESS_CODE`) + 이름 선택 + 클라이언트 `localStorage` 유지
- **동작 흐름**:
  1. 최초 접속 시 공용 입장 코드 입력 (`POST /api/auth/verify`)
  2. 코드 일치 시 서버에서 단순 확인 응답 반환 → 클라이언트가 `localStorage`에 `accessCode`, `userId`, `userName` 저장
  3. 이후 모든 API 요청 헤더에 `x-access-code: <ACCESS_CODE>` 포함
  4. NestJS 전역 가드(`AccessCodeGuard`)에서 헤더 값 검증 (`@Public()` 데코레이터가 붙은 엔드포인트/헬스체크/알림 요약 API 예외 처리 가능)

---

## 3. 데이터 모델 (`prisma/schema.prisma`)

SQLite는 네이티브 `enum`을 지원하지 않으므로 `String`으로 저장하고 NestJS DTO에서 `@IsIn(...)`으로 검증합니다.

```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL") // file:./data/fridge.db
}

generator client {
  provider = "prisma-client-js"
}

model User {
  id        Int          @id @default(autoincrement())
  name      String       @unique
  colorCode String       // UI 소유자 배지 구분용 HEX (예: #3B82F6)
  items     FridgeItem[]
}

model FridgeItem {
  id         Int      @id @default(autoincrement())
  name       String
  zone       String   @default("FRIDGE") // FRIDGE | FREEZER
  isShared   Boolean  @default(false)    // false: 개인, true: 공용(나눔 가능)
  quantity   Int      @default(1)
  expiryDate DateTime                    // 유통기한 (자정 기준 KST/UTC 일관 유지)
  status     String   @default("STORED") // STORED | CONSUMED | DISCARDED
  createdAt  DateTime @default(now())

  userId     Int
  user       User     @relation(fields: [userId], references: [id])

  @@index([status, expiryDate])
}
```

### 허용 상수 값
- `zone`: `'FRIDGE'` | `'FREEZER'`
- `status`: `'STORED'` | `'CONSUMED'` | `'DISCARDED'`

---

## 4. API 명세

Base URL: `/api` (모든 요청은 `/auth/verify` 제외 `x-access-code` 헤더 필요)

| Method | Endpoint | 설명 | 주요 요청/쿼리 |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/verify` | 공용 입장 코드 검증 | `{ code: string }` |
| `GET` | `/users` | 등록된 사용자 목록 조회 | - |
| `POST` | `/users` | 신규 사용자 등록 (이름, 랜덤/지정 컬러) | `{ name: string, colorCode?: string }` |
| `GET` | `/items` | 품목 목록 조회 (기본 `STORED`, 유통기한 오름차순) | `?zone=FRIDGE&mineUserId=1&expiringDays=2` |
| `POST` | `/items` | 신규 품목 등록 | `{ name, zone, isShared, quantity, expiryDate, userId }` |
| `PATCH` | `/items/:id` | 품목 수정 (수량, 유통기한, 상태 변경 등) | `{ quantity?, expiryDate?, status?, isShared?, zone? }` |
| `DELETE` | `/items/:id` | 오등록 품목 완전 삭제 | - |
| `GET` | `/alerts/daily-summary` | D-2 이하 임박·만료 품목을 텍스트로 반환 (카카오톡/봇 연동용) | `?days=2` |

---

## 5. 알림 설계 (카카오톡 단톡방 대응)

카카오톡은 무료 공식 단톡방 웹훅 API가 없으므로, 백엔드에서는 **알림 메시지 생성과 발송 인터페이스를 분리**합니다.

1. **`AlertsService.buildDailySummaryText(days = 2)`**:
   - `status === 'STORED'`이고 `expiryDate <= 오늘 + days일`인 품목 조회
   - 출력 예시:
     ```text
     [공용 냉장고 반출입 관리 체계 유통기한 알림]
     - [D-0] 우유 (민수, 냉장)
     - [D-1] 두부 2개 (지현, 냉동/공용)
     ```
2. **발송 어댑터 구조**:
   - `GET /api/alerts/daily-summary`: 메신저봇R 등 외부 안드로이드 봇이 폴링해서 단톡방에 전송할 수 있도록 텍스트/JSON 반환
   - `@Cron('0 0 9 * * *', { timeZone: 'Asia/Seoul' })`: 매일 오전 9시 집계 실행 (추후 Discord/Telegram/카카오톡 발송 로직 연결 지점)

---

## 6. 단계별 구현 태스크 (Codex 작업 지시용)

### Phase 1: Backend (NestJS + Prisma + SQLite)
- [ ] NestJS 프로젝트 초기화 및 필수 패키지 설치 (`@prisma/client`, `prisma`, `class-validator`, `class-transformer`, `@nestjs/schedule`, `@nestjs/config`, `@nestjs/serve-static`)
- [ ] `src/main.ts`에 전역 `ValidationPipe({ whitelist: true, transform: true })`, CORS 설정, `api` 글로벌 프리픽스 적용
- [ ] `prisma/schema.prisma` 작성 및 초기 마이그레이션 실행 (`file:./data/fridge.db`)
- [ ] `prisma/seed.ts` 작성 (테스트용 멤버 8명 및 샘플 품목 몇 개 시드)
- [ ] `PrismaModule` / `PrismaService` 구현
- [ ] `AccessCodeGuard` 구현 (`x-access-code` 헤더 검증, `@Public()` 메타데이터 지원)
- [ ] `AuthModule`, `UsersModule`, `ItemsModule`, `AlertsModule` 구현
- [ ] 간단 통합 검증: 품목 등록 → 필터 조회 → 소비 완료 처리 → `daily-summary` 텍스트 출력 확인

### Phase 2: Frontend (React + Vite + Tailwind PWA)
- [ ] Vite React(TypeScript) 프로젝트 생성 및 Tailwind CSS, `vite-plugin-pwa`, `lucide-react` 설정
- [ ] API 클라이언트 유틸 작성 (`x-access-code` 자동 첨부, 401 시 입장 화면으로 리다이렉트)
- [ ] **입장 화면**: 공용 코드 입력 → 본인 이름 선택(또는 신규 추가) → `localStorage` 저장
- [ ] **메인 대시보드 (모바일 퍼스트)**:
  - 상단 임박 품목 요약 배너 (D-2 이하 건수)
  - 구역 탭 필터: `전체` / `냉장` / `냉동` + `내 것만 보기` 토글
  - 품목 리스트 카드: `[D-Day]` 배지, 품목명, 수량, `[공용]` 배지, 소유자 컬러 배지, 상태에 따른 `먹었어요` 또는 `버렸어요` 버튼
  - 우측 하단 `+` 플로팅 액션 버튼 (FAB)
- [ ] **빠른 등록 바텀시트/모달**:
  - 자주 넣는 품목 칩 버튼 (`우유`, `계란`, `두부`, `닭가슴살`, `반찬`, `김치` 등)
  - 유통기한 원탭 버튼 (`오늘`, `+3일`, `+7일`, `+14일`, `직접 선택`)
  - 구역 선택 버튼, 수량 `+/-`, 공용 토글
- [ ] **소비/폐기 기록 및 정리 화면 (선택 탭)**: 최근 완료 내역 확인 및 오처리 복구(`STORED`)/삭제

### Phase 3: 배포 준비 (Docker)
- [ ] 멀티 스테이지 `Dockerfile` 작성 (Frontend 빌드 → Backend 빌드 → `@nestjs/serve-static`으로 단일 포트 서빙 또는 Nginx 분리)
- [ ] `docker-compose.yml` 작성 (`./data:/app/data` SQLite 볼륨 마운트, `.env` 주입, `TZ=Asia/Seoul`)
- [ ] `.env.example` 작성 (`DATABASE_URL`, `ACCESS_CODE`, `PORT`)
- [ ] 실행 가이드 `README.md` 작성 (로컬 실행, 마이그레이션, 배포 방법)

---

## 7. 구현 시 주의사항 (제약 조건)

- **타임존**: 모든 `expiryDate` 비교와 크론잡은 `Asia/Seoul` 기준으로 일관되게 계산합니다.
- **유통기한 경과**: 보관 목록에서 기한이 지난 품목은 경고 스타일과 `버렸어요` action을 사용합니다. action 실행 전 확인 modal을 표시합니다.
- **품목 상세**: 품목 카드를 누르면 상세 정보 modal을 열고, 수정 action으로 이름과 품목 정보를 편집합니다.
- **SQLite 동시성**: Prisma 연결 시 파일 경로(`./data`)가 존재하는지 확인하고, Docker 환경에서 볼륨 권한 문제를 피합니다.
- **단순함 유지**: 8명 규모이므로 과도한 추상화, 불필요한 디자인 패턴, 이미지 업로드 관련 코드는 작성하지 않습니다.
