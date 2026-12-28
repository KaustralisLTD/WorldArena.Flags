const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const file = require.resolve('../src/lib/gameStore.ts');
const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020}
}).outputText;
const key = 'flags-world-game-store';
function load(saved) {
  const localStorage = {
    getItem: name => name === key ? saved : null,
    setItem(name, text) { assert.equal(name, key); saved = text; }
  };
  const exports = {};
  new Function('require', 'exports', 'localStorage', 'console', code)(require, exports, localStorage, {log(){}});
  return {store: exports.useGameStore, saved: () => saved};
}
function session(id) {
  return {id, settings: {region: 'europe', difficulty: 'easy'}, startTime: Date.now()-6000,
    questions: ['one', 'two'].map(id => ({id, country: {code: 'FR'}})),
    answers: [], currentQuestionIndex: 0, isCompleted: false, score: 0, totalTime: 0};
}
test('completion persists exactly once before the result dialog, including timeouts', () => {
  const {store,saved} = load();
  const game = store.getState();
  store.setState({currentSession: session('one')});
  game.answerQuestion({questionId:'one',isCorrect:true});
  game.endGame();
  assert.equal(store.getState().statistics.totalGames,0);
  game.nextQuestion();
  const timeout = {questionId:'two',selectedAnswer:'',isCorrect:false};
  game.answerQuestion(timeout);
  const completed = saved();
  game.answerQuestion(timeout);
  game.endGame();
  game.endGame();
  game.resetGame();
  for (const data of [completed,saved()]) {
    const {statistics:s,gameHistory,currentSession}=load(data).store.getState();
    assert.equal(currentSession,null);
    assert.equal(gameHistory.length,1);
    assert.equal(s.totalGames,1);
    assert.equal(s.totalQuestions,2);
    assert.equal(s.correctAnswers,1);
    assert.equal(s.regionStats.europe.accuracy,50);
    assert.equal(s.difficultyStats.easy.games,1);
    assert.equal(s.mistakeCountries.FR.mistakes,1);
  }
});
test('recover zeroed counters from retained results in chronological order without double counting', () => {
  const {store,saved}=load();
  const finished=(id,win)=>({...session(id),isCompleted:true,totalTime:8000,answers:[{isCorrect:win},{isCorrect:win}]});
  store.setState({gameHistory:[finished('new',true),finished('new',true),finished('old',false)]});
  const restored=load(saved()).store.getState().statistics;
  assert.equal(restored.totalGames,2);
  assert.equal(restored.averageScore,50);
  assert.equal(restored.streakCurrent,1);
  assert.equal(restored.averageTime,4);
  store.setState({statistics:{...restored,totalGames:75}});
  assert.equal(load(saved()).store.getState().statistics.totalGames,75);
});
