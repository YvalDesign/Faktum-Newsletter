/**
 * Newsletter-Anmeldung mit reagierendem Adler.
 *
 * Absenden: POST an das action-Ziel des Formulars (/api/subscribe.post) mit FormData (email, optin),
 * genau wie die bisherige Seite. Antwort 2xx (auch nach Weiterleitung) gilt als Erfolg.
 *
 * Vorschau-Modus: Auf localhost oder mit ?demo in der Adresse wird nicht gesendet, sondern
 * nach kurzer Wartezeit Erfolg gezeigt. ?demo=fehler zeigt den Fehlerfall.
 */

type Pose = 'winken' | 'zeigen' | 'karte' | 'einwerfen' | 'jubeln' | 'nachdenken' | 'warten' | 'zeitung' | 'applaus' | 'laptop';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const params = new URLSearchParams(location.search);
const demo = params.has('demo') || ['localhost', '127.0.0.1'].includes(location.hostname);
const demoFehler = params.get('demo') === 'fehler';

function setzePose(adler: HTMLElement | null, pose: Pose) {
  if (!adler || adler.dataset.pose === pose) return;
  const neu = adler.querySelector<HTMLImageElement>(`[data-pose-bild="${pose}"]`);
  if (!neu) return;
  adler.querySelectorAll('[data-pose-bild]').forEach((b) => b.classList.remove('aktiv'));
  neu.loading = 'eager';
  neu.classList.add('aktiv');
  adler.dataset.pose = pose;
  if (neu.dataset.text) adler.setAttribute('aria-label', neu.dataset.text);
}

function konfetti(adler: HTMLElement) {
  if (ruhig) return;
  const buehne = adler.parentElement;
  if (!buehne) return;
  const farben = ['#FBB03B', '#F47A2C', '#F15A24', '#FFD27A', '#F4F2EE'];
  const ra = adler.getBoundingClientRect();
  const rb = buehne.getBoundingClientRect();
  const cx = ra.left - rb.left + ra.width / 2;
  const cy = ra.top - rb.top + ra.height * 0.35;
  for (let i = 0; i < 26; i++) {
    const s = document.createElement('span');
    const groesse = 6 + Math.random() * 8;
    const rund = Math.random() > 0.5;
    Object.assign(s.style, {
      position: 'absolute',
      left: `${cx}px`,
      top: `${cy}px`,
      width: `${groesse}px`,
      height: `${rund ? groesse : groesse * 0.45}px`,
      borderRadius: rund ? '50%' : '2px',
      background: farben[i % farben.length],
      pointerEvents: 'none',
      zIndex: '3',
    });
    buehne.appendChild(s);
    const winkel = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3;
    const weite = 90 + Math.random() * 160;
    const dx = Math.cos(winkel) * weite;
    const dy = Math.sin(winkel) * weite;
    const dreh = (Math.random() - 0.5) * 720;
    s.animate(
      [
        { transform: 'translate(-50%,-50%) scale(0.6)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${dreh / 2}deg) scale(1)`, opacity: 1, offset: 0.45 },
        { transform: `translate(calc(-50% + ${dx * 1.2}px), calc(-50% + ${dy + 220}px)) rotate(${dreh}deg) scale(0.9)`, opacity: 0 },
      ],
      { duration: 1300 + Math.random() * 500, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'forwards' },
    ).finished.then(() => s.remove());
  }
}

/** Adler neigt sich leicht zur Maus (nur Desktop, nur Deko) */
function mausNeigung(adler: HTMLElement) {
  if (ruhig || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const koerper = adler.querySelector<HTMLElement>('.adler-koerper');
  if (!koerper) return;
  let ziel = 0, wert = 0, laeuft = false;
  const schritt = () => {
    wert += (ziel - wert) * 0.07;
    koerper.style.setProperty('--neigung', `${wert.toFixed(2)}deg`);
    if (Math.abs(ziel - wert) > 0.02) requestAnimationFrame(schritt);
    else laeuft = false;
  };
  window.addEventListener('pointermove', (e) => {
    const r = adler.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    ziel = Math.max(-6, Math.min(6, (dx / window.innerWidth) * 12));
    if (!laeuft) { laeuft = true; requestAnimationFrame(schritt); }
  }, { passive: true });
}

function einrichten(form: HTMLFormElement) {
  if (form.dataset.bereit) return;
  form.dataset.bereit = '1';

  const adler = form.dataset.adler ? document.getElementById(form.dataset.adler) : null;
  const startPose = (adler?.dataset.pose ?? 'winken') as Pose;
  const email = form.querySelector<HTMLInputElement>('input[name="email"]')!;
  const optin = form.querySelector<HTMLInputElement>('input[name="optin"]')!;
  const meldung = form.querySelector<HTMLElement>('.meldung')!;
  const knopf = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  let ruheTimer: number | undefined;
  let fehlerSperre = false; // hält die Nachdenk-Pose, bis wieder etwas eingegeben wird

  if (adler) mausNeigung(adler);

  const fertig = () => form.dataset.zustand === 'fertig' || form.dataset.zustand === 'senden';

  const sagen = (text: string, fehler?: 'email' | 'optin' | 'server') => {
    meldung.textContent = text;
    if (fehler) {
      delete form.dataset.fehler;
      void form.offsetWidth; // Wackeln neu starten
      form.dataset.fehler = fehler;
    } else delete form.dataset.fehler;
  };

  const passendePose = (): Pose => {
    const ok = EMAIL.test(email.value.trim());
    if (ok && optin.checked) return 'karte';
    if (document.activeElement === email || email.value) return 'zeigen';
    return startPose;
  };

  const ruheNeuStarten = () => {
    window.clearTimeout(ruheTimer);
    ruheTimer = window.setTimeout(() => {
      if (!fertig() && document.activeElement === email && !EMAIL.test(email.value.trim())) setzePose(adler, 'warten');
    }, 12000);
  };

  email.addEventListener('focus', () => {
    if (fertig() || fehlerSperre) return;
    setzePose(adler, passendePose());
    ruheNeuStarten();
  });
  email.addEventListener('input', () => {
    if (fertig()) return;
    fehlerSperre = false;
    if (form.dataset.fehler === 'email' || form.dataset.fehler === 'server') sagen('');
    setzePose(adler, passendePose());
    ruheNeuStarten();
  });
  email.addEventListener('blur', () => {
    window.clearTimeout(ruheTimer);
    if (!fertig()) window.setTimeout(() => !fertig() && !fehlerSperre && setzePose(adler, passendePose()), 120);
  });
  optin.addEventListener('change', () => {
    if (fertig()) return;
    fehlerSperre = false;
    if (form.dataset.fehler === 'optin') sagen('');
    setzePose(adler, passendePose());
  });

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (fertig()) return;

    if (!EMAIL.test(email.value.trim())) {
      sagen(email.value ? 'Da stimmt was mit der E-Mail noch nicht. Schau nochmal drüber.' : 'Trag zuerst deine E-Mail ein.', 'email');
      setzePose(adler, 'nachdenken');
      fehlerSperre = true;
      email.focus();
      return;
    }
    if (!optin.checked) {
      sagen('Setz noch den Haken, dann bist du dabei.', 'optin');
      setzePose(adler, 'nachdenken');
      fehlerSperre = true;
      optin.focus();
      return;
    }

    form.dataset.zustand = 'senden';
    knopf.setAttribute('aria-busy', 'true');
    sagen('');
    setzePose(adler, 'einwerfen');

    const mindestens = new Promise((r) => setTimeout(r, ruhig ? 300 : 900));
    let ok = false;
    try {
      if (demo) {
        await mindestens;
        ok = !demoFehler;
      } else {
        const antwort = await fetch(form.action, {
          method: 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json, text/html' },
        });
        await mindestens;
        ok = antwort.ok;
      }
    } catch {
      await mindestens;
      ok = false;
    }
    knopf.removeAttribute('aria-busy');

    if (ok) {
      form.dataset.zustand = 'fertig';
      email.readOnly = true;
      sagen('Geschafft! Ab jetzt landen unsere Updates in deinem Postfach.');
      setzePose(adler, 'jubeln');
      if (adler) konfetti(adler);
      try { navigator.vibrate?.([12, 40, 20]); } catch { /* nicht unterstützt */ }
    } else {
      form.dataset.zustand = 'leer';
      sagen('Hat gerade nicht geklappt. Versuch es bitte gleich nochmal.', 'server');
      setzePose(adler, 'nachdenken');
      fehlerSperre = true;
    }
  });
}

export function anmeldungStarten() {
  document.querySelectorAll<HTMLFormElement>('form.anmeldung').forEach(einrichten);
}
