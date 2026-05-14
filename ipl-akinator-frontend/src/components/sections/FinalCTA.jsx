import { useRef, useEffect } from 'react';
import { motion, useInView } from 'framer-motion';

const FinalCTA = ({ onStartGame }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });

  return (
    <section ref={ref} className="relative py-40 px-6 overflow-hidden">
      {/* Background */}
      {<video
  src="/stadium-night.mp4"
  autoPlay
  muted
  loop
  playsInline
  className="absolute inset-0 w-full h-full object-cover"
/>}
      <div className="absolute inset-0">
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `
              radial-gradient(ellipse 70% 50% at 50% 60%, rgba(245,158,11,0.08) 0%, transparent 60%),
              radial-gradient(ellipse 80% 60% at 30% 40%, rgba(124,58,237,0.08) 0%, transparent 60%),
              radial-gradient(ellipse 60% 80% at 70% 30%, rgba(0,212,255,0.06) 0%, transparent 60%),
              linear-gradient(180deg, #020408 0%, #05080f 50%, #020408 100%)
            `,
          }}
        />

        {/* Stadium arc lights */}
        {[20, 40, 60, 80].map((left, i) => (
          <div
            key={i}
            className="absolute bottom-0 pointer-events-none"
            style={{
              left: `${left}%`,
              width: '2px',
              height: '70%',
              background: `linear-gradient(0deg, rgba(${i % 2 === 0 ? '245,158,11' : '0,212,255'},0.12) 0%, transparent 100%)`,
              transform: `rotate(${(i % 2 === 0 ? 1 : -1) * 8}deg)`,
              transformOrigin: 'bottom center',
            }}
          />
        ))}

        {/* Scanlines */}
        <div
          className="absolute inset-0"
          style={{
            background: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,212,255,0.01) 3px, rgba(0,212,255,0.01) 4px)',
          }}
        />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto text-center">
        {/* Animated badge */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full font-mono text-xs tracking-widest uppercase mb-8"
          style={{
            background: 'rgba(245,158,11,0.1)',
            border: '1px solid rgba(245,158,11,0.3)',
            color: '#fbbf24',
          }}
        >
          🏆 THE FINAL CHALLENGE
        </motion.div>

        {/* Main headline */}
        <motion.h2
          initial={{ opacity: 0, y: 40 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.2, duration: 1, ease: [0.23, 1, 0.32, 1] }}
          className="font-display font-black uppercase leading-[0.9] mb-8"
          style={{ fontSize: 'clamp(2.5rem, 7vw, 6rem)' }}
        >
          <span
            style={{
              background: 'linear-gradient(135deg, #ffffff 0%, rgba(255,255,255,0.8) 40%, #fbbf24 70%, #f59e0b 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            Ready To Challenge
          </span>
          <br />
          <span
            style={{
              background: 'linear-gradient(135deg, #00d4ff 0%, #a855f7 50%, #fbbf24 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              filter: 'drop-shadow(0 0 40px rgba(0,212,255,0.3))',
            }}
          >
            Cricket Intelligence?
          </span>
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="font-body text-xl mb-12 max-w-xl mx-auto"
          style={{ color: 'rgba(226,232,240,0.45)' }}
        >
          Think of a player. The AI will find them.
          <br />Can you outsmart Bayesian probability?
        </motion.p>

        {/* Massive CTA button */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.6, duration: 0.8 }}
        >
          <motion.button
            onClick={onStartGame}
            whileHover={{ scale: 1.04, boxShadow: '0 0 80px rgba(245,158,11,0.4), 0 0 160px rgba(245,158,11,0.15)' }}
            whileTap={{ scale: 0.97 }}
            className="relative overflow-hidden px-16 py-7 rounded-2xl font-display font-black text-xl tracking-widest uppercase"
            style={{
              background: 'linear-gradient(135deg, rgba(245,158,11,0.15), rgba(245,158,11,0.05))',
              border: '1px solid rgba(245,158,11,0.5)',
              color: '#fbbf24',
              boxShadow: '0 0 40px rgba(245,158,11,0.2)',
              transition: 'all 0.4s ease',
            }}
          >
            {/* Shimmer */}
            <motion.div
              className="absolute inset-0 pointer-events-none"
              style={{ background: 'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.08) 50%, transparent 60%)' }}
              animate={{ x: ['-100%', '200%'] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'linear', repeatDelay: 1 }}
            />
            <span className="relative z-10 flex items-center gap-4 justify-center">
              <span>⚡</span>
              <span>START THE MIND MATCH</span>
              <span>⚡</span>
            </span>
          </motion.button>
        </motion.div>

        {/* Small sub-note */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ delay: 1, duration: 0.8 }}
          className="font-mono text-xs mt-6 tracking-widest"
          style={{ color: 'rgba(226,232,240,0.2)' }}
        >
          POWERED BY BAYESIAN PROBABILISTIC REASONING + LLM QUESTION GENERATION
        </motion.p>
      </div>
    </section>
  );
};

export default FinalCTA;
