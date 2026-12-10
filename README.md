# 아르카나 사가 : 성역의 수호자 — 독립 서버 · Android 패키징

미니앱(`puzzle-dragon-rpg/`)과 **같은 코드**를 독립 서버로 띄우고, Capacitor로 Android APK를 만드는 패키지입니다.
게임 로직·데이터는 `app.py`(Flask + SQLite) 하나에 들어 있고, 화면은 `index.html` · `css/` · `js/` · `assets/` 입니다.

## 1. 구성

```
puzzle-dragon-rpg-release/
  app.py                 서버(Flask + SQLite) — 계정·세이브·소환·던전·전투 검증
  index.html  css/ js/ assets/    게임 화면과 일러스트
  wsgi.py Procfile Dockerfile     배포 진입점
  requirements.txt
  scripts/sync.py        미니앱 폴더 → 이 패키지로 최신 파일 복사
  mobile/                Capacitor Android 프로젝트
    package.json  capacitor.config.json
    scripts/build_www.py           www 생성 + 서버 주소 주입
  .github/workflows/android-apk.yml  APK 자동 빌드(GitHub Actions)
```

## 2. 로컬 실행

```bash
cd puzzle-dragon-rpg-release
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
DATA_DIR=./data PORT=8000 python3 app.py
# 브라우저: http://127.0.0.1:8000/
```

`DATA_DIR`(기본 `.`)에 `pad.db`(SQLite)가 생깁니다. **이 파일이 전부의 세이브**이므로 백업하세요.
게스트로 플레이한 기록은 `X-User` 값으로, 계정으로 플레이한 기록은 계정 ID로 분리 저장됩니다.

## 3. Docker

```bash
docker build -t arcana-saga .
docker run -p 8000:8000 -v arcana-data:/data arcana-saga
```

## 4. 무료 배포 예시 (Render / Railway / Fly.io)

- Build: `pip install -r requirements.txt`
- Start: `gunicorn wsgi:app --bind 0.0.0.0:$PORT --workers 1 --threads 8`
- 환경변수: `DATA_DIR=/var/data` + **영구 디스크**를 `/var/data`에 붙이기
  (디스크가 없으면 재배포 때 세이브가 사라집니다)
- SQLite를 쓰므로 **워커는 1개 + 스레드**로 두는 것을 권장합니다.

## 5. Android APK

```bash
cd mobile
npm install
python3 scripts/build_www.py --api https://내서버/api   # 서버 주소 주입
npx cap add android        # 최초 1회 (android/ 폴더 생성)
npx cap sync android
cd android && ./gradlew assembleDebug
# 결과: android/app/build/outputs/apk/debug/app-debug.apk
```

로컬에 Node/Android SDK가 없어도 됩니다. 저장소에 올린 뒤 GitHub Actions에서
**Actions → android-apk → Run workflow** 로 실행하면 `arcana-saga-apk` 아티팩트에 APK가 나옵니다.
(서버 주소는 input `api_base` 또는 저장소 시크릿 `ARCANA_API_BASE` 로 넘깁니다.)

서명 배포용으로는 다음 시크릿을 넣으면 release APK까지 함께 만듭니다.
`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`

> APK는 서버에 붙어서 동작합니다. 앱 안의 페이지에는 서버 주소가 `config.js` 로 박혀 있고,
> 서버는 `/api/*` 에 CORS를 허용합니다. 서버 주소를 바꾸려면 `build_www.py --api` 로 다시 빌드하세요.

## 6. 계정 (다중 계정)

- 회원가입: `POST /api/auth/register` `{username, password, adopt}`
- 로그인: `POST /api/auth/login` → `{token}` (이후 `Authorization: Bearer <token>`)
- 내 정보: `GET /api/auth/me` · 로그아웃: `POST /api/auth/logout`
- 이 기기 세이브 옮기기: `POST /api/auth/adopt` (`X-User` 헤더의 게스트 세이브 → 계정)
- 비밀번호는 PBKDF2-SHA256(12만 회, 계정별 salt)으로 저장합니다. 토큰은 30일 뒤 정리됩니다.
- 게임 데이터(재화·캐릭터·파티·클리어·미션·출석)는 `user_id`(= 계정 uid)별로 완전히 분리됩니다.

미니앱에서 열면 로그인하지 않는 한 **이 기기의 기존 세이브**가 그대로 이어집니다.

## 7. 미니앱과 동기화

미니앱 쪽을 고친 뒤에는:

```bash
python3 scripts/sync.py
python3 mobile/scripts/build_www.py --api https://내서버/api
```
