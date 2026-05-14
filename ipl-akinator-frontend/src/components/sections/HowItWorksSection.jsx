import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

const STEPS = [
  {
    number: '01',
    icon: '🧠',
    title: 'Think Of A Player',
    description: 'Pick any IPL cricketer from 2008 to today — Indian or overseas, legendary or recent. The AI starts with all 350 equally likely.',
    color: '#00d4ff',
    detail: 'All 350 players: equal probability',
  },
  {
    number: '02',
    icon: '❓',
    title: 'AI Asks Questions',
    description: 'The LLM generates high-entropy questions targeting the attribute that best splits the remaining candidate pool into equal halves.',
    color: '#a855f7',
    detail: 'Max entropy reduction per question',
  },
  {
    number: '03',
    icon: '📈',
    title: 'Probability Updates',
    description: 'Your answer (Yes / No / Maybe / Don\'t Know) instantly updates Bayesian scores for all players. Candidates are pruned in real-time.',
    color: '#fbbf24',
    detail: 'Bayes updates across all candidates',
  },
  {
    number: '04',
    icon: '🎯',
    title: 'AI Predicts Player',
    description: 'When confidence exceeds 80% — or 12 questions are up — STUMPMIND names the player with confidence score and alternatives.',
    color: '#10b981',
    detail: '80% threshold triggers the guess',
  },
];

const ANSWER_OPTIONS = [
  { label: 'YES', color: '#00d4ff', description: '3× probability boost' },
  { label: 'NO', color: '#ef4444', description: '95% probability penalty' },
  { label: 'MAYBE', color: '#fbbf24', description: '1.5× mild boost' },
  { label: "DON'T KNOW", color: '#a855f7', description: 'No change' },
];

const HowItWorksSection = () => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section id="how-it-works" ref={ref} className="relative py-32 px-6 overflow-hidden">
      {/* Bg */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 50% 60% at 80% 50%, rgba(0,212,255,0.04) 0%, transparent 70%)' }}
      />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="text-center mb-24"
        >
          <div
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full font-mono text-xs tracking-widest uppercase mb-6"
            style={{
              background: 'rgba(251,191,36,0.08)',
              border: '1px solid rgba(251,191,36,0.25)',
              color: '#fbbf24',
            }}
          >
            🎮 GAMEPLAY FLOW
          </div>
          <h2
            className="font-display font-black uppercase tracking-wider"
            style={{
              fontSize: 'clamp(2rem, 5vw, 3.5rem)',
              background: 'linear-gradient(135deg, #ffffff, #fbbf24)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            The Four-Stage Deduction
          </h2>
        </motion.div>

        {/* Steps */}
        <div className="relative">
          {/* Connecting line */}
          <div className="absolute top-12 left-1/2 -translate-x-1/2 w-[1px] h-[calc(100%-6rem)] hidden lg:block">
            <motion.div
              className="w-full"
              style={{
                background: 'linear-gradient(180deg, #00d4ff, #a855f7, #fbbf24, #10b981)',
                transformOrigin: 'top',
              }}
              initial={{ scaleY: 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.5, ease: 'easeOut' }}
            />
          </div>

          <div className="flex flex-col gap-16">
            {STEPS.map((step, i) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, x: i % 2 === 0 ? -50 : 50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2, duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
                className={`flex items-center gap-8 lg:gap-16 ${i % 2 === 1 ? 'flex-row-reverse' : 'flex-row'}`}
              >
                {/* Content card */}
                <div className="flex-1 max-w-md">
                  <div
                    className="rounded-2xl p-8 hud-border"
                    style={{
                      background: 'rgba(5,8,15,0.9)',
                      border: `1px solid ${step.color}20`,
                      backdropFilter: 'blur(20px)',
                    }}
                  >
                    <div className="flex items-center gap-4 mb-4">
                      <div
                        className="w-14 h-14 rounded-xl flex items-center justify-center text-3xl"
                        style={{
                          background: `${step.color}12`,
                          border: `1px solid ${step.color}30`,
                          boxShadow: `0 0 20px ${step.color}20`,
                        }}
                      >
                        {step.icon}
                      </div>
                      <div>
                        <div className="font-mono text-xs" style={{ color: `${step.color}70` }}>STEP {step.number}</div>
                        <h3 className="font-display font-bold text-lg" style={{ color: step.color }}>
                          {step.title}
                        </h3>
                      </div>
                    </div>
                    <p className="font-body leading-relaxed mb-4" style={{ color: 'rgba(226,232,240,0.55)' }}>
                      {step.description}
                    </p>
                    <div
                      className="flex items-center gap-2 px-3 py-2 rounded-lg font-mono text-xs"
                      style={{
                        background: `${step.color}08`,
                        border: `1px solid ${step.color}20`,
                        color: step.color,
                      }}
                    >
                      <span>▸</span>
                      {step.detail}
                    </div>
                  </div>
                </div>

                {/* Center node */}
                <div className="relative z-10 hidden lg:flex flex-col items-center">
                  <motion.div
                    className="w-16 h-16 rounded-full flex items-center justify-center font-display font-black text-lg"
                    style={{
                      background: `radial-gradient(circle, ${step.color}20, ${step.color}05)`,
                      border: `2px solid ${step.color}`,
                      boxShadow: `0 0 30px ${step.color}40, 0 0 60px ${step.color}20`,
                      color: step.color,
                    }}
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ duration: 2, repeat: Infinity, delay: i * 0.5 }}
                  >
                    {step.number}
                  </motion.div>
                </div>

                {/* Spacer for alternating layout */}
                <div className="flex-1 max-w-md hidden lg:block" />
              </motion.div>
            ))}
          </div>
        </div>

        {/* Answer options legend */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="mt-24"
        >
          <h3 className="text-center font-display font-bold text-xl mb-8 tracking-wider" style={{ color: 'rgba(226,232,240,0.5)' }}>
            FOUR ANSWER TYPES — HOW THEY AFFECT PROBABILITY
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {ANSWER_OPTIONS.map(opt => (
              <div
                key={opt.label}
                className="rounded-xl p-4 text-center"
                style={{
                  background: `${opt.color}08`,
                  border: `1px solid ${opt.color}30`,
                }}
              >
                <div className="font-display font-black text-lg mb-1" style={{ color: opt.color }}>
                  {opt.label}
                </div>
                <div className="font-mono text-xs" style={{ color: 'rgba(226,232,240,0.4)' }}>
                  {opt.description}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
