/* KNN 땅따먹기 · 실제로 둔 말과 별로 마지막 판을 보여 준다. */
function createResultBoard(rules, actions) {
  const page = document.getElementById("final-page");
  const byId = id => page.querySelector("#" + id);
  const map = byId("map");
  const symbols = ["redPiece", "bluePiece", "greenPiece", "purplePiece"];
  const fills = ["#ff9586", "#83c1ff", "#7bdeb1", "#c9a7fa"];
  const short = team => team.name.replace(" 모둠", "");
  const pip = i => `<i class="pip team-${i}" aria-hidden="true"></i>`;
  const format = n => n.toLocaleString("ko-KR");
  let current = null, col = 0, row = 0;

  function showScores({ teams, board }) {
    const ranked = rules.standings(teams, board.counts);
    const winners = ranked.filter(t => t.rank === 1);
    const [first, second] = ranked;
    const title = byId("result");
    const reason = byId("reason");
    if (winners.length > 1) {
      const names = winners.length === teams.length
        ? ["", "", "두", "세", "네"][teams.length] + " 모둠"
        : winners.map(short).join("·");
      title.textContent = names + " 공동 우승";
      reason.innerHTML = `별 <b>${first.stars}개씩</b>, 땅도 <b>${format(first.cells)}칸씩</b>이에요.`;
    } else {
      title.innerHTML = `<em class="team-${first.i}">${first.name}</em> 우승`;
      reason.innerHTML = first.stars === second.stars
        ? `${teams.length > 2 ? "1·2위 " : ""}별은 ${first.stars}개씩, 땅은 <b>${format(first.cells - second.cells)}칸</b> 차이예요.`
        : `별을 <b>${first.stars}개</b> 모았어요. 2위보다 <b>${first.stars - second.stars}개</b> 많아요.`;
    }

    byId("scores").innerHTML = ranked.map(team => {
      const stars = '<svg viewBox="-26 -26 52 52" aria-hidden="true"><use href="#goldStar"/></svg>'.repeat(team.stars);
      const lead = team.rank === 1 && winners.length > 1 && winners.length < teams.length;
      return `<li class="team" data-rank="${team.rank}" data-team="${team.i}">
        <div class="identity">
          <div class="name">${pip(team.i)}${short(team)}${lead ? '<small>공동 1위</small>' : ''}</div>
          <div class="stars" role="img" aria-label="별 ${team.stars}개">${stars || '별 0개'}</div>
        </div>
        <div class="area"><strong>${format(team.cells)}</strong>칸<small>${(100 * team.cells / board.cells.length).toFixed(2)}%</small></div>
      </li>`;
    }).join("");
  }

  function paintMap({ board, pieces, stars }) {
    const { step, cells, cols, rows, margin } = board;
    const edge = margin - step / 2;
    const areas = fills.map(() => "");
    let lines = "";
    // Merge same-colour runs in each row. The boundary and scores use these exact cells.
    for (let r = 0; r < rows; r++) {
      let start = 0;
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c, owner = cells[i];
        const x = edge + c * step, y = edge + r * step;
        if (c && cells[i - 1] !== owner) lines += `M${x} ${y}v${step}`;
        if (r && cells[i - cols] !== owner) lines += `M${x} ${y}h${step}`;
        if (c === cols - 1 || cells[i + 1] !== owner) {
          const width = (c - start + 1) * step;
          areas[owner] += `M${edge + start * step} ${y}h${width}v${step}h-${width}Z`;
          start = c + 1;
        }
      }
    }
    byId("areas").innerHTML = areas.map((d, i) => d ? `<path fill="${fills[i]}" d="${d}"/>` : "").join("");
    byId("boundary").setAttribute("d", lines);
    byId("pieces").innerHTML = pieces.map(p => {
      // Closely placed pieces keep distinct outlines without moving their centres.
      const gap = Math.min(50, ...pieces.filter(q => q !== p).map(q => Math.hypot(q.x - p.x, q.y - p.y)));
      const scale = Math.min(1, gap / 50);
      return `<use href="#${symbols[p.team]}" transform="translate(${p.x} ${p.y}) scale(${scale})"/>`;
    }).join("");
    byId("stars").innerHTML = stars.map((s, i) =>
      `<use href="#goldStar" x="${s.x}" y="${s.y}"><title>${i + 1}라운드 · ${current.teams[s.winner].name}</title></use>`
    ).join("");
  }

  function inspect(c, r) {
    if (!current) return;
    const { board, teams, pieces, stars } = current;
    col = Math.max(0, Math.min(board.cols - 1, c));
    row = Math.max(0, Math.min(board.rows - 1, r));
    const x = board.margin + col * board.step, y = board.margin + row * board.step;
    const { neighbors, winner, votes, tied } = rules.voteAt(x, y, pieces, board.k);
    byId("links").innerHTML = neighbors.map(({ item: p }) =>
      `<path d="M${x} ${y}L${p.x} ${p.y}" stroke="#162338" stroke-width="3.4" stroke-dasharray="6 6"/>
       <circle cx="${p.x}" cy="${p.y}" r="29" fill="none" stroke="#fff" stroke-width="4"/>`
    ).join("");
    const overToken = pieces.concat(stars).some(p => Math.hypot(x - p.x, y - p.y) < 24);
    byId("cursor").innerHTML = overToken
      ? `<circle cx="${x}" cy="${y}" r="26" fill="none" stroke="white" stroke-width="5"/><circle cx="${x}" cy="${y}" r="26" fill="none" stroke="#172231" stroke-width="2"/>`
      : `<g transform="translate(${x} ${y})" stroke="#172231" stroke-width="3"><circle r="13" fill="white"/><path d="M-5 0H5M0-5V5"/></g>`;
    const order = teams.map((_, i) => i).sort((a, b) =>
      (votes[b] || 0) - (votes[a] || 0) || Number(b === winner) - Number(a === winner));
    byId("vote").innerHTML = order.map(i =>
      `<span>${pip(i)}${short(teams[i])} ${votes[i] || 0}표</span>`
    ).join("") + (tied ? `<b>동점인 모둠 중 ${short(teams[winner])} 말이 가장 가까워요.</b>` : "");
  }

  map.addEventListener("click", event => {
    const rect = byId("land-grid").getBoundingClientRect();
    inspect(Math.floor((event.clientX - rect.left) / rect.width * current.board.cols),
      Math.floor((event.clientY - rect.top) / rect.height * current.board.rows));
  });
  map.addEventListener("keydown", event => {
    const delta = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[event.key];
    if (!delta) return;
    event.preventDefault();
    inspect(col + delta[0], row + delta[1]);
  });
  byId("rulesButton").addEventListener("click", () => byId("rules").showModal());
  byId("play-again").addEventListener("click", actions.replay);
  byId("change-setup").addEventListener("click", actions.setup);

  function show(game) {
    current = game;
    const { board, round } = game;
    byId("stage").textContent = round + "라운드 종료";
    byId("final-k").innerHTML = `가까운 말 ${board.k}개 · <b>K = ${board.k}</b>`;
    byId("final-rule").textContent = `${format(board.cells.length)}칸마다 가까운 말 ${board.k}개가 투표해요. 표가 같으면 동점 모둠 중 가장 가까운 말이 있는 쪽의 땅이에요. 색이 바뀌는 선을 결정 경계라고 해요.`;
    showScores(game);
    paintMap(game);
    inspect(Math.floor(board.cols / 2), Math.floor(board.rows / 2));
    document.body.classList.add("show-result");
    page.hidden = false;
    window.scrollTo(0, 0);
    byId("result").focus({ preventScroll: true });
  }

  function hide() {
    if (byId("rules").open) byId("rules").close();
    current = null;
    page.hidden = true;
    document.body.classList.remove("show-result");
  }

  return { show, hide };
}
