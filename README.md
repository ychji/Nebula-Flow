# TikTok Order Center

TikTok 팔로워 / 좋아요 / 조회수 주문을 처리하는 풀스택 웹 서비스입니다.

## 🔧 기술 스택

| 영역 | 기술 |
|---|---|
| 프론트엔드 | React 18, Vite, React Router, Framer Motion |
| 백엔드 | Node.js, Express |
| 인증 | Clerk |
| 데이터베이스 | Google Sheets API |
| 배포 | Netlify (클라이언트) + Render (서버) |
| CI/CD | GitHub Actions |

## 📁 프로젝트 구조

```
tiktok-order-center/
├── client/                 # React + Vite 프론트엔드
│   ├── src/
│   │   ├── pages/          # 페이지 컴포넌트 (Home, OrderPage, Login, Signup)
│   │   ├── context/        # 전역 상태 (AuthContext)
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── .env.example        # 환경변수 설정 예시
├── server/                 # Express 백엔드
│   ├── server.js           # API 엔드포인트
│   └── .env.example        # 환경변수 설정 예시
└── .github/workflows/      # GitHub Actions CI/CD
```

## 🚀 로컬 실행 방법

### 1. 환경변수 설정

```bash
# 클라이언트
cp client/.env.example client/.env
# client/.env 파일을 열어 Clerk Publishable Key 입력

# 서버
cp server/.env.example server/.env
# server/.env 파일을 열어 Clerk Secret Key, Spreadsheet ID 입력
# server/credentials.json 파일에 Google Service Account 정보 입력
```

### 2. 클라이언트 실행

```bash
cd client
npm install
npm run dev
```

### 3. 서버 실행

```bash
cd server
npm install
npm start
```

## ⚙️ 주요 기능

- **Clerk 소셜 로그인** — Google 계정으로 간편 가입/로그인
- **예치금 기반 결제** — 선충전 후 차감 방식의 사용자 잔액 관리
- **실시간 주문 처리** — 외부 SMM 패널 API 연동을 통한 주문 자동화
- **Google Sheets 연동** — 주문 내역 및 사용자 데이터를 스프레드시트에 기록
- **GitHub Actions 자동화** — 서버 슬립 방지 핑, PR 머지 자동 배포
- **반응형 UI** — 모바일/데스크톱 대응, Glassmorphism 디자인
