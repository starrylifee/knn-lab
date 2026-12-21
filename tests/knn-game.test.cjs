const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const createGameRules = require("../js/game-rules");
const source = fs.readFileSync(path.join(__dirname, "../js/knn.js"), "utf8");
const rules = createGameRules(vm.runInNewContext(source + "\nnearest;"));

const positions = [
  [112,104,0],[757,130,1],[307,80,0],[851,275,1],
  [514,143,1],[185,245,0],[335,284,1],[433,221,0],
  [619,74,0],[150,428,1],[325,418,0],[670,380,1],
  [445,464,1],[542,368,0],[670,242,1],[770,430,0],
];
const stars = [[220,156],[608,167],[850,390],[438,318]];
function play(offset) {
  const pieces = positions.map(([x,y,team]) => ({ x,y,team }));
  pieces[6].x += offset;
  const teams = [{ stars:0 },{ stars:0 }];
  stars.forEach(([x,y], i) => {
    const atDrop = pieces.slice(0,(i+1)*4);
    const vote = rules.voteAt(x,y,atDrop,i < 2 ? 1 : 3);
    teams[vote.winner].stars++;
  });
  assert.deepEqual(teams.map(t => t.stars), [2,2]);
  const board = rules.territory({width:960,height:540,margin:30,pieces,k:3,teamCount:2});
  return { board, ranked: rules.standings(teams,board.counts) };
}

test("1,502 beats 1,498 even though both shares round to 50%", () => {
  const {board,ranked} = play(0);
  assert.deepEqual(board.counts,[1498,1502]);
  assert.deepEqual(ranked.map(t => [t.i,t.rank]),[[1,1],[0,2]]);
});

test("a two pixel move produces two winners on exactly 1,500 cells each", () => {
  const {board,ranked} = play(2);
  assert.deepEqual(board.counts,[1500,1500]);
  assert.deepEqual(ranked.map(t => t.rank),[1,1]);
});

test("stars precede cells, and tied leaders share first place including in four-team games", () => {
  const rank = (stars,counts) => rules.standings(stars.map(n => ({stars:n})),counts).map(t => [t.i,t.rank]);
  assert.deepEqual(rank([2,3],[2700,300]),[[1,1],[0,2]]);
  assert.deepEqual(rank([0,2,2],[1500,750,750]),[[1,1],[2,1],[0,3]]);
  assert.deepEqual(rank([1,1,1,1],[750,750,750,750]),[[0,1],[1,1],[2,1],[3,1]]);
  assert.deepEqual(rank([2,2,0,1],[830,829,900,441]),[[0,1],[1,2],[3,3],[2,4]]);
});

test("a tied local vote goes to the nearest piece among the tied teams", () => {
  const pieces = [0,2,1,1,2].map((team,i)=>({team,x:i+1,y:0}));
  assert.equal(rules.voteAt(0,0,pieces,3).winner,0);
  const vote = rules.voteAt(0,0,pieces,5);
  assert.equal(vote.winner,2);
  assert.equal(vote.tied,true);
});

test("each displayed cell has exactly one owner for every team count and final K", () => {
  for(const teamCount of [2,3,4]) for(const k of [3,5]) {
    const pieces=positions.map(([x,y],i)=>({x,y,team:i%teamCount}));
    const board=rules.territory({width:960,height:540,margin:30,pieces,k,teamCount});
    assert.equal(board.cells.length,3000);
    assert.equal(board.counts.reduce((a,b)=>a+b,0),3000);
    assert.deepEqual(board.counts,board.counts.map((_,i)=>board.cells.filter(t=>t===i).length));
    for(const i of [0,74,75,1140,1574,2999]){
      const vote=rules.voteAt(30+i%75*12,30+Math.floor(i/75)*12,pieces,k);
      assert.equal(board.cells[i],vote.winner);
    }
  }
});
