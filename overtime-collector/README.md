# 초과근무 취합 사이트

팀원이 초과근무 당일 성명, 시간, 사유를 등록하고 담당자가 날짜별 현황을 취합하는 간단한 웹사이트입니다.

## 포함 기능

- 팀원 8명 선택
- 초과근무 날짜, 시작·종료 시간, 사유 입력
- 초과근무 시간 자동 계산
- 같은 사람·같은 날짜 재등록 시 기존 기록 수정
- 날짜별 제출/미제출 인원 확인
- 날짜별 총 초과근무 시간 계산
- CSV 다운로드
- 모바일 화면 지원

팀원:
김동욱, 서민진, 정유석, 장동호, 이다연, 장래홍, 조예은, 김형섭

## 1. Supabase 데이터베이스 만들기

1. Supabase에서 새 프로젝트를 만듭니다.
2. 왼쪽 `SQL Editor` 메뉴로 이동합니다.
3. 이 프로젝트의 `schema.sql` 내용을 전체 복사하여 실행합니다.
4. `Project Settings > API`에서 다음 두 값을 확인합니다.
   - Project URL
   - anon public key
5. `config.js`를 열어 값을 입력합니다.

```javascript
window.APP_CONFIG = {
  SUPABASE_URL: "https://프로젝트ID.supabase.co",
  SUPABASE_ANON_KEY: "anon-public-key"
};
```

`anon key`는 브라우저용 공개 키입니다. `service_role key`는 절대로 넣지 마세요.

## 2. 컴퓨터에서 실행 확인

VS Code에서 `Live Server` 확장을 사용하거나 아래 명령을 실행합니다.

```bash
python -m http.server 8000
```

브라우저에서 `http://localhost:8000`으로 접속합니다.

## 3. GitHub Pages로 배포

1. GitHub에서 새 저장소를 만듭니다.
2. 이 폴더 안의 파일을 모두 저장소에 업로드합니다.
3. GitHub 저장소의 `Settings > Pages`로 이동합니다.
4. `Deploy from a branch`를 선택합니다.
5. Branch를 `main`, 폴더를 `/root`로 설정하고 저장합니다.
6. 잠시 후 생성된 주소로 접속합니다.

## 보안 주의

현재 버전은 팀 내부에서 빠르게 사용하는 MVP입니다. URL을 아는 사람은 취합 현황과 사유를 볼 수 있습니다. 회사 외부 공개 저장소에 올릴 경우 실제 업무상 민감한 내용을 입력하지 마세요.

보안을 강화하려면 다음 단계로 Supabase 이메일 로그인 또는 사내 계정 인증을 추가해야 합니다.
