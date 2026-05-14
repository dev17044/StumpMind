import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

const ENGINE_CARDS = [
  {
    id: 1,
    icon: '⚡',
    title: 'Bayesian Reasoning',
    subtitle: 'Probabilistic Core',
    description: 'Every answer updates all 350 player scores simultaneously using Bayes\' theorem. Yes → 3× boost. No → 95% penalty. Maybe → 1.5× mild boost.',
    color: '#00d4ff',
    stat: '350',
    statLabel: 'Players Tracked',
    bars: [0.9, 0.3, 0.7, 0.5, 0.85, 0.2, 0.6],
  },
  {
    id: 2,
    icon: '🔢',
    title: 'Entropy Engine',
    subtitle: 'Information Maximizer',
    description: 'Each question is selected to maximally split the candidate pool — minimizing uncertainty in the fewest possible moves.',
    color: '#a855f7',
    stat: '~7.3',
    statLabel: 'Avg Questions',
    bars: [0.5, 0.95, 0.4, 0.8, 0.3, 0.9, 0.6],
  },
  {
    id: 3,
    icon: '🎯',
    title: 'Adaptive Questioning',
    subtitle: 'Context-Aware LLM',
    description: 'The LLM generates new questions dynamically based on remaining candidates — no hardcoded decision trees, ever.',
    color: '#fbbf24',
    stat: '∞',
    statLabel: 'Question Paths',
    bars: [0.6, 0.4, 0.9, 0.3, 0.75, 0.5, 0.85],
  },
  {
    id: 4,
    icon: '📊',
    title: 'Confidence Prediction',
    subtitle: 'Auto-Triggered at 80%',
    description: 'When any player\'s normalized probability crosses 80%, the AI locks in and makes its guess. Maximum 12 questions enforced.',
    color: '#10b981',
    stat: '80%',
    statLabel: 'Confidence Threshold',
    bars: [0.2, 0.35, 0.5, 0.65, 0.8, 0.92, 0.99],
  },
  {
    id: 5,
    icon: '🔄',
    title: 'Dynamic Probability',
    subtitle: 'Live Score Updates',
    description: 'Player probabilities recalculate after every answer, normalized across the full pool — making the system purely data-driven.',
    color: '#f43f5e',
    stat: '<50ms',
    statLabel: 'Update Speed',
    bars: [0.7, 0.5, 0.8, 0.3, 0.9, 0.4, 0.75],
  },
];

const MiniChart = ({ bars, color }) => (
  <div className="flex items-end gap-1 h-10">
    {bars.map((h, i) => (
      <motion.div
        key={i}
        className="flex-1 rounded-sm"
        style={{ background: color, opacity: 0.3 + h * 0.7 }}
        initial={{ height: 0 }}
        whileInView={{ height: `${h * 100}%` }}
        viewport={{ once: true }}
        transition={{ delay: i * 0.06, duration: 0.5, ease: 'easeOut' }}
      />
    ))}
  </div>
);

const EngineCard = ({ card, index }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-50px' });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 50 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ delay: index * 0.12, duration: 0.7, ease: [0.23, 1, 0.32, 1] }}
      className="ai-card hud-border relative rounded-2xl p-6 flex flex-col gap-4 group"
      style={{
        background: 'rgba(5,8,15,0.8)',
        border: `1px solid rgba(${card.color === '#00d4ff' ? '0,212,255' : card.color === '#a855f7' ? '168,85,247' : card.color === '#fbbf24' ? '251,191,36' : card.color === '#10b981' ? '16,185,129' : '244,63,94'},0.15)`,
        backdropFilter: 'blur(20px)',
      }}
    >
      {/* Hover glow */}
      <div
        className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{
          background: `radial-gradient(ellipse at center, ${card.color}08 0%, transparent 70%)`,
          boxShadow: `inset 0 0 40px ${card.color}10`,
        }}
      />

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
            style={{
              background: `${card.color}15`,
              border: `1px solid ${card.color}30`,
              boxShadow: `0 0 20px ${card.color}20`,
            }}
          >
            {card.icon}
          </div>
          <div>
            <h3 className="font-display font-bold text-base tracking-wide" style={{ color: card.color }}>
              {card.title}
            </h3>
            <p className="font-mono text-xs" style={{ color: 'rgba(226,232,240,0.3)' }}>
              {card.subtitle}
            </p>
          </div>
        </div>

        {/* Stat */}
        <div className="text-right">
          <div className="font-display font-black text-xl" style={{ color: card.color }}>
            {card.stat}
          </div>
          <div className="font-mono text-xs" style={{ color: 'rgba(226,232,240,0.3)' }}>
            {card.statLabel}
          </div>
        </div>
      </div>

      {/* Description */}
      <p className="font-body text-sm leading-relaxed" style={{ color: 'rgba(226,232,240,0.55)' }}>
        {card.description}
      </p>

      {/* Mini chart */}
      <div>
        <div className="font-mono text-xs mb-2" style={{ color: 'rgba(226,232,240,0.2)' }}>
          PROBABILITY DISTRIBUTION
        </div>
        <MiniChart bars={card.bars} color={card.color} />
      </div>

      {/* Animated border line */}
      <div
        className="absolute bottom-0 left-0 right-0 h-[2px] rounded-b-2xl overflow-hidden"
        style={{ background: `${card.color}20` }}
      >
        <motion.div
          className="h-full"
          style={{ background: `linear-gradient(90deg, transparent, ${card.color}, transparent)` }}
          animate={{ x: ['-100%', '200%'] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'linear', delay: index * 0.4 }}
        />
      </div>
    </motion.div>
  );
};

const EngineSection = () => {
  return (
    <section id="engine" className="relative py-32 px-6 overflow-hidden">
      {/* Background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(rgba(0,212,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,255,0.025) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 60% 40% at 50% 50%, rgba(124,58,237,0.06) 0%, transparent 70%)' }}
      />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="text-center mb-20"
        >
          <div
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full font-mono text-xs tracking-widest uppercase mb-6"
            style={{
              background: 'rgba(124,58,237,0.1)',
              border: '1px solid rgba(124,58,237,0.3)',
              color: '#a855f7',
            }}
          >
            ⚙️ UNDER THE HOOD
          </div>
          <h2
            className="font-display font-black uppercase tracking-wider mb-4"
            style={{
              fontSize: 'clamp(2rem, 5vw, 3.5rem)',
              background: 'linear-gradient(135deg, #ffffff 0%, #00d4ff 50%, #a855f7 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            How The Intelligence Works
          </h2>
          <p className="font-body text-lg max-w-2xl mx-auto" style={{ color: 'rgba(226,232,240,0.45)' }}>
            Five interlocking systems working in real-time to decode your cricket knowledge
          </p>
        </motion.div>

        {/* Cards grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {ENGINE_CARDS.map((card, i) => (
            <EngineCard key={card.id} card={card} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default EngineSection;
