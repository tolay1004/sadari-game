"""Vercel 서버리스 진입점. Vercel은 이 파일의 `app` 객체를 실행합니다."""

import os
import sys

# 상위 폴더(app.py, ladder.py 가 있는 곳)를 import 경로에 추가
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from app import app  # noqa: E402,F401
