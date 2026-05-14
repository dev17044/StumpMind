import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '../../hooks/useGame';

// Progress bar component
const ProgressBar = ({ value, max, color = '#00d4ff', label, className }) => (
  <div className={`space-y-1 ${className}`}>
    {label && (
      <div className="flex justify-between font-mono text-xs" style={{ color: 'rgba(226,232,240,0.4)' }}>
        <span>{label}</span>
        <span>{typeof value === 'number' ? value.toFixed(1) : value}%</span>
      </div>
    )}
    <div className="w-full h-[3px] rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
      <motion.div
        className="h-full rounded-full"
        style={{
          background: `linear-gradient(90deg, ${color}, ${color}99)`,
          boxShadow: `0 0 8px ${color}`,
        }}
        animate={{ width: `${Math.min(value / max * 100, 100)}%` }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
    </div>
  </div>
);

// Answer button
const AnswerBtn = ({ label, emoji, onClick, disabled, className }) => (
  <motion.button
    onClick={onClick}
    disabled={disabled}
    whileHover={!disabled ? { scale: 1.02 } : {}}
    whileTap={!disabled ? { scale: 0.98 } : {}}
    className={`relative py-4 px-6 rounded-xl font-display font-bold text-sm tracking-widest uppercase border transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed ${className}`}
    style={{ background: 'rgba(5,8,15,0.8)', backdropFilter: 'blur(10px)' }}
  >
    <span className="flex items-center justify-center gap-2">
      <span className="text-lg">{emoji}</span>
      <span>{label}</span>
    </span>
  </motion.button>
);

// Idle / start state
const IdleState = ({ onStart, loading }) => (
  <div className="flex flex-col items-center justify-center py-16 text-center gap-8">
    <motion.div
      animate={{ rotate: 360 }}
      transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
      className="w-32 h-32 rounded-full flex items-center justify-center text-6xl"
      style={{
        background: 'radial-gradient(circle, rgba(0,212,255,0.1), rgba(124,58,237,0.05))',
        border: '1px solid rgba(0,212,255,0.2)',
        boxShadow: '0 0 60px rgba(0,212,255,0.15)',
      }}
    >
      🏏
    </motion.div>
    <div>
      <h3
        className="font-display font-black text-2xl uppercase tracking-wider mb-3"
        style={{ color: '#00d4ff', textShadow: '0 0 30px rgba(0,212,255,0.4)' }}
      >
        Think Of Any IPL Player
      </h3>
      <p className="font-body text-base" style={{ color: 'rgba(226,232,240,0.45)' }}>
        From 2008 to today. Indian or overseas.<br />The AI will find them.
      </p>
    </div>
    <motion.button
      onClick={onStart}
      disabled={loading}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      className="btn-primary px-12 py-5 rounded-xl text-base font-display font-bold tracking-widest disabled:opacity-50"
    >
      {loading ? (
        <span className="flex items-center gap-2">
          <motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>⚙️</motion.span>
          STARTING...
        </span>
      ) : '🚀  START THE MIND MATCH'}
    </motion.button>
  </div>
);

// Questioning state
const QuestioningState = ({ game, onAnswer }) => {
  const answers = [
    { key: 'yes', label: 'YES', emoji: '✅', cls: 'answer-btn-yes border-white/10 text-white/50' },
    { key: 'no', label: 'NO', emoji: '❌', cls: 'answer-btn-no border-white/10 text-white/50' },
    { key: 'maybe', label: 'MAYBE', emoji: '🤔', cls: 'answer-btn-maybe border-white/10 text-white/50' },
    { key: 'dont_know', label: "DON'T KNOW", emoji: '❓', cls: 'answer-btn-dk border-white/10 text-white/50' },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'QUESTION', value: `${game.questionNumber}/${game.maxQuestions}`, color: '#00d4ff' },
          { label: 'CANDIDATES', value: game.candidatesLeft, color: '#a855f7' },
          { label: 'CONFIDENCE', value: `${game.confidence?.toFixed(1) || '—'}%`, color: '#fbbf24' },
        ].map(s => (
          <div
            key={s.label}
            className="rounded-xl p-3 text-center"
            style={{ background: 'rgba(5,8,15,0.8)', border: `1px solid ${s.color}20` }}
          >
            <div className="font-mono text-xs mb-1" style={{ color: 'rgba(226,232,240,0.3)' }}>{s.label}</div>
            <div className="font-display font-black text-lg" style={{ color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Progress */}
      <ProgressBar
        value={game.questionNumber - 1}
        max={game.maxQuestions}
        color="#00d4ff"
        label="PROGRESS"
      />

      {/* Question box */}
      <AnimatePresence mode="wait">
        <motion.div
          key={game.question}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.4 }}
          className="rounded-2xl p-8 relative overflow-hidden"
          style={{
            background: 'rgba(0,212,255,0.03)',
            border: '1px solid rgba(0,212,255,0.12)',
          }}
        >
          {/* AI thinking indicator */}
          <div className="flex items-center gap-2 mb-4">
            <motion.div
              className="w-2 h-2 rounded-full"
              style={{ background: '#00d4ff' }}
              animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
              transition={{ duration: 1.2, repeat: Infinity }}
            />
            <span className="font-mono text-xs tracking-widest" style={{ color: 'rgba(0,212,255,0.5)' }}>
              STUMPMIND AI IS ASKING
            </span>
          </div>

          <p className="font-body font-semibold text-xl leading-relaxed" style={{ color: 'rgba(226,232,240,0.9)' }}>
            {game.question}
          </p>

          {/* Scan line */}
          <motion.div
            className="absolute inset-0 pointer-events-none"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(0,212,255,0.04), transparent)' }}
            animate={{ x: ['-100%', '200%'] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Answer buttons */}
      <div className="grid grid-cols-2 gap-3">
        {answers.map(a => (
          <AnswerBtn
            key={a.key}
            label={a.label}
            emoji={a.emoji}
            onClick={() => onAnswer(a.key)}
            disabled={game.loading}
            className={a.cls}
          />
        ))}
      </div>

      {/* Top candidates */}
      {game.topCandidates?.length > 0 && (
        <div className="space-y-2">
          <div className="font-mono text-xs tracking-widest" style={{ color: 'rgba(226,232,240,0.25)' }}>
            TOP CANDIDATES
          </div>
          {game.topCandidates.slice(0, 3).map((c, i) => (
            <div key={c.name} className="flex items-center gap-3">
              <span className="font-mono text-xs w-4" style={{ color: 'rgba(226,232,240,0.3)' }}>#{i + 1}</span>
              <span className="font-body text-sm flex-1" style={{ color: 'rgba(226,232,240,0.6)' }}>{c.name}</span>
              <ProgressBar value={c.probability} max={100} color={['#00d4ff', '#a855f7', '#fbbf24'][i]} className="w-28" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Guessing state
const GuessingState = ({ game, onFeedback }) => {
  const [showWrongInput, setShowWrongInput] = useState(false);
  const [correctPlayer, setCorrectPlayer] = useState('');
  const { guess } = game;

  return (
    <div className="flex flex-col gap-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
        className="rounded-2xl p-8 text-center relative overflow-hidden"
        style={{
          background: 'radial-gradient(ellipse at top, rgba(251,191,36,0.08), rgba(5,8,15,0.95))',
          border: '1px solid rgba(251,191,36,0.25)',
          boxShadow: '0 0 60px rgba(251,191,36,0.1)',
        }}
      >
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="text-5xl mb-4"
        >
          🏆
        </motion.div>

        <div className="font-mono text-xs tracking-widest mb-2" style={{ color: 'rgba(251,191,36,0.6)' }}>
          AI PREDICTION — {game.questionsAsked} QUESTIONS USED
        </div>

        <h3
          className="font-display font-black uppercase mb-2"
          style={{
            fontSize: 'clamp(1.8rem, 5vw, 3rem)',
            background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          {guess?.playerName}
        </h3>

        <div className="font-mono text-sm mb-1" style={{ color: 'rgba(226,232,240,0.5)' }}>
          {guess?.playerDetails?.role} • {guess?.playerDetails?.nationality} • {guess?.playerDetails?.current_team}
        </div>

        <ProgressBar
          value={guess?.probability || 0}
          max={100}
          color="#fbbf24"
          label="CONFIDENCE"
          className="mt-4 max-w-xs mx-auto"
        />

        {/* Player details */}
        {guess?.playerDetails && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
            {[
              { label: 'MATCHES', value: guess.playerDetails.total_matches || '—' },
              { label: 'CAPTAIN', value: guess.playerDetails.ipl_captain ? 'YES' : 'NO' },
              { label: 'TITLE', value: guess.playerDetails.title_winner ? '✓ WON' : '—' },
              { label: 'PROBABILITY', value: `${guess?.probability?.toFixed(1)}%` },
            ].map(s => (
              <div
                key={s.label}
                className="rounded-xl p-3"
                style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(251,191,36,0.1)' }}
              >
                <div className="font-mono text-xs mb-1" style={{ color: 'rgba(226,232,240,0.3)' }}>{s.label}</div>
                <div className="font-display font-bold text-base" style={{ color: '#fbbf24' }}>{s.value}</div>
              </div>
            ))}
          </div>
        )}

        {/* Alternatives */}
        {guess?.alternatives?.length > 0 && (
          <div className="mt-4 text-left">
            <div className="font-mono text-xs mb-2" style={{ color: 'rgba(226,232,240,0.25)' }}>CLOSE ALTERNATIVES</div>
            <div className="flex flex-wrap gap-2">
              {guess.alternatives.map(a => (
                <span
                  key={a.name}
                  className="px-3 py-1 rounded-full font-mono text-xs"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(226,232,240,0.4)' }}
                >
                  {a.name} ({a.probability?.toFixed(1)}%)
                </span>
              ))}
            </div>
          </div>
        )}
      </motion.div>

      {/* Feedback buttons */}
      <div className="space-y-3">
        <p className="font-body text-center" style={{ color: 'rgba(226,232,240,0.45)' }}>
          Did the AI guess correctly?
        </p>
        {!showWrongInput ? (
          <div className="grid grid-cols-2 gap-3">
            <motion.button
              onClick={() => onFeedback(true)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="py-4 rounded-xl font-display font-bold tracking-widest uppercase text-sm"
              style={{
                background: 'rgba(0,212,255,0.1)',
                border: '1px solid rgba(0,212,255,0.4)',
                color: '#00d4ff',
              }}
            >
              ✅ Correct!
            </motion.button>
            <motion.button
              onClick={() => setShowWrongInput(true)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="py-4 rounded-xl font-display font-bold tracking-widest uppercase text-sm"
              style={{
                background: 'rgba(239,68,68,0.1)',
                border: '1px solid rgba(239,68,68,0.4)',
                color: '#ef4444',
              }}
            >
              ❌ Wrong
            </motion.button>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="space-y-3"
          >
            <input
              value={correctPlayer}
              onChange={e => setCorrectPlayer(e.target.value)}
              placeholder="Who were you thinking of?"
              className="w-full px-4 py-3 rounded-xl font-body text-base"
              style={{
                background: 'rgba(5,8,15,0.9)',
                border: '1px solid rgba(0,212,255,0.2)',
                color: '#e2e8f0',
                outline: 'none',
              }}
            />
            <button
              onClick={() => onFeedback(false, correctPlayer)}
              disabled={!correctPlayer.trim()}
              className="w-full py-3 rounded-xl font-display font-bold tracking-widest uppercase text-sm disabled:opacity-40"
              style={{
                background: 'rgba(239,68,68,0.1)',
                border: '1px solid rgba(239,68,68,0.4)',
                color: '#ef4444',
              }}
            >
              Submit Correction
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
};

// Ended state
const EndedState = ({ game, onReset }) => (
  <div className="flex flex-col items-center gap-8 py-12 text-center">
    <div className="text-6xl">🎮</div>
    <div>
      <h3 className="font-display font-black text-2xl uppercase tracking-wider mb-2" style={{ color: '#00d4ff' }}>
        Game Over
      </h3>
      {game.stats && (
        <div className="space-y-1 font-mono text-sm" style={{ color: 'rgba(226,232,240,0.45)' }}>
          <div>Questions asked: {game.stats.questionsAsked}</div>
          <div>Final confidence: {game.stats.finalConfidence?.toFixed(1)}%</div>
        </div>
      )}
    </div>
    <button
      onClick={onReset}
      className="btn-primary px-10 py-4 rounded-xl font-display font-bold tracking-widest"
    >
      🔄 Play Again
    </button>
  </div>
);

// Error display
const ErrorBanner = ({ error }) => (
  <div
    className="rounded-xl px-4 py-3 font-mono text-xs"
    style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171' }}
  >
    ⚠ {error}
  </div>
);

// Main game section
const GameSection = ({ initialPhase = 'idle', sessionRef }) => {
  const { game, handleStart, handleAnswer, handleFeedback, handleReset } = useGame();

  useEffect(() => {
    if (sessionRef) sessionRef.current = { start: handleStart };
  }, [handleStart, sessionRef]);

  return (
    <section id="game" className="relative py-24 px-6">
      {/* Bg glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(0,212,255,0.04) 0%, transparent 70%)' }}
      />

      <div className="max-w-3xl mx-auto relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="text-center mb-12"
        >
          <div
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full font-mono text-xs tracking-widest uppercase mb-6"
            style={{
              background: 'rgba(0,212,255,0.08)',
              border: '1px solid rgba(0,212,255,0.2)',
              color: '#00d4ff',
            }}
          >
            🎮 LIVE AI GAME
          </div>
          <h2
            className="font-display font-black uppercase tracking-wider"
            style={{
              fontSize: 'clamp(1.8rem, 4vw, 3rem)',
              background: 'linear-gradient(135deg, #ffffff, #00d4ff)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            Challenge The AI
          </h2>
        </motion.div>

        {/* Main game card */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="rounded-3xl overflow-hidden"
          style={{
            background: 'rgba(5,8,15,0.95)',
            border: '1px solid rgba(0,212,255,0.12)',
            backdropFilter: 'blur(30px)',
            boxShadow: '0 0 80px rgba(0,212,255,0.06)',
          }}
        >
          {/* Game header bar */}
          <div
            className="flex items-center justify-between px-6 py-4"
            style={{ borderBottom: '1px solid rgba(0,212,255,0.08)' }}
          >
            <div className="flex items-center gap-2">
              <motion.div
                className="w-2 h-2 rounded-full"
                style={{ background: game.phase === 'idle' ? '#fbbf24' : '#00d4ff' }}
                animate={{ opacity: [1, 0.4, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
              <span className="font-mono text-xs tracking-widest" style={{ color: 'rgba(0,212,255,0.5)' }}>
                STUMPMIND ENGINE
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {['#ef4444', '#fbbf24', '#10b981'].map((c, i) => (
                <div key={i} className="w-2.5 h-2.5 rounded-full" style={{ background: c, opacity: 0.6 }} />
              ))}
            </div>
          </div>

          {/* Game content */}
          <div className="p-6 md:p-8">
            <AnimatePresence mode="wait">
              {game.error && <ErrorBanner key="error" error={game.error} />}
              {game.phase === 'idle' && (
                <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <IdleState onStart={handleStart} loading={game.loading} />
                </motion.div>
              )}
              {game.phase === 'questioning' && (
                <motion.div key="questioning" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <QuestioningState game={game} onAnswer={handleAnswer} />
                </motion.div>
              )}
              {game.phase === 'guessing' && (
                <motion.div key="guessing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <GuessingState game={game} onFeedback={handleFeedback} />
                </motion.div>
              )}
              {game.phase === 'ended' && (
                <motion.div key="ended" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <EndedState game={game} onReset={handleReset} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Backend connection note */}
        <p className="text-center font-mono text-xs mt-4" style={{ color: 'rgba(226,232,240,0.2)' }}>
          Connects to local backend at localhost:3000/api • Start backend with <code>npm run dev</code>
        </p>
      </div>
    </section>
  );
};

export default GameSection;
