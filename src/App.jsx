import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import store from './store'
import './App.css'
import {
  selectBoard,
  selectStatus,
  selectElapsed,
  selectTimeLimit,
  selectStats,
  startGame,
  moveTile,
  failGame,
  setAutoSolving,
  applyAutoMove,
  finishAutoSolve,
} from './puzzleSlice'

function formatTime(ms) {
  const totalSeconds = Math.floor(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  const hundredths = Math.floor((ms % 1000) / 10)
  return `${minutes}:${seconds.toString().padStart(2, '0')}.${hundredths
    .toString()
    .padStart(2, '0')}`
}

function App() {
  const dispatch = useDispatch()
  const board = useSelector(selectBoard)
  const status = useSelector(selectStatus)
  const elapsed = useSelector(selectElapsed)
  const timeLimit = useSelector(selectTimeLimit)
  const stats = useSelector(selectStats)

  const [limitSec, setLimitSec] = useState('')
  const [, setTick] = useState(0) // used to force rerender for timer

  // re-render every 100ms during playing
  useEffect(() => {
    if (status === 'playing') {
      const id = setInterval(() => setTick((t) => t + 1), 100)
      return () => clearInterval(id)
    }
  }, [status])

  // check time limit
  useEffect(() => {
    if (status === 'playing' && timeLimit != null && elapsed >= timeLimit) {
      dispatch(failGame())
    }
  }, [elapsed, status, timeLimit, dispatch])

  const handleStart = () => {
    const ms = limitSec ? parseFloat(limitSec) * 1000 : null
    dispatch(startGame({ timeLimitMs: ms }))
  }

  const handleTileClick = (idx) => {
    if (status !== 'playing') return
    dispatch(moveTile(idx))
  }


  // Actually we'll implement auto-solve in a separate effect triggered by a local flag
  const [autoFlag, setAutoFlag] = useState(false)
  useEffect(() => {
    if (autoFlag) {
      // mark status as auto-solving
      dispatch(setAutoSolving())
      const moves = store.getState().puzzle.shuffleMoves
      const reversed = [...moves].reverse()
      let delay = 0
      reversed.forEach((pos) => {
        delay += 200
        setTimeout(() => {
          dispatch(applyAutoMove(pos))
        }, delay)
      })
      setTimeout(() => {
        dispatch(finishAutoSolve())
        setAutoFlag(false)
      }, delay + 50)
    }
  }, [autoFlag, dispatch])

  const handleAuto = () => {
    if (status !== 'playing') return
    setAutoFlag(true)
  }

  const renderBoard = () => {
    return (
      <div className="board">
        {board.map((val, idx) => (
          <div
            key={idx}
            className={`tile ${val === 0 ? 'blank' : ''}`}
            onClick={() => handleTileClick(idx)}
          >
            {val !== 0 ? val : ''}
          </div>
        ))}
      </div>
    )
  }

  let statusMessage = ''
  if (status === 'completed') {
    statusMessage = `Завершено за ${formatTime(elapsed)}`
  } else if (status === 'failed') {
    statusMessage = 'Час вийшов, ви програли'
  }

  return (
    <div>
      <h1>П'ятнашки</h1>
      <div className="controls">
        <label>
          Обмеження часу (сек):{' '}
          <input
            type="number"
            min="1"
            value={limitSec}
            onChange={(e) => setLimitSec(e.target.value)}
          />
        </label>
        <button onClick={handleStart}>Старт</button>
        <button onClick={handleAuto} disabled={status !== 'playing'}>
          Авто-решение
        </button>
      </div>
      {renderBoard()}
      <div className="status">
        {status === 'playing' && (
          <p>Час: {formatTime(elapsed)}{timeLimit != null ? ` / ${formatTime(timeLimit)}` : ''}</p>
        )}
        {statusMessage && <p>{statusMessage}</p>}
      </div>
      <div className="stats">
        <h2>Статистика</h2>
        {stats.count === 0 ? (
          <p>Поки немає завершених партій</p>
        ) : (
          <ul>
            <li>Кількість партій: {stats.count}</li>
            <li>Найкоротша: {formatTime(stats.shortest)}</li>
            <li>Найдовша: {formatTime(stats.longest)}</li>
            <li>Середній: {formatTime(stats.average)}</li>
          </ul>
        )}
      </div>
    </div>
  )
}

export default App
