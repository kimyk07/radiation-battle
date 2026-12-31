# 방사선 배틀 서버

Claude 계정이나 이메일 초대 없이, 링크만으로 3~8명이 함께 하는 버전입니다.

## 인터넷에 올리기 (GitHub + Render)

1. GitHub에 가입하고 새 저장소(New repository)를 만듭니다. 이름은 `radiation-battle` 로 합니다.
2. 이 압축을 풀고, 폴더 **안의** 파일과 `public` 폴더를 저장소의 Add file > Upload files 화면에 끌어다 놓은 뒤 Commit changes 를 누릅니다. `server.js` 가 저장소 첫 화면에 바로 보여야 합니다.
3. render.com 에 GitHub 계정으로 가입하고 New > Web Service 에서 이 저장소를 고릅니다.
4. 아래처럼 입력하고 배포합니다.
   - Language: `Node`
   - Region: `Singapore`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance Type: `Free`
5. 배포가 끝나면 나오는 `https://....onrender.com` 주소를 친구에게 보냅니다.

## 내 컴퓨터에서 켜기 (같은 와이파이)

1. nodejs.org 에서 Node.js LTS 를 설치합니다.
2. 이 폴더에서 터미널을 열고 `npm install`, `npm start` 를 차례로 실행합니다.
3. 화면에 나온 "같은 와이파이" 주소를 친구 휴대폰에서 엽니다. 학교 와이파이는 기기끼리의 연결을 막는 경우가 있습니다.

## 파일

- `server.js`: 화면을 보내 주고 방별로 상태를 전달하는 서버
- `public/index.html`: 게임 전체. 체력, 가격 같은 숫자는 `CFG`, `WEAPONS`, `SUITS` 에 있습니다.
- `public/online.js`: 서버와의 통신
- `public/manifest.json`, `public/sw.js`: 앱으로 설치하기 위한 파일
