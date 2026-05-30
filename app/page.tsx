'use client';

import { useState, useEffect } from 'react';
import { getSudoku } from 'sudoku-gen';

const mockLeaderboard = [
  { rank: 1, name: "Timur_KZ", city: "Алматы", time: "03:45" },
  { rank: 2, name: "Aruzhan99", city: "Алматы", time: "04:12" },
  { rank: 3, name: "Dias_Dev", city: "Астана", time: "05:01" },
  { rank: 4, name: "ZenMaster", city: "Алматы", time: "05:30" },
];

export default function Home() {
  const [initialBoard, setInitialBoard] = useState<number[][]>(Array(9).fill(Array(9).fill(0)));
  const [board, setBoard] = useState<number[][]>(Array(9).fill(Array(9).fill(0)));
  const [solutionBoard, setSolutionBoard] = useState<number[][]>(Array(9).fill(Array(9).fill(0)));
  
  const [timer, setTimer] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard' | 'expert'>('medium');
  const [hintsUsed, setHintsUsed] = useState(0);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [isLoaded, setIsLoaded] = useState(false);
  const [isDaily, setIsDaily] = useState(false);
  
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem('zendoku_theme');
    if (savedTheme) setTheme(savedTheme as 'light' | 'dark');

    const savedGame = localStorage.getItem('zendoku_save');
    if (savedGame) {
      const parsed = JSON.parse(savedGame);
      setInitialBoard(parsed.initialBoard);
      setBoard(parsed.board);
      setSolutionBoard(parsed.solutionBoard);
      setTimer(parsed.timer);
      setDifficulty(parsed.difficulty);
      setHintsUsed(parsed.hintsUsed);
      setIsDaily(parsed.isDaily || false);
      setIsPlaying(true);
    } else {
      startNewGame('medium');
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded && isPlaying) {
      localStorage.setItem('zendoku_save', JSON.stringify({
        initialBoard, board, solutionBoard, timer, difficulty, hintsUsed, isDaily
      }));
    }
  }, [board, timer, isLoaded, isPlaying, isDaily]);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('zendoku_theme', theme);
    }
  }, [theme, isLoaded]);

  const startNewGame = (level: 'easy' | 'medium' | 'hard' | 'expert', daily = false) => {
    const sudoku = getSudoku(level);
    const newInitial = [];
    const newCurrent = [];
    const newSolution = [];

    for (let i = 0; i < 9; i++) {
      const rowInit = [];
      const rowCur = [];
      const rowSol = [];
      for (let j = 0; j < 9; j++) {
        const char = sudoku.puzzle[i * 9 + j];
        const solChar = sudoku.solution[i * 9 + j];
        const val = char === '-' ? 0 : parseInt(char, 10);
        
        rowInit.push(val);
        rowCur.push(val);
        rowSol.push(parseInt(solChar, 10));
      }
      newInitial.push(rowInit);
      newCurrent.push(rowCur);
      newSolution.push(rowSol);
    }

    setInitialBoard(newInitial);
    setBoard(newCurrent);
    setSolutionBoard(newSolution);
    setDifficulty(level);
    setTimer(0);
    setHintsUsed(0);
    setAiMessage(null);
    setIsDaily(daily);
    setIsPlaying(true);
  };

  const getErrors = () => {
    const errors = new Set<string>();
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const val = board[r][c];
        if (val === 0) continue;

        for (let i = 0; i < 9; i++) {
          if (i !== c && board[r][i] === val) errors.add(`${r}-${c}`);
        }
        for (let i = 0; i < 9; i++) {
          if (i !== r && board[i][c] === val) errors.add(`${r}-${c}`);
        }
        const startRow = Math.floor(r / 3) * 3;
        const startCol = Math.floor(c / 3) * 3;
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            const curRow = startRow + i;
            const curCol = startCol + j;
            if ((curRow !== r || curCol !== c) && board[curRow][curCol] === val) {
              errors.add(`${r}-${c}`);
            }
          }
        }
      }
    }
    return errors;
  };

  const errors = getErrors();
  const isBoardFull = board.every(row => row.every(cell => cell !== 0));
  const isVictory = isPlaying && isBoardFull && errors.size === 0;

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying && !isVictory) {
      interval = setInterval(() => {
        setTimer((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, isVictory]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleChange = (r: number, c: number, value: string) => {
    if (!/^[1-9]?$/.test(value) || isVictory) return;
    const newBoard = board.map(row => [...row]);
    newBoard[r][c] = value === '' ? 0 : parseInt(value, 10);
    setBoard(newBoard);
    if (aiMessage) setAiMessage(null);
  };

  const useHint = () => {
    if (isVictory || !isPlaying) return;
    const targetCells: {r: number, c: number}[] = [];
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] === 0 || errors.has(`${r}-${c}`)) targetCells.push({r, c});
      }
    }
    if (targetCells.length === 0) return;
    const randomIndex = Math.floor(Math.random() * targetCells.length);
    const {r, c} = targetCells[randomIndex];
    const newBoard = board.map(row => [...row]);
    newBoard[r][c] = solutionBoard[r][c];
    setBoard(newBoard);
    setHintsUsed(prev => prev + 1);
    if (aiMessage) setAiMessage(null);
  };

  const askAICoach = () => {
    if (isVictory || !isPlaying) return;
    let targetR = -1;
    let targetC = -1;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] === 0 || errors.has(`${r}-${c}`)) {
          targetR = r;
          targetC = c;
          break;
        }
      }
      if (targetR !== -1) break;
    }

    if (targetR !== -1) {
      const correctValue = solutionBoard[targetR][targetC];
      const sections = ['верхнюю', 'среднюю', 'нижнюю'];
      const cols = ['левую', 'центральную', 'правую'];
      const rowDesc = sections[Math.floor(targetR / 3)];
      const colDesc = cols[Math.floor(targetC / 3)];

      setAiMessage(`🧘 Дзен-Мастер: Давай посмотрим на ${rowDesc} ${colDesc} часть доски. Строка ${targetR + 1}, столбец ${targetC + 1}. По правилу исключения туда просится цифра ${correctValue}.`);
      setTimeout(() => setAiMessage(null), 12000);
    }
  };

  // ФУНКЦИЯ ДЛЯ ОПЛАТЫ STRIPE
  const handleUpgrade = async () => {
    try {
      console.log("Отправляем запрос на сервер...");
      const res = await fetch('/api/checkout', { method: 'POST' });
      const data = await res.json();
      
      if (data.url) {
        window.location.href = data.url; 
      } else if (data.error) {
        alert(`❌ Ошибка Stripe: ${data.error}`);
      } else {
        alert("❌ Неизвестная ошибка: " + JSON.stringify(data));
      }
    } catch (error) {
      alert("❌ Ошибка связи с сервером. Посмотри консоль.");
      console.error(error);
    }
  };

  if (!isLoaded) return null;

  const isDark = theme === 'dark';

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center font-sans py-12 transition-colors duration-300 ${isDark ? 'bg-slate-950 text-slate-200' : 'bg-[#FAFAF8] text-slate-800'}`}>
      
      {/* Кнопки в правом верхнем углу */}
      <div className="absolute top-4 right-4 flex items-center gap-3">
        <button 
          onClick={handleUpgrade}
          className={`px-4 py-2 rounded-full font-bold text-sm shadow-lg transition transform hover:scale-105 ${isDark ? 'bg-gradient-to-r from-amber-500 to-amber-700 text-white' : 'bg-gradient-to-r from-amber-400 to-amber-500 text-white'}`}
        >
          Upgrade to Pro 👑
        </button>
        <button 
          onClick={() => setIsLeaderboardOpen(true)}
          className={`p-3 rounded-full transition shadow-md ${isDark ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-white text-slate-800 hover:bg-slate-100'}`}
          title="Лидерборд"
        >
          🏆
        </button>
        <button 
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
          className={`p-3 rounded-full transition shadow-md ${isDark ? 'bg-slate-800 text-yellow-400 hover:bg-slate-700' : 'bg-white text-slate-800 hover:bg-slate-100'}`}
        >
          {isDark ? '☀️' : '🌙'}
        </button>
      </div>

      <header className="mb-6 text-center mt-8 md:mt-0">
        <h1 className={`text-5xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>ZenDoku</h1>
        <div className="flex justify-center items-center gap-4 mt-2">
          {isVictory ? (
            <p className="text-green-500 font-semibold text-xl animate-bounce">
              🎉 Победа! {formatTime(timer)}
            </p>
          ) : (
            <p className={`${isDark ? 'text-slate-400' : 'text-slate-500'} text-xl font-mono`}>
              {isDaily && <span className="text-amber-500 mr-2 font-bold">🔥 Daily</span>}
              {formatTime(timer)}
            </p>
          )}
        </div>
      </header>

      {/* Панель управления по центру */}
      <div className="mb-8 flex flex-wrap justify-center gap-3 w-full max-w-2xl px-4">
        {!isDaily && (
          <select 
            value={difficulty}
            onChange={(e) => startNewGame(e.target.value as any)}
            className={`px-4 py-2 border rounded-full outline-none focus:border-indigo-500 shadow-sm cursor-pointer transition ${isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-300 text-slate-700'}`}
          >
            <option value="easy">Лёгкий 🟢</option>
            <option value="medium">Средний 🟡</option>
            <option value="hard">Сложный 🟠</option>
            <option value="expert">Эксперт 🔴</option>
          </select>
        )}
        
        <button 
          onClick={() => startNewGame(difficulty, false)}
          className={`px-5 py-2 rounded-full transition shadow-md ${isDark ? 'bg-indigo-600 text-white hover:bg-indigo-500' : 'bg-slate-900 text-white hover:bg-slate-800'}`}
        >
          Новая игра
        </button>

        <button 
          onClick={() => startNewGame('hard', true)}
          className={`px-5 py-2 rounded-full transition shadow-md font-semibold ${isDaily ? 'bg-amber-500 text-white' : (isDark ? 'bg-slate-800 text-amber-500 border border-amber-500/50' : 'bg-amber-100 text-amber-700 border border-amber-300')}`}
        >
          📅 Daily Challenge
        </button>

        <button 
          onClick={useHint}
          className={`px-5 py-2 border rounded-full transition shadow-sm flex items-center gap-1 ${isDark ? 'bg-slate-800 border-amber-500/30 text-amber-400 hover:bg-slate-700' : 'bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-200'}`}
        >
          <span>💡</span> ({hintsUsed})
        </button>
      </div>

      {/* Центрированная доска */}
      <div className={`grid grid-cols-9 gap-0 border-4 shadow-2xl rounded-sm overflow-hidden transition-all duration-500 ${isVictory ? (isDark ? 'border-green-500 shadow-green-900/50' : 'border-green-500 shadow-green-200') : (isDark ? 'border-slate-700' : 'border-slate-800')}`}>
        {board.map((row, rowIndex) => (
          row.map((cell, colIndex) => {
            const isInitial = initialBoard[rowIndex][colIndex] !== 0;
            const isError = errors.has(`${rowIndex}-${colIndex}`);
            
            let cellClass = isDark ? 'bg-slate-900 text-indigo-400' : 'bg-white text-indigo-600 focus:bg-indigo-50';
            if (isInitial) cellClass = isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-800';
            if (isError) cellClass = isDark ? 'bg-red-950/80 text-red-400 focus:bg-red-900' : 'bg-red-100 text-red-600 focus:bg-red-200';
            if (isVictory && !isInitial) cellClass = isDark ? 'bg-slate-900 text-green-400' : 'bg-white text-green-600';

            const borderR = colIndex % 3 === 2 && colIndex !== 8 ? (isDark ? 'border-r-2 border-r-slate-500' : 'border-r-2 border-r-slate-400') : (isDark ? 'border-r border-r-slate-700' : 'border-r border-r-slate-200');
            const borderB = rowIndex % 3 === 2 && rowIndex !== 8 ? (isDark ? 'border-b-2 border-b-slate-500' : 'border-b-2 border-b-slate-400') : (isDark ? 'border-b border-b-slate-700' : 'border-b border-b-slate-200');
            
            return (
              <input
                key={`${rowIndex}-${colIndex}`}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={cell === 0 ? '' : cell}
                onChange={(e) => handleChange(rowIndex, colIndex, e.target.value)}
                readOnly={isInitial || isVictory}
                className={`w-10 h-10 sm:w-14 sm:h-14 text-center text-2xl font-medium outline-none transition-colors ${borderR} ${borderB} ${cellClass} ${isInitial ? 'cursor-default' : 'cursor-pointer'}`}
              />
            );
          })
        ))}
      </div>

      {/* AI Coach строго под доской */}
      <div className="mt-8 flex flex-col items-center w-full max-w-md px-4 min-h-[140px]">
        <button 
          onClick={askAICoach}
          className={`mb-4 px-6 py-3 rounded-full transition shadow-lg font-semibold flex items-center justify-center gap-2 w-64 ${isDark ? 'bg-indigo-600 text-white hover:bg-indigo-500' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
        >
          🤖 Спросить AI Coach
        </button>

        {aiMessage && (
          <div className={`p-4 rounded-xl border-l-4 shadow-md w-full text-center transition-all animate-in fade-in slide-in-from-top-4 duration-300 ${isDark ? 'bg-slate-800 border-indigo-500 text-slate-200' : 'bg-indigo-50 border-indigo-500 text-slate-800'}`}>
            <p className="text-sm sm:text-base font-medium leading-relaxed">{aiMessage}</p>
          </div>
        )}
      </div>

      {/* Всплывающее окно Лидерборда */}
      {isLeaderboardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className={`w-full max-w-md p-6 rounded-2xl shadow-2xl relative ${isDark ? 'bg-slate-800 text-slate-200' : 'bg-white text-slate-800'}`}>
            <button 
              onClick={() => setIsLeaderboardOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition text-2xl"
            >
              &times;
            </button>
            <h3 className="text-2xl font-bold mb-6 text-center">🏆 Топ: Алматы</h3>
            <div className="flex flex-col gap-3">
              {mockLeaderboard.map((player) => (
                <div key={player.rank} className={`flex justify-between items-center p-3 rounded-lg ${player.rank === 1 ? (isDark ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-50 text-amber-700 font-bold') : (isDark ? 'bg-slate-700/50' : 'bg-slate-50')}`}>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400 w-5 text-center">{player.rank}.</span>
                    <span>{player.name}</span>
                  </div>
                  <span className="font-mono">{player.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}