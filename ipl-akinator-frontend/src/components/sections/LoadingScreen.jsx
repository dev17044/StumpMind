import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const LoadingScreen = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const [exit, setExit] = useState(false);

  useEffect(() => {
    let currentProgress = 0;
    const interval = setInterval(() => {
      currentProgress += 2;
      if (currentProgress > 100) currentProgress = 100;
      setProgress(currentProgress);

      if (currentProgress === 100) {
        clearInterval(interval);
        setTimeout(() => setDone(true), 400);
        setTimeout(() => {
          setExit(true);
          setTimeout(onComplete, 900);
        }, 1400);
      }
    }, 90);

    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {!exit && (
        <motion.div
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
          style={{ background: '#020408' }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1] }}
        >

     
          {/* Background Video */}
          <video
            src="/stadium-night.mp4"
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 w-full h-full object-cover z-0 opacity-80"
          />
          <div className="absolute inset-0 z-0 bg-black/60" />

          {/* Center content */}
          <div className="relative z-10 flex flex-col items-center gap-8 max-w-2xl w-full px-8">
            {/* Main Title */}
            <div className="text-center space-y-4">
              <motion.h1
                className="font-display font-black uppercase tracking-[0.2em]"
                style={{ color: '#ffffff', textShadow: '0 0 40px rgba(0,212,255,0.8)', fontSize: 'clamp(3rem, 6vw, 5rem)' }}
                animate={{ opacity: [0.8, 1, 0.8] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              >
                STUMPMIND <span style={{ color: '#00d4ff' }}>IPL</span>
              </motion.h1>
              <p className="font-mono text-lg tracking-widest" style={{ color: 'rgba(255,255,255,0.7)' }}>
                THE ULTIMATE AI MIND READER
              </p>
            </div>

            {/* Progress bar */}
            <div className="w-full space-y-2">
              <div
                className="w-full h-[2px] rounded-full overflow-hidden"
                style={{ background: 'rgba(0,212,255,0.1)' }}
              >
                <motion.div
                  className="h-full rounded-full"
                  style={{
                    background: 'linear-gradient(90deg, #00d4ff, #7c3aed)',
                    boxShadow: '0 0 10px #00d4ff',
                  }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                />
              </div>
              <div className="flex justify-between font-mono text-xs" style={{ color: 'rgba(0,212,255,0.4)' }}>
                <span>BOOT SEQUENCE</span>
                <span>{progress}%</span>
              </div>
            </div>



            {/* Done flash */}
            <AnimatePresence>
              {done && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="font-display font-bold text-lg tracking-widest uppercase"
                  style={{ color: '#fbbf24', textShadow: '0 0 30px rgba(251,191,36,0.6)' }}
                >
                  ⚡ SYSTEMS ONLINE — ENTERING THE ARENA
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LoadingScreen;
