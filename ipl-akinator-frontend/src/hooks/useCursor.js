import { useEffect, useRef } from 'react';

export const useCursor = () => {
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    let mouseX = 0, mouseY = 0;
    let ringX = 0, ringY = 0;

    const move = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      dot.style.left = mouseX + 'px';
      dot.style.top = mouseY + 'px';
    };

    const animate = () => {
      ringX += (mouseX - ringX) * 0.12;
      ringY += (mouseY - ringY) * 0.12;
      ring.style.left = ringX + 'px';
      ring.style.top = ringY + 'px';
      requestAnimationFrame(animate);
    };

    document.addEventListener('mousemove', move);
    animate();

    const btns = document.querySelectorAll('button, a, [data-hover]');
    const onEnter = () => { ring.style.transform = 'translate(-50%,-50%) scale(2)'; ring.style.borderColor = 'rgba(0,212,255,0.8)'; };
    const onLeave = () => { ring.style.transform = 'translate(-50%,-50%) scale(1)'; ring.style.borderColor = 'rgba(0,212,255,0.5)'; };
    btns.forEach(b => { b.addEventListener('mouseenter', onEnter); b.addEventListener('mouseleave', onLeave); });

    return () => {
      document.removeEventListener('mousemove', move);
    };
  }, []);

  return { dotRef, ringRef };
};
