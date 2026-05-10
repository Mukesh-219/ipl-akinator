import { useState } from 'react';
import { initPool, updateScores, getNextQuestion, shouldGuess, getTopCandidate } from './services/engine';
import { players } from './data/players';
import './index.css';

function App() {
  const [gameState, setGameState] = useState('start'); // start, thinking, questioning, guess, result
  const [pool, setPool] = useState([]);
  const [qaHistory, setQaHistory] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [finalGuess, setFinalGuess] = useState(null);
  const [error, setError] = useState(null);

  const startGame = () => {
    setPool(initPool());
    setQaHistory([]);
    setGameState('thinking');
    setError(null);
    fetchNextQuestion([], initPool());
  };

  const fetchNextQuestion = async (history, currentPool) => {
    try {
      if (shouldGuess(currentPool, history.length)) {
        const top = getTopCandidate(currentPool);
        setFinalGuess(top.player);
        setGameState('guess');
        return;
      }

      setGameState('thinking');
      const response = await getNextQuestion(history, currentPool);

      if (response.type === 'guess') {
        const guessedName = response.text.toLowerCase();
        const matchedPlayer = players.find(p => p.name.toLowerCase().includes(guessedName));
        if (matchedPlayer) {
          setFinalGuess(matchedPlayer);
        } else {
          setFinalGuess(getTopCandidate(currentPool).player);
        }
        setGameState('guess');
      } else {
        setCurrentQuestion({
          text: response.text,
          attribute: response.attribute_targeted,
          reasoning: response.reasoning
        });
        setGameState('questioning');
      }
    } catch (err) {
      setError(err.message);
      setGameState('error');
    }
  };

  const handleAnswer = (answer) => {
    const newHistory = [...qaHistory, { question: currentQuestion.text, answer }];
    setQaHistory(newHistory);
    
    const newPool = updateScores(pool, currentQuestion.text, answer, currentQuestion.attribute);
    setPool(newPool);

    fetchNextQuestion(newHistory, newPool);
  };

  const handleGuessFeedback = () => {
    setGameState('result');
  };

  return (
    <div className="app-container">
      <div className="card">
        
        {/* Header */}
        <div className="header">
          <div className="header-title">
            <span className="emoji">🏏</span>
            <h1>IPL Akinator</h1>
          </div>
          {qaHistory.length > 0 && gameState !== 'start' && gameState !== 'result' && (
            <div className="progress">
              Q {qaHistory.length + 1} / 8
            </div>
          )}
        </div>

        {/* Content Area */}
        <div className="content">
          
          {gameState === 'start' && (
            <div className="start-screen">
              <div className="bounce-emoji">🤔</div>
              <h2>Think of an IPL Player</h2>
              <p>
                I will try to guess who you're thinking of in 8 questions or less. 
                I know over {players.length} players from 2008 to present.
              </p>
              <button className="primary-btn" onClick={startGame}>
                I'm Ready!
              </button>
            </div>
          )}

          {gameState === 'thinking' && (
            <div className="thinking-screen">
              <div className="spinner"></div>
              <p className="pulse-text">Analyzing candidates...</p>
            </div>
          )}

          {gameState === 'questioning' && currentQuestion && (
            <div className="question-screen">
              <h2 className="question-text">{currentQuestion.text}</h2>
              
              <div className="answers-grid">
                <button className="answer-btn yes" onClick={() => handleAnswer('yes')}>Yes</button>
                <button className="answer-btn no" onClick={() => handleAnswer('no')}>No</button>
                <button className="answer-btn dont-know" onClick={() => handleAnswer('dont_know')}>Don't Know</button>
                <button className="answer-btn maybe" onClick={() => handleAnswer('maybe')}>Maybe</button>
              </div>

              {import.meta.env.DEV && (
                <div className="debug-info">
                  Targeted: {currentQuestion.attribute} <br/>
                  Top: {getTopCandidate(pool)?.player.name} ({(getTopCandidate(pool)?.score * 100).toFixed(1)}%)
                </div>
              )}
            </div>
          )}

          {gameState === 'guess' && finalGuess && (
            <div className="guess-screen">
              <h2 className="guess-title">Are you thinking of...</h2>
              
              <div className="player-card">
                <div className="watermark">🏏</div>
                <h3 className="player-name">{finalGuess.name}</h3>
                <div className="player-tags">
                  <span className="tag">{finalGuess.role}</span>
                  <span className="tag">{finalGuess.nationality}</span>
                  <span className="tag">{finalGuess.franchises.join(', ')}</span>
                </div>
              </div>

              <div className="feedback-btns">
                <button className="feedback-btn yes" onClick={() => handleGuessFeedback(true)}>Yes, correct! 🎉</button>
                <button className="feedback-btn no" onClick={() => handleGuessFeedback(false)}>No, that's wrong</button>
              </div>
            </div>
          )}

          {gameState === 'result' && (
            <div className="result-screen">
              <h2>Game Over</h2>
              <p>Thanks for playing! I used {qaHistory.length} questions.</p>
              <button className="primary-btn" onClick={startGame}>
                Play Again
              </button>
            </div>
          )}

          {gameState === 'error' && (
            <div className="error-screen">
              <div className="error-emoji">⚠️</div>
              <h2 className="error-title">Oops, something went wrong.</h2>
              <p className="error-text">{error}</p>
              <button className="retry-btn" onClick={startGame}>
                Retry
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default App;
