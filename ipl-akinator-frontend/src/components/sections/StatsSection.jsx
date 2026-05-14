import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getStats } from '../../utils/api';

const StatCard = ({ label, value, icon, color, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ delay, duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
    className="rounded-2xl p-6 text-center"
    style={{
      background: 'rgba(5,8,15,0.8)',
      border: `1px solid ${color}20`,
      backdropFilter: 'blur(20px)',
    }}
  >
    <div className="text-4xl mb-3">{icon}</div>
    <div className="font-display font-black text-3xl mb-1" style={{ color }}>
      {value}
    </div>
    <div className="font-mono text-xs tracking-wider" style={{ color: 'rgba(226,232,240,0.35)' }}>
      {label}
    </div>
  </motion.div>
);

const StatsSection = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getStats()
      .then(data => { setStats(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const staticStats = [
    { label: 'IPL PLAYERS', value: '350+', icon: '🏏', color: '#00d4ff', delay: 0 },
    { label: 'IPL SEASONS', value: '17', icon: '📅', color: '#a855f7', delay: 0.1 },
    { label: 'MAX QUESTIONS', value: '12', icon: '❓', color: '#fbbf24', delay: 0.2 },
    { label: 'CONFIDENCE THRESHOLD', value: '80%', icon: '🎯', color: '#10b981', delay: 0.3 },
  ];

  const liveStats = stats ? [
    { label: 'TOTAL GUESSES', value: stats.totalFeedback || '—', icon: '🧠', color: '#00d4ff', delay: 0 },
    { label: 'CORRECT GUESSES', value: stats.correctGuesses || '—', icon: '✅', color: '#10b981', delay: 0.1 },
    { label: 'WRONG GUESSES', value: stats.wrongGuesses || '—', icon: '❌', color: '#ef4444', delay: 0.2 },
    { label: 'ACCURACY RATE', value: stats.totalFeedback ? `${Math.round((stats.correctGuesses / stats.totalFeedback) * 100)}%` : '—', icon: '📊', color: '#fbbf24', delay: 0.3 },
  ] : null;

  return (
    <section className="relative py-24 px-6 overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 40% 60% at 20% 50%, rgba(124,58,237,0.05) 0%, transparent 70%)' }}
      />

      <div className="max-w-6xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <h2
            className="font-display font-black uppercase tracking-wider"
            style={{
              fontSize: 'clamp(1.8rem, 4vw, 3rem)',
              background: 'linear-gradient(135deg, #ffffff, #a855f7)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            The Numbers
          </h2>
          <p className="font-body mt-3" style={{ color: 'rgba(226,232,240,0.4)' }}>
            System capabilities at a glance
          </p>
        </motion.div>

        {/* Static stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {staticStats.map(s => <StatCard key={s.label} {...s} />)}
        </div>

        {/* Live stats from backend */}
        {liveStats && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="flex items-center gap-4 my-8"
            >
              <div className="flex-1 h-[1px]" style={{ background: 'rgba(0,212,255,0.1)' }} />
              <span className="font-mono text-xs tracking-widest" style={{ color: 'rgba(0,212,255,0.4)' }}>
                LIVE FROM BACKEND
              </span>
              <div className="flex-1 h-[1px]" style={{ background: 'rgba(0,212,255,0.1)' }} />
            </motion.div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {liveStats.map(s => <StatCard key={s.label} {...s} />)}
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default StatsSection;
