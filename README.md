# QuietSolve (짭콴다)

조용한 도서관에서도 촬영음 없이 문제를 찍어 **Wolfram Alpha API**로 단계별 풀이를 확인하고, 궁금한 풀이 단계를 터치하면 **Gemini 4 Hydrogen (`gemini-4-hydrogen`)**이 실시간 세부 해설을 제공하는 수학·과학 학습 도우미입니다.

## 주요 기능
- **0dB 도서관 무음 카메라**: WebRTC `getUserMedia({ video: ..., audio: false })` + `<canvas>` 프레임 캡처 방식으로 OS 셔터음 없이 조용히 문제를 촬영합니다. 사진 업로드, 클립보드 붙여넣기(`Ctrl+V`), 수식 직접 입력도 지원합니다.
- **문제 영역 크롭 & 비전 인식**: 촬영한 사진에서 원하는 문제만 손가락/마우스로 크롭하면 Hydrogen 비전이 수식(LaTeX)과 Wolfram Alpha 최적화 쿼리로 변환합니다.
- **Wolfram Alpha Full Results API v2 연동**: 2-pass `podstate` 확장(`Step-by-step solution`)으로 단계별 풀이 카드를 생성하고, Free tier AppID 환경에서는 결과 블록을 자동으로 터치 가능한 카드로 변환합니다.
- **터치 기반 Hydrogen 세부 해설**: 어느 단계든 터치하면 모바일에서는 드래그 닫기 가능한 Vaul 스타일 Bottom Sheet, 데스크톱에서는 Side Drawer가 열려 핵심 원리·사용 공식·생략된 중간 전개·실수 포인트를 스트리밍으로 설명합니다.
- **즉시 체험 데모 모드**: API 키가 없어도 내장된 3종의 예제(부분적분, 이차방정식, 삼차함수 극값)로 전체 흐름을 바로 체험할 수 있습니다.

## 실행 방법

### 1. 환경 변수 설정 (선택 — 데모 모드는 키 없이 동작)
`.env.example`을 복사해 `.env` 파일을 만들고 키를 입력하거나, 앱 우측 상단 **설정(톱니바퀴)**에서 직접 입력할 수 있습니다.

```env
WOLFRAM_APP_ID=your_wolfram_appid
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-4-hydrogen
PORT=3000
```

### 2. 개발 서버 실행
```bash
npm install
npm run dev
```
- 프론트엔드: `http://localhost:5173`
- 백엔드 API: `http://127.0.0.1:3000`

### 3. 도서관에서 스마트폰 카메라로 사용하기 (HTTPS 필요)
모바일 브라우저는 보안상 `localhost` 외의 네트워크 접속 시 **HTTPS**에서만 카메라를 허용합니다.
```bash
npm run dev:https
```
같은 Wi-Fi에 연결된 스마트폰에서 터미널에 표시되는 `https://<PC-IP>:5173` 주소로 접속하고(자체 서명 인증서 경고 1회 허용), 브라우저의 **홈 화면에 추가**를 누르면 앱처럼 무음 촬영을 사용할 수 있습니다.

### 4. 검증 및 프로덕션 빌드
```bash
npm run typecheck
npm test
npm run build
npm start
```

## 적용된 UI/UX 디자인 스킬
`design-system/quietsolve/MASTER.md`에 전체 스펙이 정리되어 있습니다.
1. **`ui-ux-pro-max`**: WCAG AA 명암비, 시맨틱 라이트/다크 토큰, 최소 44×44px 터치 타깃, SVG 전용 아이콘(`lucide-react`), `safe-area-inset` 준수.
2. **`emil-design-eng`**: 커스텀 이징(`--ease-out`, `--ease-drawer`), `scale(0.97)` 프레스 피드백, `transition: all` / `scale(0)` 배제, 포인터 캡처 + 경계 댐핑 바텀시트, `@media (hover: hover)` 호버 게이팅, `prefers-reduced-motion` 준수.
3. **`frontend-design-direction` & `make-interfaces-feel-better`**: 도서관 저눈부심 Warm Obsidian 다크 모드 기본값, 동심원 곡률, `tabular-nums`, `text-wrap: balance/pretty`, 이미지 뉴트럴 인셋 아웃라인.
