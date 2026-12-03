import { riduciMovimento } from './conta';

/** Increspatura (ripple) nel punto in cui si tocca un pulsante `.btn`. */
export function ripple(e: PointerEvent) {
  const btn = (e.target as Element | null)?.closest?.('.btn:not(:disabled)') as HTMLElement | null;
  if (!btn || riduciMovimento()) return;
  const r = btn.getBoundingClientRect();
  const d = Math.max(r.width, r.height) * 2.2;
  const s = document.createElement('span');
  s.className = 'ripple';
  s.style.width = s.style.height = `${d}px`;
  s.style.left = `${e.clientX - r.left - d / 2}px`;
  s.style.top = `${e.clientY - r.top - d / 2}px`;
  btn.appendChild(s);
  s.addEventListener('animationend', () => s.remove(), { once: true });
}

/** Schizzi di gocce d'olio che partono da un elemento (es. il pulsante "Registra"). */
export function schizzi(el: Element | null | undefined, n = 16) {
  if (!el || riduciMovimento()) return;
  const r = el.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const g = document.createElement('i');
    g.className = 'schizzo';
    const size = 6 + Math.random() * 8;
    g.style.width = g.style.height = `${size}px`;
    g.style.left = `${x + (Math.random() - 0.5) * r.width * 0.6}px`;
    g.style.top = `${y}px`;
    document.body.appendChild(g);

    // verso l'alto a ventaglio, poi ricade per gravità
    const ang = Math.PI + Math.random() * Math.PI;
    const dist = 60 + Math.random() * 110;
    const dx = Math.cos(ang) * dist;
    const dy = Math.sin(ang) * dist;
    g.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx * 0.7}px), calc(-50% + ${dy}px)) scale(1)`, opacity: 1, offset: 0.45 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 90}px)) scale(0.5)`, opacity: 0 },
      ],
      { duration: 750 + Math.random() * 450, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
    ).onfinish = () => g.remove();
  }
}
