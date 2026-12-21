/* 별, 땅 미리보기, 마지막 지도가 같은 이웃과 같은 동점 규칙을 쓴다. */
function createGameRules(nearest) {
  const step = 12;
  const coordinates = p => [p.x, p.y];

  function voteAt(x, y, pieces, k) {
    const neighbors = nearest([x, y], pieces, k, coordinates);
    const votes = {};
    for (const { item } of neighbors) votes[item.team] = (votes[item.team] || 0) + 1;
    // 가까운 순으로 살피므로 최다 득표가 같으면 그중 더 가까운 말이 이긴다.
    let winner = null, best = 0;
    for (const { item } of neighbors) {
      if (votes[item.team] > best) {
        winner = item.team;
        best = votes[winner];
      }
    }
    return { neighbors, votes, winner, tied: Object.values(votes).filter(n => n === best).length > 1 };
  }

  function territory({ width, height, margin, pieces, k, teamCount }) {
    const cols = Math.ceil((width - 2 * margin) / step);
    const rows = Math.ceil((height - 2 * margin) / step);
    const counts = Array(teamCount).fill(0);
    const cells = [];
    if (pieces.length) {
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = margin + col * step, y = margin + row * step;
          const { winner } = voteAt(x, y, pieces, k);
          cells.push(winner);
          counts[winner]++;
        }
      }
    }
    return { cols, rows, cells, counts, step, margin, k };
  }

  // 백분율은 표시용이다. 별과 칸 수가 모두 같은 모둠은 같은 순위다.
  function standings(teams, counts) {
    const ranked = teams.map((t, i) => ({ ...t, i, cells: counts[i] }))
      .sort((a, b) => b.stars - a.stars || b.cells - a.cells);
    ranked.forEach((t, i) => {
      const prev = ranked[i - 1];
      t.rank = prev && t.stars === prev.stars && t.cells === prev.cells ? prev.rank : i + 1;
    });
    return ranked;
  }

  return { voteAt, territory, standings };
}

if (typeof module !== "undefined") module.exports = createGameRules;
