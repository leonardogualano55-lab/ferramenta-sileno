/* Ferramenta Sileno — "La vernice" · ORBITA Skill © ORBITA — ORBITA-SK-2026-7Q4M */
(() => {
'use strict';
document.documentElement.classList.add('js');
gsap.registerPlugin(ScrollTrigger);

const Q = new URLSearchParams(location.search);
const SALTO = Q.get('jump');
const DEBUG = Q.has('debug');
const RIDOTTO = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (SALTO !== null) history.scrollRestoration = 'manual';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const film = $('#film');
const canvas = $('.schermo'), ctx = canvas.getContext('2d');
const apertura = $('.apertura'), finale = $('.finale');
const N = 192, FINE_FILM = 0.80, FINE_ZOOM = 0.93;
const FX = 0.45, FY = 0.38, ZOOM = 9;
const fot = new Array(N);
const giallo = new Image(); giallo.src = 'img/giallo.jpg';
let prog = 0, ultimo = '';
const pad = i => String(i).padStart(3, '0');
function carica(i) {
  if (fot[i]) return fot[i];
  const im = new Image(); im.decoding = 'async'; im.src = `film/f${pad(i)}.webp`;
  im.addEventListener('load', () => { if (im.decode) im.decode().catch(() => {}); }, { once: true });
  im.addEventListener('load', () => { ultimo = ''; });
  return (fot[i] = im);
}
const mezzo = $('.mezzo'), barra = $('.carica'), barraI = $('.carica i');
let fatti = 0, pronto = false;
// nessun blocco: si scorre subito
function finito() {
  if (pronto) return; pronto = true;
  document.documentElement.classList.remove('in-carica');
  barra.style.opacity = 0;
  setTimeout(() => prepara(centro), 0);
  if (window.lenis) window.lenis.start();
  ultimo = '';
}
const ordine = [N - 1, 0];
for (const passo of [8, 4, 2, 1]) for (let i = 0; i < N; i += passo) if (!ordine.includes(i)) ordine.push(i);
ordine.push(N - 1);
const PRIMI = Math.ceil(N / 8) + 1;
const attendi = im => im.complete ? Promise.resolve() : new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); });
(async () => {
  for (let k = 0; k < ordine.length; k += 6) {
    await Promise.all(ordine.slice(k, k + 6).map(i => attendi(carica(i))));
    fatti = Math.min(k + 6, ordine.length);
    barraI.style.transform = `scaleX(${Math.min(1, fatti / PRIMI)})`;
    if (fatti >= PRIMI) finito();
  }
})();
setTimeout(finito, 3000);

let W = 0, H = 0;
function misura() {
  const d = 1;
  W = canvas.width = Math.round(innerWidth * d); H = canvas.height = Math.round(innerHeight * d);
  ultimo = '';
}
misura();

const pronta = im => im && im.complete && im.naturalWidth > 0;
function vicino(i) {
  for (let k = 0; k < N; k++) for (const j of [i - k, i + k]) if (pronta(fot[j])) return fot[j];
  return null;
}
function disegna(im, zoom) {
  if (!pronta(im)) return;
  const iw = im.naturalWidth, ih = im.naturalHeight;
  const s0 = Math.max(W / iw, H / ih), dw0 = iw * s0, dh0 = ih * s0;
  const dx0 = (W - dw0) / 2, dy0 = (H - dh0) / 2;
  const dw = dw0 * zoom, dh = dh0 * zoom, k = (zoom - 1) / (ZOOM - 1);
  const sx = dx0 + FX * dw0 + (W / 2 - (dx0 + FX * dw0)) * k;
  const sy = dy0 + FY * dh0 + (H / 2 - (dy0 + FY * dh0)) * k;
  ctx.drawImage(im, sx - FX * dw, sy - FY * dh, dw, dh);
}
const bmp = new Map(), inCorso = new Set();
let centro = 0;
function prepara(i) { return;
  for (const k of bmp.keys()) if (Math.abs(k - i) > 36) { bmp.get(k).close && bmp.get(k).close(); bmp.delete(k); }
  for (let d = 0; d <= 30; d++) for (const j of [i + d, i - d]) {
    if (j < 0 || j >= N || bmp.has(j) || inCorso.has(j) || !pronta(fot[j]) || !window.createImageBitmap) continue;
    inCorso.add(j);
    createImageBitmap(fot[j]).then(b => { inCorso.delete(j); if (Math.abs(j - centro) <= 36) bmp.set(j, b); else b.close(); }).catch(() => inCorso.delete(j));
  }
}
function disegnaB(b) {
  const s0 = Math.max(W / b.width, H / b.height), dw = b.width * s0, dh = b.height * s0;
  ctx.drawImage(b, (W - dw) / 2, (H - dh) / 2, dw, dh);
}
function rendi() {
  const p = prog;
  let chiave;
  if (p < FINE_FILM) {
    const i = Math.min(N - 1, Math.round(p / FINE_FILM * (N - 1)));
    chiave = 'f' + i;
    if (i !== centro) { centro = i; prepara(i); }
    if (chiave !== ultimo) {
      const b = bmp.get(i);
      if (b) { disegnaB(b, i); ultimo = chiave; }
      else { const im = pronta(fot[i]) ? fot[i] : vicino(i); disegna(im, 1); ultimo = im === fot[i] ? chiave : ''; }
    }
  } else if (p < FINE_ZOOM) {
    const t = (p - FINE_FILM) / (FINE_ZOOM - FINE_FILM);
    const z = 1 + (ZOOM - 1) * (t * t * (3 - 2 * t));
    chiave = 'z' + z.toFixed(3);
    if (chiave !== ultimo) { const im = vicino(N - 1); disegna(im, z); ultimo = im === fot[N - 1] ? chiave : ''; }
  } else {
    chiave = 'g';
    if (chiave !== ultimo) {
      if (pronta(giallo)) { disegna(giallo, 1); ultimo = chiave; }
      else { ctx.fillStyle = '#E7B416'; ctx.fillRect(0, 0, W, H); }
    }
  }
  const a = clamp(1 - p / 0.05, 0, 1);
  apertura.style.opacity = a; apertura.style.visibility = a > 0 ? 'visible' : 'hidden';
  apertura.style.transform = `translateY(${-(1 - a) * 30}px)`;
  const m = clamp(Math.min((p - 0.22) / 0.05, (0.66 - p) / 0.05), 0, 1);
  mezzo.style.opacity = m; mezzo.style.visibility = m > 0 ? 'visible' : 'hidden';
  mezzo.style.transform = `translateY(calc(-50% + ${(1 - m) * 30}px))`;
  const f = clamp((p - FINE_ZOOM - 0.005) / 0.03, 0, 1);
  finale.style.opacity = f; finale.style.visibility = f > 0 ? 'visible' : 'hidden';
  finale.style.transform = `translateY(calc(-50% + ${(1 - f) * 30}px))`;
}

/* ---------- scroll ---------- */
let lenis = null;
if (!RIDOTTO && SALTO === null) {
  lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  window.lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));

}
gsap.ticker.lagSmoothing(0);

$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href');
  const dest = id === '#top' ? 0 : $(id);
  if (dest === null) return;
  e.preventDefault();
  const off = innerWidth < 768 ? -62 : -72;
  if (lenis) lenis.scrollTo(dest, { offset: dest === 0 ? 0 : off, duration: 1.4 });
  else scrollTo(0, dest === 0 ? 0 : dest.getBoundingClientRect().top + scrollY + off);
}));

const stFilm = ScrollTrigger.create({
  trigger: film, start: 'top top', end: 'bottom bottom',
  onUpdate: s => { prog = s.progress; },
});
gsap.ticker.add(rendi);

/* ---------- sezioni ---------- */
const sezioni = $$('.sezione');
if (SALTO !== null || RIDOTTO || !('IntersectionObserver' in window)) {
  sezioni.forEach(s => s.classList.add('visibile'));
} else {
  const osserva = new IntersectionObserver(voci => voci.forEach(v => {
    if (v.isIntersecting) { v.target.classList.add('visibile'); osserva.unobserve(v.target); }
  }), { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
  sezioni.forEach(s => osserva.observe(s));
}

/* ---------- orari: aperto adesso? ---------- */
(function orari() {
  const parti = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Rome', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date()).map(x => [x.type, x.value]));
  const g = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[parti.weekday];
  const min = (+parti.hour % 24) * 60 + +parti.minute;
  const fasce = d => d === 0 ? [[480, 720]] : [[480, 780], [960, 1200]];
  const hh = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const riga = $(`.orari tr[data-giorno="${g}"]`); if (riga) riga.classList.add('oggi');
  const stato = $('[data-stato]');
  const ora = fasce(g).find(([a, b]) => min >= a && min < b);
  if (ora) { stato.textContent = `Aperto adesso · chiude alle ${hh(ora[1])}`; stato.classList.add('aperto'); return; }
  const dopo = fasce(g).find(([a]) => min < a);
  if (dopo) { stato.textContent = `Chiuso adesso · riapre alle ${hh(dopo[0])}`; return; }
  const dom = (g + 1) % 7;
  stato.textContent = `Chiuso adesso · riapre ${dom === 0 ? 'domenica' : 'domani'} alle ${hh(fasce(dom)[0][0])}`;
})();

/* ---------- ridimensionamento ---------- */
let attesa;
addEventListener('resize', () => { clearTimeout(attesa); attesa = setTimeout(() => { misura(); ScrollTrigger.refresh(); }, 150); });

/* ---------- contratto di verifica ---------- */
(document.fonts ? document.fonts.ready : Promise.resolve()).then(async () => {
  ScrollTrigger.refresh();
  if (SALTO !== null) { scrollTo(0, Number(SALTO) || 0); ScrollTrigger.update(); prog = stFilm.progress; }
  const i = Math.min(N - 1, Math.round(Math.min(prog, FINE_FILM) / FINE_FILM * (N - 1)));
  const im = prog >= FINE_ZOOM ? giallo : carica(i);
  if (!im.complete) await new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); });
  ultimo = ''; rendi();
  requestAnimationFrame(() => requestAnimationFrame(() => { window.__ready = true; }));
});
})();
