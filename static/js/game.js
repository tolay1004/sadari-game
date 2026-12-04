/* 사다리타기 프론트엔드
 * - 인원수/이름/결과 입력칸 생성
 * - /api/ladder (Python) 로 사다리 데이터 요청
 * - Canvas 로 사다리 그리기 + 경로 애니메이션
 * - 완료 시 팡파레(Web Audio), 색종이 효과, 결과 팝업 */
(function () {
  "use strict";

  const MIN = 2;
  const MAX = 10;
  const COLORS = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6",
                  "#ec4899", "#14b8a6", "#f97316", "#6366f1", "#84cc16"];
  const LAYOUT = { colGap: 130, sideMargin: 70, top: 70, bottom: 70, rowH: 20 };
  const ANIM_MS = 2800;

  const $ = (id) => document.getElementById(id);
  const countInput = $("count");
  const playersBox = $("players");
  const btnStart = $("btn-start");
  const stage = $("stage");
  const canvas = $("ladder");
  const ctx = canvas.getContext("2d");
  const modal = $("modal");
  const resultTable = $("result-table");
  const confettiCanvas = $("confetti");
  const cctx = confettiCanvas.getContext("2d");

  let geo = null;          // 현재 사다리 좌표 정보
  let busy = false;        // 애니메이션/요청 중 여부
  let audioCtx = null;
  let currentGame = null;

  /* ---------- 입력칸 생성 ---------- */
  function makeInputs() {
    const n = parseInt(countInput.value, 10);
    if (!Number.isInteger(n) || n < MIN || n > MAX) {
      alert(`참여자 인원수는 ${MIN}~${MAX}명 사이로 입력하세요.`);
      return;
    }
    playersBox.innerHTML = "";

    const head = document.createElement("div");
    head.className = "player-row head";
    head.innerHTML = "<span>No</span><span>참여자 이름</span><span>결과 (선택)</span>";
    playersBox.appendChild(head);

    for (let i = 0; i < n; i++) {
      const row = document.createElement("div");
      row.className = "player-row";

      const idx = document.createElement("span");
      idx.className = "idx";
      idx.textContent = String(i + 1);

      const nameIn = document.createElement("input");
      nameIn.type = "text";
      nameIn.className = "name-input";
      nameIn.maxLength = 10;
      nameIn.placeholder = `이름 ${i + 1}`;

      const resIn = document.createElement("input");
      resIn.type = "text";
      resIn.className = "result-input";
      resIn.maxLength = 20;
      resIn.placeholder = `결과 ${i + 1} (비워두면 자동)`;

      row.append(idx, nameIn, resIn);
      playersBox.appendChild(row);
    }
    playersBox.classList.remove("hidden");
    btnStart.classList.remove("hidden");
    playersBox.querySelector(".name-input").focus();
  }

  function collectInputs() {
    const rows = playersBox.querySelectorAll(".player-row:not(.head)");
    const names = [];
    const results = [];
    rows.forEach((row) => {
      names.push(row.querySelector(".name-input").value.trim());
      results.push(row.querySelector(".result-input").value.trim());
    });
    return { names, results };
  }

  /* ---------- 게임 시작 ---------- */
  async function startGame() {
    if (busy) return;
    if (playersBox.classList.contains("hidden")) {
      alert("먼저 '입력칸 만들기'를 눌러 참여자를 입력하세요.");
      return;
    }
    const { names, results } = collectInputs();
    const emptyIdx = names.findIndex((n) => !n);
    if (emptyIdx !== -1) {
      alert(`${emptyIdx + 1}번 참여자 이름을 입력하세요.`);
      playersBox.querySelectorAll(".name-input")[emptyIdx].focus();
      return;
    }

    busy = true;
    setButtonsDisabled(true);
    unlockAudio();   // 브라우저 정책상 사용자 클릭 시점에 오디오를 활성화

    let game;
    try {
      const res = await fetch("/api/ladder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ names, results }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "사다리 생성에 실패했습니다.");
        return finishBusy();
      }
      game = data;
    } catch (err) {
      alert("서버와 통신하지 못했습니다: " + err.message);
      return finishBusy();
    }

    currentGame = game;
    stage.classList.remove("hidden");
    setupCanvas(game);
    animateLadder(game, () => {
      drawLadder(game, true);
      playFanfare();
      launchConfetti();
      showResultPopup(game);
      finishBusy();
    });
  }

  function finishBusy() {
    busy = false;
    setButtonsDisabled(false);
  }

  function setButtonsDisabled(flag) {
    [$("btn-make"), btnStart, $("btn-retry")].forEach((b) => { b.disabled = flag; });
  }

  /* ---------- 사다리 그리기 ---------- */
  function setupCanvas(g) {
    const n = g.players.length;
    const W = LAYOUT.sideMargin * 2 + (n - 1) * LAYOUT.colGap;
    const H = LAYOUT.top + LAYOUT.bottom + g.height * LAYOUT.rowH;
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    geo = {
      W, H,
      x: (col) => LAYOUT.sideMargin + col * LAYOUT.colGap,
      yTop: LAYOUT.top,
      yBottom: H - LAYOUT.bottom,
      rowY: (r) => LAYOUT.top + (r + 0.5) * LAYOUT.rowH,
    };
    drawLadder(g, false);
  }

  function drawLadder(g, reveal) {
    ctx.clearRect(0, 0, geo.W, geo.H);

    // 세로선
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#94a3b8";
    g.players.forEach((_, col) => {
      ctx.beginPath();
      ctx.moveTo(geo.x(col), geo.yTop);
      ctx.lineTo(geo.x(col), geo.yBottom);
      ctx.stroke();
    });

    // 가로줄
    g.bars.forEach((row, r) => {
      const y = geo.rowY(r);
      row.forEach((col) => {
        ctx.beginPath();
        ctx.moveTo(geo.x(col), y);
        ctx.lineTo(geo.x(col + 1), y);
        ctx.stroke();
      });
    });

    // 이름(위) / 결과(아래)
    ctx.font = "bold 16px 'Malgun Gothic', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    g.players.forEach((name, col) => {
      ctx.fillStyle = "#1e293b";
      ctx.fillText(name, geo.x(col), geo.yTop - 28);
    });
    g.results.forEach((res, col) => {
      ctx.fillStyle = reveal ? "#b45309" : "#64748b";
      ctx.fillText(reveal ? res : "?", geo.x(col), geo.yBottom + 28);
    });
  }

  // 한 참여자의 이동 경로를 꺾은선 좌표 목록으로 변환
  function pathPoints(p) {
    const pts = [{ x: geo.x(p.start), y: geo.yTop }];
    let prev = p.start;
    p.positions.forEach((col, r) => {
      if (col !== prev) {
        const y = geo.rowY(r);
        pts.push({ x: geo.x(prev), y });
        pts.push({ x: geo.x(col), y });
      }
      prev = col;
    });
    pts.push({ x: geo.x(prev), y: geo.yBottom });

    // 누적 길이 계산 (애니메이션용)
    let total = 0;
    const segs = [];
    for (let i = 1; i < pts.length; i++) {
      const len = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      segs.push(len);
      total += len;
    }
    return { pts, segs, total };
  }

  function drawPartial(path, frac, color) {
    const { pts, segs, total } = path;
    let remain = total * frac;
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const len = segs[i - 1];
      if (remain >= len) {
        ctx.lineTo(pts[i].x, pts[i].y);
        remain -= len;
      } else {
        const t = len === 0 ? 0 : remain / len;
        ctx.lineTo(
          pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t,
          pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t
        );
        break;
      }
    }
    ctx.stroke();
  }

  // 모든 참여자의 경로를 동시에 그려 주는 애니메이션
  function animateLadder(g, onDone) {
    const paths = g.paths.map((p, i) => ({
      geo: pathPoints(p),
      color: COLORS[i % COLORS.length],
      name: p.name,
    }));
    const startTime = performance.now();

    function frame(now) {
      const t = Math.min(1, (now - startTime) / ANIM_MS);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // easeInOutQuad

      drawLadder(g, false);
      paths.forEach((p) => drawPartial(p.geo, eased, p.color));

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        onDone();
      }
    }
    requestAnimationFrame(frame);
  }

  /* ---------- 사운드 (Web Audio로 합성 - 외부 파일 불필요) ---------- */
  function unlockAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
  }

  function tone(freq, when, dur, type, vol) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(vol, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  }

  function drum(when) {
    // 짧은 노이즈 버스트로 '두둥' 효과
    const len = Math.floor(audioCtx.sampleRate * 0.12);
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audioCtx.createBufferSource();
    const gain = audioCtx.createGain();
    gain.gain.value = 0.5;
    src.buffer = buf;
    src.connect(gain).connect(audioCtx.destination);
    src.start(when);
  }

  function playFanfare() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime + 0.05;
    // 팡파레 멜로디: C-E-G-C(길게) G-C
    const melody = [
      [523.25, 0.0, 0.15], [659.25, 0.15, 0.15], [783.99, 0.3, 0.15],
      [1046.5, 0.45, 0.5], [783.99, 1.0, 0.15], [1046.5, 1.15, 1.0],
    ];
    melody.forEach(([f, s, d]) => {
      tone(f, t + s, d, "square", 0.10);
      tone(f / 2, t + s, d, "triangle", 0.15);
    });
    // 마지막 화음 + 드럼 롤
    [0, 0.08, 0.16, 0.24].forEach((s) => drum(t + 0.3 + s));
    [523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(f, t + 2.2, 1.6, "sawtooth", 0.05));
    drum(t + 2.2);
  }

  /* ---------- 색종이(confetti) 효과 ---------- */
  function resizeConfetti() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }

  function launchConfetti() {
    resizeConfetti();
    const W = confettiCanvas.width;
    const H = confettiCanvas.height;
    const particles = [];
    for (let i = 0; i < 180; i++) {
      particles.push({
        x: W / 2 + (Math.random() - 0.5) * 200,
        y: H * 0.35,
        vx: (Math.random() - 0.5) * 16,
        vy: -Math.random() * 18 - 6,
        size: 6 + Math.random() * 8,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      });
    }
    const start = performance.now();

    function frame(now) {
      cctx.clearRect(0, 0, W, H);
      let alive = false;
      particles.forEach((p) => {
        p.vy += 0.35;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        if (p.y < H + 20) alive = true;
        cctx.save();
        cctx.translate(p.x, p.y);
        cctx.rotate(p.rot);
        cctx.fillStyle = p.color;
        cctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        cctx.restore();
      });
      if (alive && now - start < 5000) {
        requestAnimationFrame(frame);
      } else {
        cctx.clearRect(0, 0, W, H);
      }
    }
    requestAnimationFrame(frame);
  }

  /* ---------- 결과 팝업 ---------- */
  function showResultPopup(g) {
    resultTable.innerHTML = "";

    const thead = document.createElement("thead");
    const hr = document.createElement("tr");
    ["참여자", "결과"].forEach((label) => {
      const th = document.createElement("th");
      th.textContent = label;
      hr.appendChild(th);
    });
    thead.appendChild(hr);
    resultTable.appendChild(thead);

    const tbody = document.createElement("tbody");
    g.paths.forEach((p, i) => {
      const tr = document.createElement("tr");
      tr.style.animationDelay = `${i * 0.12}s`;

      const tdName = document.createElement("td");
      tdName.textContent = p.name;
      const tdRes = document.createElement("td");
      tdRes.className = "result";
      tdRes.textContent = p.result;

      tr.append(tdName, tdRes);
      tbody.appendChild(tr);
    });
    resultTable.appendChild(tbody);
    modal.classList.remove("hidden");
  }

  /* ---------- 이벤트 연결 ---------- */
  $("btn-make").addEventListener("click", makeInputs);
  countInput.addEventListener("keydown", (e) => { if (e.key === "Enter") makeInputs(); });
  btnStart.addEventListener("click", startGame);
  $("btn-retry").addEventListener("click", () => {
    modal.classList.add("hidden");
    startGame();
  });
  $("btn-close").addEventListener("click", () => modal.classList.add("hidden"));
  window.addEventListener("resize", () => {
    if (confettiCanvas.width) resizeConfetti();
  });
})();
