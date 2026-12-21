# 야간 연구소 — 독립영화 공유 플랫폼

독립영화를 업로드하고, 작품을 감상하고, 좋아요·댓글·커뮤니티 게시글로 소통하는 풀스택 웹 프로젝트입니다.

## 기술 스택
- Frontend: React + Vite
- Backend: Node.js + Express
- 데이터 저장: JSON 파일 (`server/data/db.json`)
- 영상 파일: `server/uploads/`에 저장

> 학습·개발용 MVP입니다. 실제 공개 서비스로 운영하기 전에는 로그인/권한, 저작권 신고, 영상 인코딩·스트리밍, 클라우드 저장소, 악성 파일 검사, 개인정보 보호 기능을 추가해야 합니다.

## 실행 방법

### 1. 준비
- Node.js 20 이상 설치
- VS Code에서 이 폴더 열기

### 2. 터미널에서 루트 폴더에 명령 실행
```bash
npm install
npm run install:all
npm run dev
```

브라우저에서 아래 주소를 엽니다.
- 홈페이지: http://localhost:5173
- API 상태 확인: http://localhost:4000/api/health

## 폴더 구조
```text
야간연구소/
├─ client/                 # React 프론트엔드
│  ├─ src/
│  │  ├─ components/
│  │  ├─ App.jsx
│  │  ├─ api.js
│  │  ├─ main.jsx
│  │  └─ styles.css
│  ├─ index.html
│  └─ package.json
├─ server/                 # Express 백엔드
│  ├─ data/db.json         # 게시글·댓글·좋아요·작품 정보
│  ├─ uploads/             # 업로드 영상 저장 위치
│  ├─ src/
│  │  ├─ db.js
│  │  └─ index.js
│  └─ package.json
└─ package.json
```

## 주요 기능
- 독립영화 업로드: 제목, 감독, 소개, 장르, 영상 파일
- 작품 탐색: 제목·감독 검색 및 장르 필터
- 영상 재생: 브라우저 내 HTML5 플레이어
- 좋아요: 작품별 좋아요 토글
- 조회수: 작품 상세 진입 시 조회수 증가
- 정렬: 최신순 / 인기순(좋아요 우선, 동률이면 조회수)
- 작품 댓글: 감상평 작성
- 커뮤니티: 자유 게시글 작성·조회·댓글·좋아요·조회수
- 장르: 청춘, 로맨스, 드라마, 공포, 호러, 스릴러, 미스터리, 다큐멘터리 등
- 데이터 유지: 서버 재시작 후에도 JSON 데이터와 업로드 영상 유지

## 참고
- 기본 업로드 제한은 영상 500MB입니다. `server/src/index.js`의 `MAX_FILE_SIZE` 값을 바꿀 수 있습니다.
- 현재는 간단한 닉네임 입력 방식이며 계정 인증은 구현하지 않았습니다.
- JSON 파일 저장은 소규모 데모용입니다. 다중 사용자 실서비스에는 PostgreSQL 등 데이터베이스를 권장합니다.
