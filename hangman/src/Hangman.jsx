import { useState, useEffect, useRef, useCallback } from "react";
import { generate } from "random-words";
import { useAuth } from "./AuthContext";

const SCORE_STORAGE_KEY = "hangman_score_history";
const MAX_WRONG = 6;

export default function Hangman() {
  const { username, logout } = useAuth();
  const canvasRef = useRef(null);

  const [isLoading, setIsLoading] = useState(true);
  const [lookupError, setLookupError] = useState(false);
  const [targetWord, setTargetWord] = useState("");
  const [definition, setDefinition] = useState("");
  const [noHintMode, setNoHintMode] = useState(false);

  const [usedLetters, setUsedLetters] = useState([]);
  const [charInput, setCharInput] = useState("");
  const [wordInput, setWordInput] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [wrongGuesses, setWrongGuesses] = useState(0);
  const [gameStatus, setGameStatus] = useState("playing"); // "playing" | "win" | "lose"

  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem(SCORE_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const startNewRound = useCallback(async () => {
    setIsLoading(true);
    setLookupError(false);
    setNoHintMode(false);
    setUsedLetters([]);
    setCharInput("");
    setWordInput("");
    setAttempts(0);
    setWrongGuesses(0);
    setGameStatus("playing");

    const word = generate({ minLength: 5, maxLength: 8 });
    setTargetWord(word.toLowerCase());

    try {
      const response = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`
      );
      if (!response.ok) {
        setDefinition("");
        setLookupError(true);
        setIsLoading(false);
        return;
      }
      const data = await response.json();
      const def =
        data?.[0]?.meanings?.[0]?.definitions?.[0]?.definition || "";
      if (!def) {
        setLookupError(true);
      } else {
        setDefinition(def);
      }
    } catch {
      setDefinition("");
      setLookupError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    startNewRound();
  }, [startNewRound]);

  // Draw the hangman canvas whenever wrongGuesses or loading state changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#2c3e50";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";

    const drawLine = (startX, startY, endX, endY) => {
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    };

    // 0. Gallows (always visible)
    drawLine(20, 230, 120, 230); // Base
    drawLine(50, 230, 50, 20); // Vertical pole
    drawLine(50, 20, 150, 20); // Top beam
    drawLine(150, 20, 150, 50); // Rope

    // 1. Head
    if (wrongGuesses >= 1) {
      ctx.beginPath();
      ctx.arc(150, 70, 20, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 2. Body
    if (wrongGuesses >= 2) drawLine(150, 90, 150, 150);
    // 3. Left Arm
    if (wrongGuesses >= 3) drawLine(150, 110, 120, 135);
    // 4. Right Arm
    if (wrongGuesses >= 4) drawLine(150, 110, 180, 135);
    // 5. Left Leg
    if (wrongGuesses >= 5) drawLine(150, 150, 125, 190);
    // 6. Right Leg
    if (wrongGuesses >= 6) drawLine(150, 150, 175, 190);
  }, [wrongGuesses, isLoading, lookupError, noHintMode]);

  const finishRound = (status, finalAttempts, finalWrong) => {
    setGameStatus(status);
    const score =
      status === "win"
        ? Math.max(
            0,
            targetWord.length * 3 + (MAX_WRONG - finalWrong) * 2 - finalAttempts
          )
        : Math.max(0, targetWord.length * 2 - finalWrong);

    const record = {
      user: username,
      word: targetWord,
      score,
      attempts: finalAttempts,
      wrongGuesses: finalWrong,
    };

    setHistory((prev) => {
      const updated = [...prev, record];
      localStorage.setItem(SCORE_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const handleCharGuess = (e) => {
    e.preventDefault();
    if (gameStatus !== "playing") return;

    const letter = charInput.trim().toLowerCase();
    setCharInput("");

    // Ignore blank, invalid, non-letter, or already used letters
    if (!/^[a-z]$/.test(letter) || usedLetters.includes(letter)) return;

    const nextUsed = [...usedLetters, letter];
    const nextAttempts = attempts + 1;
    setUsedLetters(nextUsed);
    setAttempts(nextAttempts);

    if (targetWord.includes(letter)) {
      const allRevealed = targetWord
        .split("")
        .every((ch) => nextUsed.includes(ch));
      if (allRevealed) {
        finishRound("win", nextAttempts, wrongGuesses);
      }
    } else {
      const nextWrong = wrongGuesses + 1;
      setWrongGuesses(nextWrong);
      if (nextWrong >= MAX_WRONG) {
        finishRound("lose", nextAttempts, nextWrong);
      }
    }
  };

  const handleWordGuess = (e) => {
    e.preventDefault();
    if (gameStatus !== "playing") return;

    const guess = wordInput.trim().toLowerCase();
    setWordInput("");

    // Ignore blank or non-alphabetic guesses
    if (!/^[a-z]+$/.test(guess)) return;

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (guess === targetWord) {
      // Reveal all letters on win
      const uniqueLetters = Array.from(
        new Set([...usedLetters, ...targetWord.split("")])
      );
      setUsedLetters(uniqueLetters);
      finishRound("win", nextAttempts, wrongGuesses);
    } else {
      const nextWrong = wrongGuesses + 1;
      setWrongGuesses(nextWrong);
      if (nextWrong >= MAX_WRONG) {
        finishRound("lose", nextAttempts, nextWrong);
      }
    }
  };

  if (isLoading) {
    return (
      <div style={styles.page}>
        <h3>Loading...</h3>
      </div>
    );
  }

  if (lookupError && !noHintMode) {
    return (
      <div style={styles.page}>
        <h3>Sorry, cannot get dictionary data for this word.</h3>
        <div style={{ display: "flex", gap: "12px", marginTop: "16px" }}>
          <button type="button" onClick={startNewRound} style={styles.btn}>
            Try Another Word
          </button>
          <button
            type="button"
            onClick={() => setNoHintMode(true)}
            style={styles.btn}
          >
            Play Without Hint
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* Top section: Canvas + Hint */}
        <div style={styles.topRow}>
          <canvas width={200} height={240} ref={canvasRef} />
          <div style={styles.hintBox}>
            Hint: {noHintMode ? "(Playing without hint)" : definition}
          </div>
        </div>

        <hr style={styles.divider} />

        {/* Word display */}
        <div style={styles.row}>
          <span style={styles.label}>Word</span>
          <div style={styles.letterBoxes}>
            {targetWord.split("").map((ch, idx) => (
              <div key={idx} style={styles.letterBox}>
                {usedLetters.includes(ch) || gameStatus === "lose" ? ch : ""}
              </div>
            ))}
          </div>
        </div>

        {/* Guess single character */}
        <form onSubmit={handleCharGuess} style={styles.row}>
          <label htmlFor="char-input" style={styles.label}>
            Guess Character
          </label>
          <input
            id="char-input"
            type="text"
            maxLength={1}
            value={charInput}
            onChange={(e) => setCharInput(e.target.value)}
            disabled={gameStatus !== "playing"}
            style={styles.charInput}
          />
          <button
            type="submit"
            disabled={gameStatus !== "playing"}
            style={styles.btn}
          >
            Guess
          </button>
        </form>

        {/* Guess whole word */}
        <form onSubmit={handleWordGuess} style={styles.row}>
          <label htmlFor="word-input" style={styles.label}>
            Guess Word
          </label>
          <input
            id="word-input"
            type="text"
            value={wordInput}
            onChange={(e) => setWordInput(e.target.value)}
            disabled={gameStatus !== "playing"}
            style={styles.wordInput}
          />
          <button
            type="submit"
            disabled={gameStatus !== "playing"}
            style={styles.btn}
          >
            Guess
          </button>
        </form>

        {/* Used letters */}
        <div style={styles.row}>
          <span style={styles.label}>Used</span>
          <span>{usedLetters.join(", ")}</span>
        </div>

        {/* Logout button aligned right */}
        <div style={styles.logoutRow}>
          <button type="button" onClick={logout} style={styles.btn}>
            Logout
          </button>
        </div>

        <hr style={styles.divider} />

        {/* Result + Play Again + Score History */}
        {gameStatus !== "playing" && (
          <div style={styles.resultSection}>
            <h1
              style={{
                color: gameStatus === "win" ? "green" : "#b91c1c",
                margin: "0 0 12px 0",
              }}
            >
              {gameStatus === "win" ? "You Win" : `You Lose (Word: ${targetWord})`}
            </h1>
            <button
              type="button"
              onClick={startNewRound}
              style={styles.playAgainBtn}
            >
              Play Again
            </button>
          </div>
        )}

        <div style={styles.scoreSection}>
          <h4 style={{ marginBottom: "8px" }}>Score</h4>
          {history.length === 0 ? (
            <p style={{ color: "#555" }}>No games played yet.</p>
          ) : (
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>User</th>
                  <th style={styles.th}>Word</th>
                  <th style={styles.th}>Score</th>
                  <th style={styles.th}>Attempt</th>
                  <th style={styles.th}>Wrong Guessed</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item, idx) => (
                  <tr key={idx}>
                    <td style={styles.td}>{item.user}</td>
                    <td style={styles.td}>{item.word}</td>
                    <td style={styles.td}>{item.score}</td>
                    <td style={styles.td}>{item.attempts}</td>
                    <td style={styles.td}>{item.wrongGuesses}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    backgroundColor: "#d3d3d3",
    padding: "20px 30px",
    fontFamily: "system-ui, -apple-system, sans-serif",
    color: "#111",
  },
  container: {
    maxWidth: "1000px",
    margin: "0 auto",
  },
  topRow: {
    display: "flex",
    alignItems: "flex-start",
  },
  hintBox: {
    marginTop: "50px",
    marginLeft: "60px",
    fontSize: "16px",
  },
  divider: {
    border: "none",
    borderTop: "1px solid #999",
    margin: "12px 0",
  },
  row: {
    display: "flex",
    alignItems: "center",
    marginBottom: "10px",
  },
  label: {
    width: "140px",
    fontSize: "15px",
  },
  letterBoxes: {
    display: "flex",
    gap: "8px",
  },
  letterBox: {
    width: "32px",
    height: "32px",
    border: "2px solid #000",
    backgroundColor: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "bold",
    fontSize: "16px",
  },
  charInput: {
    width: "32px",
    height: "30px",
    border: "2px solid #000",
    backgroundColor: "#fff",
    textAlign: "center",
    marginRight: "16px",
    fontSize: "15px",
  },
  wordInput: {
    width: "280px",
    height: "30px",
    border: "2px solid #000",
    backgroundColor: "#fff",
    padding: "0 8px",
    marginRight: "12px",
    fontSize: "15px",
  },
  btn: {
    padding: "4px 12px",
    cursor: "pointer",
    fontSize: "14px",
  },
  logoutRow: {
    display: "flex",
    justifyContent: "flex-end",
    marginTop: "6px",
  },
  resultSection: {
    textAlign: "center",
    margin: "20px 0",
  },
  playAgainBtn: {
    padding: "8px 20px",
    fontSize: "18px",
    cursor: "pointer",
  },
  scoreSection: {
    marginTop: "16px",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
  },
  th: {
    padding: "4px 8px 6px 0",
    fontWeight: "bold",
  },
  td: {
    padding: "2px 8px 2px 0",
  },
};