# 한글 따라 쓰기

손가락으로 한글을 따라 쓰며 배우는 iPad용 웹앱입니다. 특수교육 교실에서 쓰는 것을 목표로 합니다.

- 선 긋기, 자음, 모음, 글자, 받침 글자, 낱말의 여섯 단계
- 따라 쓰기 → 점선 → 시작점 → 혼자 쓰기로 도움을 줄여 가는 네 단계
- 교사가 넣은 낱말로 바로 연습
- 로그인과 서버가 없고, 기록은 그 iPad에만 저장

## 개발

Node.js 22 이상이 필요합니다.

```bash
npm install
npm run dev
```

| 명령 | 하는 일 |
|---|---|
| `npm test` | 획 데이터와 따라 쓰기 판정 검사 |
| `npm run build` | 배포용 앱을 `dist`에 만들기 (HTTPS 주소에 올리면 설치, 오프라인 사용 가능) |
| `npm run build:single` | 파일 하나짜리 미리보기를 `dist-single`에 만들기 |

설계는 [docs/design.md](docs/design.md)에 있습니다.
