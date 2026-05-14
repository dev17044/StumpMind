import { useRef, useEffect, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

const FloatingCard = ({ label, value, icon, delay, className }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
    className={`glass-electric rounded-xl px-4 py-3 flex items-center gap-3 ${className}`}
    style={{ animation: `float ${5 + delay}s ease-in-out infinite` }}
  >
    <span className="text-2xl">{icon}</span>
    <div>
      <div className="font-mono text-xs" style={{ color: 'rgba(0,212,255,0.5)' }}>{label}</div>
      <div className="font-display font-bold text-sm" style={{ color: '#00d4ff' }}>{value}</div>
    </div>
  </motion.div>
);

const HeroSection = ({ onStartGame }) => {
  const heroRef = useRef(null);
  const { scrollY } = useScroll();
  const yBg = useTransform(scrollY, [0, 600], [0, 100]);
  const opacityContent = useTransform(scrollY, [0, 400], [1, 0]);
  const scale = useTransform(scrollY, [0, 400], [1, 1.08]);

  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const onMouse = (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 20;
      const y = (e.clientY / window.innerHeight - 0.5) * 20;
      setMousePos({ x, y });
    };
    window.addEventListener('mousemove', onMouse);
    return () => window.removeEventListener('mousemove', onMouse);
  }, []);

  return (
    <section
      ref={heroRef}
      id="hero"
      className="relative min-h-screen flex items-center justify-center overflow-hidden"
    >
      {/* VIDEO PLACEHOLDER — Replace src with your actual video file */}
      <motion.div className="absolute inset-0 z-0" style={{ scale }}>
        {<video
  src="/hero-reel.mp4"
  autoPlay
  muted
  loop
  playsInline
  className="w-full h-full object-cover"
/>}
        <div
          className="w-full h-full"
          style={{
            background: `
              radial-gradient(ellipse 80% 60% at 50% 0%, rgba(0,212,255,0.08) 0%, transparent 60%),
              radial-gradient(ellipse 60% 80% at 80% 50%, rgba(124,58,237,0.08) 0%, transparent 60%),
              radial-gradient(ellipse 60% 80% at 20% 80%, rgba(245,158,11,0.05) 0%, transparent 60%),
              linear-gradient(180deg, #020408 0%, #05080f 50%, #020408 100%)
            `,
          }}
        />

        {/* Stadium silhouette effect */}
        <div
          className="absolute bottom-0 left-0 right-0 h-[40%] pointer-events-none"
          style={{
            background: 'linear-gradient(0deg, rgba(0,212,255,0.03) 0%, transparent 100%)',
            maskImage: 'linear-gradient(0deg, black, transparent)',
          }}
        />

        {/* Floodlight beams */}
        {[15, 35, 65, 85].map((left, i) => (
          <div
            key={i}
            className="absolute top-0 pointer-events-none"
            style={{
              left: `${left}%`,
              width: '1px',
              height: '60%',
              background: `linear-gradient(180deg, rgba(${i % 2 === 0 ? '0,212,255' : '124,58,237'},0.15) 0%, transparent 100%)`,
              transform: `rotate(${(i % 2 === 0 ? 1 : -1) * (i + 3)}deg)`,
              transformOrigin: 'top center',
            }}
          />
        ))}
      </motion.div>

      {/* Dark cinematic overlay */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background: 'linear-gradient(180deg, rgba(2,4,8,0.5) 0%, rgba(2,4,8,0.3) 40%, rgba(2,4,8,0.7) 100%)',
        }}
      />

      {/* Grid overlay */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(rgba(0,212,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,255,0.025) 1px, transparent 1px)',
          backgroundSize: '80px 80px',
        }}
      />

      {/* Parallax floating cards */}
      <motion.div
        className="absolute inset-0 z-10 pointer-events-none hidden lg:block"
        style={{ transform: `translate(${mousePos.x * 0.5}px, ${mousePos.y * 0.5}px)` }}
      >
        <div className="absolute top-[25%] left-[6%]">
          <FloatingCard label="PLAYERS TRACKED" value="350+" icon="🏏" delay={1.2} />
        </div>
        <div className="absolute top-[40%] right-[5%]">
          <FloatingCard label="AVG QUESTIONS" value="7.3" icon="🧠" delay={1.4} />
        </div>
        <div className="absolute bottom-[28%] left-[8%]">
          <FloatingCard label="ACCURACY RATE" value="94.2%" icon="🎯" delay={1.6} />
        </div>
        <div className="absolute bottom-[25%] right-[7%]">
          <FloatingCard label="IPL SEASONS" value="2008–NOW" icon="🏆" delay={1.8} />
        </div>
      </motion.div>

      {/* Main hero content */}
      <motion.div
        style={{ opacity: opacityContent }}
        className="relative z-20 text-center px-6 max-w-5xl mx-auto"
      >
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.8 }}
          className="inline-flex items-center gap-2 mb-8"
        >
          <div
            className="flex items-center gap-2 px-4 py-2 rounded-full font-mono text-xs tracking-widest uppercase"
            style={{
              background: 'rgba(0,212,255,0.08)',
              border: '1px solid rgba(0,212,255,0.2)',
              color: '#00d4ff',
            }}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ background: '#00d4ff', boxShadow: '0 0 8px #00d4ff', animation: 'pulse 2s infinite' }}
            />
            AI POWERED IPL DEDUCTION ENGINE
          </div>
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 1, ease: [0.23, 1, 0.32, 1] }}
          className="font-display font-black uppercase leading-[0.9] mb-6"
          style={{ fontSize: 'clamp(3rem, 8vw, 7rem)' }}
        >
          <span
            style={{
              background: 'linear-gradient(135deg, #ffffff 0%, rgba(255,255,255,0.8) 40%, #00d4ff 70%, #a855f7 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              textShadow: 'none',
            }}
          >
            Can AI Read
          </span>
          <br />
          <span
            style={{
              background: 'linear-gradient(135deg, #a855f7 0%, #00d4ff 50%, #fbbf24 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              filter: 'drop-shadow(0 0 30px rgba(0,212,255,0.4))',
            }}
          >
            Your Cricket Mind?
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.1, duration: 0.8 }}
          className="font-body text-xl leading-relaxed mb-10 max-w-2xl mx-auto"
          style={{ color: 'rgba(226,232,240,0.6)', fontSize: 'clamp(1rem, 2vw, 1.25rem)' }}
        >
          Think of any IPL player from 2008 to today.
          <br />
          Our adaptive AI will decode your thoughts in just a few intelligent questions.
        </motion.p>

        {/* CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.3, duration: 0.8 }}
          className="flex flex-col sm:flex-row gap-4 justify-center items-center"
        >
          <button
            onClick={onStartGame}
            className="btn-primary px-10 py-5 rounded-xl text-base font-display font-bold tracking-widest group"
            style={{ minWidth: '240px' }}
          >
            <span className="relative z-10 flex items-center gap-3">
              <span>🚀</span>
              <span>Challenge The AI</span>
            </span>
          </button>

          <a
            href="#how-it-works"
            className="btn-secondary px-8 py-5 rounded-xl text-base font-display font-bold tracking-widest"
            style={{ minWidth: '200px' }}
          >
            <span className="flex items-center gap-2 justify-center">
              <span>📊</span>
              <span>How It Works</span>
            </span>
          </a>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2, duration: 1 }}
          className="absolute bottom-[-80px] left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        >
          <span className="font-mono text-xs tracking-widest" style={{ color: 'rgba(0,212,255,0.3)' }}>SCROLL</span>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="w-[1px] h-8"
            style={{ background: 'linear-gradient(180deg, rgba(0,212,255,0.5), transparent)' }}
          />
        </motion.div>
      </motion.div>
    </section>
  );
};

export default HeroSection;
