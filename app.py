"""사다리타기 Flask 앱 진입점.

실행 방법 (VS Code 터미널):
    python app.py
그 다음 브라우저에서 http://127.0.0.1:5000 으로 접속하세요.
"""

from flask import Flask, jsonify, render_template, request

from ladder import MAX_PLAYERS, MIN_PLAYERS, generate_game

app = Flask(__name__)


@app.route("/")
def index():
    return render_template("index.html", min_players=MIN_PLAYERS, max_players=MAX_PLAYERS)


@app.post("/api/ladder")
def api_ladder():
    """참여자 이름/결과를 받아 사다리 한 판을 생성해 JSON으로 돌려줍니다."""
    data = request.get_json(silent=True) or {}
    try:
        game = generate_game(data.get("names", []), data.get("results", []))
    except ValueError as err:
        return jsonify({"error": str(err)}), 400
    return jsonify(game)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
