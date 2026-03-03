import { createSlice } from '@reduxjs/toolkit';

// utility helpers
const solvedBoard = () => {
  const arr = Array.from({ length: 16 }, (_, i) => (i === 15 ? 0 : i + 1));
  return arr;
};

// return index of blank (0) and possible moves (indices adjacent)
const getAdjacentIndices = (index) => {
  const adj = [];
  const row = Math.floor(index / 4);
  const col = index % 4;
  if (row > 0) adj.push(index - 4);
  if (row < 3) adj.push(index + 4);
  if (col > 0) adj.push(index - 1);
  if (col < 3) adj.push(index + 1);
  return adj;
};

// shuffle by performing random legal moves from solved state
const generateShuffled = (movesCount = 100) => {
  let board = solvedBoard();
  let blankIdx = 15;
  const shuffleMoves = [];
  let lastMove = null;
  for (let i = 0; i < movesCount; i++) {
    const adj = getAdjacentIndices(blankIdx).filter((idx) => idx !== lastMove);
    const nextIdx = adj[Math.floor(Math.random() * adj.length)];
    shuffleMoves.push(nextIdx);
    // swap
    [board[blankIdx], board[nextIdx]] = [board[nextIdx], board[blankIdx]];
    lastMove = blankIdx;
    blankIdx = nextIdx;
  }
  return { board, blankIdx, shuffleMoves };
};

const initialState = {
  board: solvedBoard(),
  blankIdx: 15,
  shuffleMoves: [],
  status: 'idle', // idle | playing | completed | failed | auto-solving
  startTime: null,
  timeLimit: null, // in ms
  stats: {
    times: [],
  },
};

const puzzleSlice = createSlice({
  name: 'puzzle',
  initialState,
  reducers: {
    startGame(state, action) {
      const { timeLimitMs = null } = action.payload || {};
      const { board, blankIdx, shuffleMoves } = generateShuffled(150);
      state.board = board;
      state.blankIdx = blankIdx;
      state.shuffleMoves = shuffleMoves;
      state.status = 'playing';
      state.startTime = Date.now();
      state.timeLimit = timeLimitMs;
    },
    moveTile(state, action) {
      if (state.status !== 'playing' && state.status !== 'auto-solving') return;
      const idx = action.payload;
      const adj = getAdjacentIndices(state.blankIdx);
      if (!adj.includes(idx)) return;
      // swap
      [state.board[state.blankIdx], state.board[idx]] = [
        state.board[idx],
        state.board[state.blankIdx],
      ];
      state.blankIdx = idx;
      // check solved
      let solved = true;
      for (let i = 0; i < 15; i++) {
        if (state.board[i] !== i + 1) {
          solved = false;
          break;
        }
      }
      if (solved) {
        state.status = 'completed';
        const elapsed = Date.now() - state.startTime;
        state.stats.times.push(elapsed);
      }
    },
    failGame(state) {
      if (state.status === 'playing') {
        state.status = 'failed';
      }
    },
    setIdle(state) {
      state.status = 'idle';
      state.startTime = null;
      state.timeLimit = null;
    },
    setAutoSolving(state) {
      if (state.status === 'playing') {
        state.status = 'auto-solving';
      }
    },
    // this action is dispatched internally when auto-solver is playing moves
    applyAutoMove(state, action) {
      const idx = action.payload;
      [state.board[state.blankIdx], state.board[idx]] = [
        state.board[idx],
        state.board[state.blankIdx],
      ];
      state.blankIdx = idx;
      // don't check solved until end of sequence
    },
    finishAutoSolve(state) {
      if (state.status === 'auto-solving' || state.status === 'playing') {
        state.status = 'completed';
        const elapsed = Date.now() - state.startTime;
        state.stats.times.push(elapsed);
      }
    },
  },
});

export const { startGame, moveTile, failGame, setIdle, setAutoSolving, applyAutoMove, finishAutoSolve } = puzzleSlice.actions;
export default puzzleSlice.reducer;

// selectors
export const selectBoard = (state) => state.puzzle.board;
export const selectStatus = (state) => state.puzzle.status;
export const selectStartTime = (state) => state.puzzle.startTime;
export const selectTimeLimit = (state) => state.puzzle.timeLimit;
export const selectElapsed = (state) => {
  const { startTime } = state.puzzle;
  if (!startTime) return 0;
  return Date.now() - startTime;
};
export const selectStats = (state) => {
  const times = state.puzzle.stats.times;
  if (times.length === 0) {
    return { count: 0, shortest: 0, longest: 0, average: 0 };
  }
  let sum = 0;
  let shortest = times[0];
  let longest = times[0];
  times.forEach((t) => {
    sum += t;
    if (t < shortest) shortest = t;
    if (t > longest) longest = t;
  });
  return {
    count: times.length,
    shortest,
    longest,
    average: Math.round(sum / times.length),
  };
};