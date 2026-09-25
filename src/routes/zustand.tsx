import { createFileRoute } from '@tanstack/react-router';
import type { MouseEventHandler } from 'react';
import { create } from 'zustand';
import { combine } from 'zustand/middleware';

export const Route = createFileRoute('/zustand')({
  component: RouteComponent,
});

type Square = 'X' | 'O' | null;
type Board = [
  Square,
  Square,
  Square,
  Square,
  Square,
  Square,
  Square,
  Square,
  Square,
];
interface GameState {
  history: Board[];
  currentMove: number;
  xIsNext: boolean;
  setHistory: (history: Board[]) => void;
  setCurrentMove: (currentMove: number) => void;
  setXIsNext: (xIsNext: boolean) => void;
}

const useGameStore = create<GameState>()(
  combine(
    { history: [Array(9).fill(null) as Board], currentMove: 0, xIsNext: true },
    (set) => ({
      setHistory: (history) => set({ history }),
      setCurrentMove: (currentMove) => set({ currentMove }),
      setXIsNext: (xIsNext) => set({ xIsNext }),
    }),
  ),
);
function RouteComponent() {
  const history = useGameStore((state) => state.history);
  const setHistory = useGameStore((state) => state.setHistory);
  const currentMove = useGameStore((state) => state.currentMove);
  const setCurrentMove = useGameStore((state) => state.setCurrentMove);
  const currentSquares = history[currentMove];
  const xIsNext = currentMove % 2 === 0;

  function handlePlay(nextSquares: Board) {
    const nextHistory = history.slice(0, currentMove + 1).concat([nextSquares]);
    setHistory(nextHistory);
    setCurrentMove(nextHistory.length - 1);
  }

  function jumpTo(nextMove: number) {
    setCurrentMove(nextMove);
  }

  return (
    <div className="flex font-mono">
      <div>
        <Board xIsNext={xIsNext} squares={currentSquares} onPlay={handlePlay} />
      </div>
      <div className="ml-4">
        <ol>
          {history.map((_, historyIndex) => {
            const desc =
              historyIndex > 0
                ? `Go to move #${historyIndex}`
                : 'Go to game start';
            return (
              <li key={historyIndex}>
                <button onClick={() => jumpTo(historyIndex)}>{desc}</button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

interface BoardProps {
  xIsNext: boolean;
  squares: Board;
  onPlay: (squares: Board) => void;
}

function Board({ xIsNext, squares, onPlay }: BoardProps) {
  const winner = calculateWinner(squares);
  const turns = calculateTurns(squares);
  const player = xIsNext ? 'X' : 'O';
  const status = calculateStatus(winner, turns, player);

  function handleClick(i: number) {
    if (squares[i] || winner) return;
    const nextSquares = squares.slice() as Board;
    nextSquares[i] = player;
    onPlay(nextSquares);
  }
  return (
    <>
      <div className="mb-2">{status}</div>
      <div className="grid grid-cols-3 grid-rows-3 w-30 aspect-square border">
        {squares.map((square, squareIndex) => (
          <Square
            key={squareIndex}
            value={square}
            onSquareClick={() => handleClick(squareIndex)}
          />
        ))}
      </div>
    </>
  );
}

function Square({
  value,
  onSquareClick,
}: {
  value: Square;
  onSquareClick?: MouseEventHandler<HTMLButtonElement>;
}) {
  return (
    <button
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 0,
        backgroundColor: '#fff',
        border: '1px solid #999',
        outline: 0,
        borderRadius: 0,
        fontSize: '1rem',
        fontWeight: 'bold',
      }}
      onClick={onSquareClick}
    >
      {value}
    </button>
  );
}

function calculateWinner(squares: Board) {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];

  for (let i = 0; i < lines.length; i++) {
    const [a, b, c] = lines[i];
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c])
      return squares[a];
  }
  return null;
}

function calculateTurns(squares: Board) {
  return squares.filter((square) => !square).length;
}

function calculateStatus(winner: Square, turns: number | null, player: string) {
  if (!winner && !turns) return 'Draw';
  if (winner) return `Winner ${winner}`;
  return `Next player: ${player}`;
}
