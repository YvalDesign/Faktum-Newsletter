// Abschnitte blenden ein, sobald sie ins Bild kommen
const elemente = document.querySelectorAll<HTMLElement>('[data-einblenden]');

if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (eintraege) => {
      for (const e of eintraege) {
        if (e.isIntersecting) {
          e.target.classList.add('sichtbar');
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.1 },
  );
  elemente.forEach((el) => io.observe(el));
} else {
  elemente.forEach((el) => el.classList.add('sichtbar'));
}

// Telefone kippen am Desktop leicht mit der Maus (nur Deko, deshalb mit Feder und klein)
const fein = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (fein && !ruhig) {
  document.querySelectorAll<HTMLElement>('[data-kippen]').forEach((el) => {
    let zielX = 0, zielY = 0, x = 0, y = 0, laeuft = false;
    const schritt = () => {
      x += (zielX - x) * 0.08;
      y += (zielY - y) * 0.08;
      el.style.transform = `perspective(1200px) rotateY(${x}deg) rotateX(${y}deg)`;
      if (Math.abs(zielX - x) > 0.01 || Math.abs(zielY - y) > 0.01) requestAnimationFrame(schritt);
      else laeuft = false;
    };
    const start = () => { if (!laeuft) { laeuft = true; requestAnimationFrame(schritt); } };
    const bereich = el.closest<HTMLElement>('section') ?? el;
    bereich.addEventListener('pointermove', (ev) => {
      const r = el.getBoundingClientRect();
      zielX = ((ev.clientX - (r.left + r.width / 2)) / window.innerWidth) * 10;
      zielY = -((ev.clientY - (r.top + r.height / 2)) / window.innerHeight) * 6;
      start();
    });
    bereich.addEventListener('pointerleave', () => { zielX = 0; zielY = 0; start(); });
  });
}
