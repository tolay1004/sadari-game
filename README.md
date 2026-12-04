# 🪜 사다리타기 게임

참여자 인원수와 이름을 입력하면 무작위 사다리를 만들어 결과를 뽑아주는 웹 게임입니다.
Python(Flask)으로 사다리 로직을 처리하고, 브라우저(Canvas + Web Audio)에서 애니메이션, 팡파레, 색종이 효과를 보여줍니다.

## 🌐 데모

- **배포 주소**: https://sadari-game-pi.vercel.app
- **GitHub 저장소**: https://github.com/tolay1004/sadari-game

## ✨ 주요 기능

- **참여자 인원수 입력** (2 ~ 10명)
- **참여자 이름 / 결과 입력** (결과는 선택 사항, 비워두면 `결과 N`으로 자동 입력)
- **사다리 자동 생성** – 서버(Python)에서 가로줄을 무작위로 만들고 인접 가로줄이 겹치지 않도록 보장
- **경로 애니메이션** – 모든 참여자의 이동 경로가 색깔별로 동시에 그려짐
- **최종 결정 팝업** – 참여자별 결과를 표로 보여 줌
- **음향 & 팡파레** – Web Audio API로 합성한 멜로디와 드럼 롤 (외부 음원 파일 불필요)
- **색종이(Confetti) 효과** – 결과 발표와 동시에 화면에 색종이 발사
- **다시 뽑기** – 같은 참여자로 새 사다리를 즉시 생성

## 🗂 프로젝트 구조

```
1 game/
├─ app.py              # Flask 앱 (로컬 실행 진입점, 라우트)
├─ ladder.py           # 사다리 생성/추적 로직 (Python)
├─ test_ladder.py      # 사다리 로직 단위 테스트
├─ requirements.txt    # 의존성 (Flask)
├─ templates/
│  └─ index.html       # 메인 화면
├─ static/
│  ├─ css/style.css    # 스타일
│  └─ js/game.js       # 사다리 그리기, 애니메이션, 사운드, 팝업
├─ api/
│  └─ index.py         # Vercel 서버리스 진입점
├─ vercel.json         # Vercel 배포 설정
├─ .vscode/launch.json # VS Code 실행/디버그 설정
└─ .gitignore
```

## 🚀 VS Code에서 실행하기

### 1) 사전 준비
- Python 3.10 이상
- VS Code + **Python** 확장 프로그램

### 2) 프로젝트 열기 및 의존성 설치
VS Code에서 프로젝트 폴더를 열고 터미널(`Ctrl + `` ` ``)을 띄운 뒤 실행합니다.

```bash
# (선택) 가상환경 만들기
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate

# 의존성 설치
pip install -r requirements.txt
```

### 3) 서버 실행
```bash
python app.py
```

브라우저에서 **http://127.0.0.1:5000** 으로 접속합니다.

> VS Code의 **실행 및 디버그(F5)** 에서 `사다리타기 (Flask) 실행`을 선택해도 됩니다.

### 4) 테스트 실행 (선택)
```bash
python -m unittest -v
```

## 🎮 사용 방법

1. **참여자 인원수**를 입력하고 `입력칸 만들기`를 누릅니다.
2. 각 참여자의 **이름**을 입력합니다. 결과(예: `1등`, `꽝`)는 선택 입력입니다.
3. `🎲 사다리 시작!`을 누르면 사다리가 그려지고 경로가 애니메이션으로 표시됩니다.
4. 애니메이션이 끝나면 **팡파레**가 울리고, 색종이가 터지며, **최종 결정 팝업**이 나타납니다.
5. `다시 뽑기`로 새 사다리를 만들 수 있습니다.

> 💡 브라우저 정책상 소리는 사용자가 버튼을 누른 뒤에만 재생됩니다. `사다리 시작!` 클릭 시 자동으로 오디오가 활성화됩니다.

## 🔌 API

### `POST /api/ladder`

요청 (JSON)
```json
{
  "names": ["철수", "영희", "민수"],
  "results": ["1등", "2등", "꽝"]
}
```

응답 (JSON, 요약)
```json
{
  "players": ["철수", "영희", "민수"],
  "results": ["1등", "2등", "꽝"],
  "height": 16,
  "bars": [[0], [], [1], "..."],
  "paths": [
    { "name": "철수", "start": 0, "end": 1, "positions": [1, 1, "..."], "result": "2등" }
  ]
}
```

- 참여자 수가 2~10명이 아니거나 이름이 비어 있으면 `400` 과 함께 `{"error": "..."}` 를 반환합니다.

## ☁️ Vercel 배포

이 프로젝트는 `vercel.json` 과 `api/index.py` 로 Vercel의 Python(Flask) 런타임에 맞춰져 있습니다.

### 방법 A – Vercel 웹사이트에서 (가장 간단)
1. [vercel.com](https://vercel.com) 에 GitHub 계정으로 로그인
2. **Add New → Project** 선택 후 이 저장소(`1 game`) 가져오기
3. 설정 변경 없이 **Deploy** 클릭

### 방법 B – Vercel CLI
```bash
npm i -g vercel
vercel login
vercel --prod
```

배포가 끝나면 `https://<프로젝트명>.vercel.app` 주소가 발급됩니다.

## 🧩 기술 스택

| 구분 | 사용 기술 |
| --- | --- |
| 백엔드 | Python 3, Flask |
| 사다리 로직 | Python (random, 경로 추적) |
| 프론트엔드 | HTML, CSS, JavaScript |
| 그래픽 | Canvas 2D API, 색종이(Confetti) 직접 구현 |
| 사운드 | Web Audio API (팡파레 합성) |
| 배포 | Vercel (Python Serverless) |

## 📝 라이선스

자유롭게 학습 및 수정하여 사용하셔도 됩니다.
