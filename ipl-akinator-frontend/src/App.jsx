import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import LoadingScreen from './components/sections/LoadingScreen';
import Navbar from './components/sections/Navbar';
import HeroSection from './components/sections/HeroSection';
import EngineSection from './components/sections/EngineSection';
import HowItWorksSection from './components/sections/HowItWorksSection';
import GameSection from './components/sections/GameSection';
import StatsSection from './components/sections/StatsSection';
import FinalCTA from './components/sections/FinalCTA';
import Footer from './components/sections/Footer';
import ParticleSystem from './components/ui/ParticleSystem';

// Custom cursor
const Cursor = () => {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const pos = useRef({ x: 0, y: 0 });
  const ring = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const move = (e) => {
      pos.current = { x: e.clientX, y: e.clientY };
      if (dotRef.current) {
        dotRef.current.style.left = e.clientX + 'px';
        dotRef.current.style.top = e.clientY + 'px';
      }
    };
    document.addEventListener('mousemove', move);

    let raf;
    const animate = () => {
      ring.current.x += (pos.current.x - ring.current.x) * 0.12;
      ring.current.y += (pos.current.y - ring.current.y) * 0.12;
      if (ringRef.current) {
        ringRef.current.style.left = ring.current.x + 'px';
        ringRef.current.style.top = ring.current.y + 'px';
      }
      raf = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      document.removeEventListener('mousemove', move);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div ref={dotRef} className="cursor-dot hidden md:block" />
      <div ref={ringRef} className="cursor-ring hidden md:block" />
    </>
  );
};

function App() {
  const [loading, setLoading] = useState(true);
  const gameRef = useRef(null);

  const scrollToGame = () => {
    document.getElementById('game')?.scrollIntoView({ behavior: 'smooth' });
    // Small delay then trigger game start
    setTimeout(() => {
      gameRef.current?.start();
    }, 700);
  };

  return (
    <>
      <Cursor />
      <ParticleSystem count={50} color="#00d4ff" />

      {/* Loading screen */}
      {loading && <LoadingScreen onComplete={() => setLoading(false)} />}

      {/* Main site */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: loading ? 0 : 1 }}
        transition={{ duration: 0.8 }}
        className="relative"
        style={{ minHeight: '100vh' }}
      >
        <Navbar onStartGame={scrollToGame} />
        <HeroSection onStartGame={scrollToGame} />
        <EngineSection />
        <HowItWorksSection />
        <GameSection sessionRef={gameRef} />
        <StatsSection />
        <FinalCTA onStartGame={scrollToGame} />
        <Footer />
      </motion.div>
    </>
  );
}

export default App;
