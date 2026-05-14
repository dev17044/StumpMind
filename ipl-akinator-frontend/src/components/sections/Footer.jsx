import { motion } from 'framer-motion';

const Footer = () => (
  <footer
    id="team"
    className="relative py-12 px-6"
    style={{ borderTop: '1px solid rgba(0,212,255,0.06)' }}
  >
    <div className="max-w-6xl mx-auto flex flex-col items-center gap-8">
      <div className="w-full flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center font-display font-black text-sm"
            style={{
              background: 'linear-gradient(135deg, rgba(0,212,255,0.15), rgba(124,58,237,0.15))',
              border: '1px solid rgba(0,212,255,0.25)',
            }}
          >
            <span style={{ color: '#00d4ff' }}>S</span>
          </div>
          <span className="font-display font-black text-base tracking-wider uppercase" style={{ color: '#00d4ff' }}>
            STUMPMIND<span style={{ color: '#a855f7' }}>·AI</span>
          </span>
        </div>

        <div className="flex items-center gap-6">
          {['Engine', 'How It Works', 'Play', 'Stats'].map(link => (
            <a
              key={link}
              href={`#${link.toLowerCase().replace(' ', '-')}`}
              className="font-mono text-xs tracking-widest uppercase transition-colors duration-300"
              style={{ color: 'rgba(226,232,240,0.25)' }}
              onMouseEnter={e => e.target.style.color = 'rgba(0,212,255,0.6)'}
              onMouseLeave={e => e.target.style.color = 'rgba(226,232,240,0.25)'}
            >
              {link}
            </a>
          ))}
        </div>

        <div className="font-mono text-xs" style={{ color: 'rgba(226,232,240,0.2)' }}>
          AI POWERED IPL DEDUCTION ENGINE
        </div>
      </div>

      <div className="text-center flex flex-col gap-2 mt-2">
        <h2 
          className="font-display text-sm font-bold tracking-[0.2em] uppercase mb-1"
          style={{ 
            color: 'rgba(226,232,240,0.6)'
          }}
        >
          Team Details
        </h2>
        <h3 
          className="font-display text-2xl font-black tracking-widest uppercase"
          style={{ 
            color: '#00d4ff', 
            textShadow: '0 0 10px rgba(0,212,255,0.8), 0 0 20px rgba(0,212,255,0.4), 0 0 30px rgba(0,212,255,0.2)' 
          }}
        >
          Agentic Avengers
        </h3>
        <p 
          className="font-mono text-sm uppercase tracking-wider"
          style={{ 
            color: '#a855f7',
            textShadow: '0 0 10px rgba(168,85,247,0.8), 0 0 20px rgba(168,85,247,0.4)'
          }}
        >
          sumit kumar · rohit dey · rohit kumar singh · nitesh kumar
        </p>
      </div>
    </div>
  </footer>
);

export default Footer;
