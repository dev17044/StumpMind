import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const Navbar = ({ onStartGame }) => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = [
    { label: 'Engine', href: '#engine' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Play', href: '#game' },
    { label: 'Team Details', href: '#team' },
  ];

  return (
    <motion.nav
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.2, duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
      className="fixed top-0 left-0 right-0 z-50 px-6 py-4"
      style={{
        background: scrolled ? 'rgba(2,4,8,0.9)' : 'transparent',
        backdropFilter: scrolled ? 'blur(20px)' : 'none',
        borderBottom: scrolled ? '1px solid rgba(0,212,255,0.08)' : 'none',
        transition: 'all 0.4s ease',
      }}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Logo */}
        <a href="#" className="flex items-center gap-3 group">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center font-display font-black text-sm"
            style={{
              background: 'linear-gradient(135deg, rgba(0,212,255,0.2), rgba(124,58,237,0.2))',
              border: '1px solid rgba(0,212,255,0.3)',
              boxShadow: '0 0 20px rgba(0,212,255,0.2)',
            }}
          >
            <span style={{ color: '#00d4ff' }}>S</span>
          </div>
          <span
            className="font-display font-black text-lg tracking-wider uppercase"
            style={{ color: '#00d4ff', textShadow: '0 0 20px rgba(0,212,255,0.4)' }}
          >
            STUMPMIND<span style={{ color: '#a855f7' }}>·AI</span>
          </span>
        </a>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-8">
          {links.map(link => (
            <a
              key={link.label}
              href={link.href}
              className="font-body font-semibold text-sm tracking-widest uppercase transition-all duration-300"
              style={{ color: 'rgba(226,232,240,0.5)' }}
              onMouseEnter={e => e.target.style.color = '#00d4ff'}
              onMouseLeave={e => e.target.style.color = 'rgba(226,232,240,0.5)'}
            >
              {link.label}
            </a>
          ))}
          <button
            onClick={onStartGame}
            className="btn-primary px-5 py-2 rounded-lg text-xs font-display font-bold tracking-widest"
          >
            Challenge AI
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          className="md:hidden flex flex-col gap-1.5 p-2"
          onClick={() => setMenuOpen(v => !v)}
        >
          {[0, 1, 2].map(i => (
            <motion.span
              key={i}
              className="block h-[1px] w-6"
              style={{ background: '#00d4ff' }}
              animate={{
                rotate: menuOpen && i === 0 ? 45 : menuOpen && i === 2 ? -45 : 0,
                y: menuOpen && i === 0 ? 6 : menuOpen && i === 2 ? -6 : 0,
                opacity: menuOpen && i === 1 ? 0 : 1,
              }}
            />
          ))}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden mt-4 overflow-hidden"
            style={{
              background: 'rgba(2,4,8,0.95)',
              border: '1px solid rgba(0,212,255,0.1)',
              borderRadius: '12px',
            }}
          >
            <div className="flex flex-col p-4 gap-4">
              {links.map(link => (
                <a
                  key={link.label}
                  href={link.href}
                  className="font-body font-semibold text-sm tracking-widest uppercase"
                  style={{ color: 'rgba(0,212,255,0.7)' }}
                  onClick={() => setMenuOpen(false)}
                >
                  {link.label}
                </a>
              ))}
              <button
                onClick={() => { onStartGame(); setMenuOpen(false); }}
                className="btn-primary px-5 py-3 rounded-lg text-xs font-display font-bold tracking-widest"
              >
                Challenge AI
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
};

export default Navbar;
