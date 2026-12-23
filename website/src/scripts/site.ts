const root = document.documentElement;
root.classList.add('js');

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));
const $ = <T extends Element>(selector: string, from: ParentNode = document) => from.querySelector<T>(selector);
const $$ = <T extends Element>(selector: string, from: ParentNode = document) => [...from.querySelectorAll<T>(selector)];

/* One scroll loop drives everything that follows the page */
const onFrame: Array<() => void> = [];
let queued = false;
function requestFrame() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    onFrame.forEach((run) => run());
  });
}
addEventListener('scroll', requestFrame, { passive: true });
addEventListener('resize', requestFrame);

/** 0 when the element's top reaches `start` of the viewport, 1 when its bottom reaches `end`. */
function progress(el: Element, start: number, end: number) {
  const box = el.getBoundingClientRect();
  const from = innerHeight * start;
  const to = innerHeight * end - box.height;
  return clamp((from - box.top) / (from - to));
}

/* Reveals */
const seen = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      seen.unobserve(entry.target);
    }
  },
  { rootMargin: '12% 0px -6% 0px', threshold: 0.01 },
);
$$('[data-stretch], [data-rise], [data-in]').forEach((el) => seen.observe(el));

/* Navigation */
const header = $<HTMLElement>('.nav');
if (header) {
  onFrame.push(() => header.classList.toggle('scrolled', scrollY > 40));

  const links = $<HTMLElement>('.links', header);
  const marker = $<HTMLElement>('.marker', header);
  if (links && marker) {
    const show = (link: HTMLElement) => {
      marker.style.width = `${link.offsetWidth}px`;
      marker.style.translate = `${link.offsetLeft}px 0`;
      marker.style.opacity = '1';
    };
    $$<HTMLElement>('a', links).forEach((link) => {
      link.addEventListener('pointerenter', () => show(link));
      link.addEventListener('focus', () => show(link));
    });
    links.addEventListener('pointerleave', () => (marker.style.opacity = '0'));
    links.addEventListener('focusout', () => (marker.style.opacity = '0'));
  }

  const menu = $<HTMLDialogElement>('#menu');
  $('.menu-open', header)?.addEventListener('click', () => menu?.showModal());
  $$('a, .menu-close', menu ?? document.createElement('div')).forEach((el) =>
    el.addEventListener('click', () => menu?.close()),
  );
}

/* Hero depth on pointer move */
const hero = $<HTMLElement>('.hero');
if (hero && !reduced && matchMedia('(hover: hover)').matches) {
  hero.addEventListener('pointermove', (event) => {
    hero.style.setProperty('--mx', String(event.clientX / innerWidth - 0.5));
    hero.style.setProperty('--my', String(event.clientY / innerHeight - 0.5));
  });
}

/* Category panels */
const panels = $$<HTMLElement>('.panel');
function openPanel(active: HTMLElement) {
  panels.forEach((panel) => {
    const on = panel === active;
    panel.classList.toggle('active', on);
    $('button', panel)?.setAttribute('aria-expanded', String(on));
  });
}
panels.forEach((panel) => {
  panel.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') openPanel(panel);
  });
  $('button', panel)?.addEventListener('click', () => openPanel(panel));
  $('button', panel)?.addEventListener('focus', (event) => {
    if ((event.target as HTMLElement).matches(':focus-visible')) openPanel(panel);
  });
});

/* Walkthrough: scroll position picks the step on desktop; taps pick it on phones */
const how = $<HTMLElement>('.how');
if (how) {
  const steps = $$<HTMLElement>('.step', how);
  let current = -1;
  const setStep = (next: number) => {
    if (next === current) return;
    current = next;
    how.dataset.step = String(next + 1);
    steps.forEach((step, i) => {
      step.classList.toggle('active', i === next);
      const button = $('button', step);
      if (i === next) button?.setAttribute('aria-current', 'step');
      else button?.removeAttribute('aria-current');
    });
  };
  const update = () => {
    if (matchMedia('(max-width: 899px)').matches) return;
    const p = progress(how, 0, 1);
    const next = Math.min(steps.length - 1, Math.floor(p * steps.length));
    how.style.setProperty('--p', p.toFixed(3));
    setStep(next);
  };
  onFrame.push(update);
  steps.forEach((step, i) => {
    $('button', step)?.addEventListener('click', () => {
      if (matchMedia('(max-width: 899px)').matches) {
        setStep(i);
        return;
      }
      const travel = how.offsetHeight - innerHeight;
      const top = how.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + travel * ((i + 0.5) / steps.length) });
    });
  });
}

/* The sentence that slides sideways with the scroll */
const reel = $<HTMLElement>('.reel');
const track = $<HTMLElement>('.track');
if (reel && track && !reduced) {
  onFrame.push(() => {
    const p = progress(reel, 1, 0);
    track.style.translate = `${-p * (track.scrollWidth - innerWidth * 0.75) + innerWidth * 0.12}px 0`;
  });
}

/* Trust statement lights up word by word */
const pledge = $<HTMLElement>('.pledge');
if (pledge && !reduced) {
  const words = (pledge.textContent ?? '').trim().split(/\s+/);
  pledge.replaceChildren(
    ...words.flatMap((word) => {
      const span = document.createElement('span');
      span.textContent = word;
      return [span, ' '];
    }),
  );
  const spans = $$<HTMLElement>('span', pledge);
  onFrame.push(() => {
    const mobile = matchMedia('(max-width: 899px)').matches;
    const lit = progress(pledge, mobile ? 0.98 : 0.85, mobile ? 0.25 : 0.6) * spans.length;
    spans.forEach((span, i) => span.classList.toggle('lit', i < lit));
  });
}

/* The cord: one path through every [data-cord] marker, ending in a plug that meets the socket */
const cord = $<SVGSVGElement>('.cord');
const get = $<HTMLElement>('.get');
if (cord && get) {
  const main = $<HTMLElement>('main')!;
  const wires = $$<SVGPathElement>('path[data-wire]', cord);
  const wire = wires[0]!;
  const tip = $<SVGGElement>('.tip', cord)!;
  const socket = $<HTMLElement>('.socket', get)!;
  let total = 0;
  let drawn = 0;
  let running = false;

  const measure = () => {
    const origin = main.getBoundingClientRect();
    const points = $$('[data-cord]').map((el) => {
      const box = el.getBoundingClientRect();
      return { x: box.left - origin.left, y: box.top - origin.top };
    });
    let d = '';
    points.forEach((point, i) => {
      const last = points[i - 1];
      if (!last) d = `M${point.x} ${point.y}`;
      else {
        const pull = (point.y - last.y) * (innerWidth < 900 ? 0.22 : 0.55);
        d += `C${last.x} ${last.y + pull} ${point.x} ${point.y - pull} ${point.x} ${point.y}`;
      }
    });
    wires.forEach((path) => path.setAttribute('d', d));
    total = wire.getTotalLength();

    const area = get.getBoundingClientRect();
    const box = socket.getBoundingClientRect();
    get.style.setProperty('--sx', `${box.left - area.left + box.width / 2}px`);
    get.style.setProperty('--sy', `${box.top - area.top}px`);
    kick();
  };

  /* The path only ever travels down, so page height maps to one length */
  const lengthAt = (y: number) => {
    let low = 0;
    let high = total;
    for (let i = 0; i < 14; i++) {
      const mid = (low + high) / 2;
      if (wire.getPointAtLength(mid).y < y) low = mid;
      else high = mid;
    }
    return high;
  };

  const draw = () => {
    const target = reduced ? total : lengthAt(innerHeight * 0.68 - main.getBoundingClientRect().top);
    drawn += (target - drawn) * (reduced ? 1 : 0.12);
    if (Math.abs(target - drawn) < 0.6) drawn = target;

    wires.forEach((path) => {
      path.style.strokeDasharray = `${drawn} ${total + 100}`;
    });
    const end = wire.getPointAtLength(drawn);
    const before = wire.getPointAtLength(Math.max(0, drawn - 6));
    const angle = drawn < 8 ? 0 : (Math.atan2(end.y - before.y, end.x - before.x) * 180) / Math.PI - 90;
    const small = innerWidth < 900 ? 0.5 : 0.8;
    const scale = small + (2 - small) * clamp(1 - (total - drawn) / 420);
    tip.setAttribute('transform', `translate(${end.x} ${end.y}) rotate(${angle}) scale(${scale})`);

    const live = drawn >= total - 3;
    get.classList.toggle('off', !live);
    cord.classList.toggle('live', live);
    running = drawn !== target;
    if (running) requestAnimationFrame(draw);
  };
  const kick = () => {
    if (running) return;
    running = true;
    requestAnimationFrame(draw);
  };

  let timer = 0;
  new ResizeObserver(() => {
    clearTimeout(timer);
    timer = window.setTimeout(measure, 80);
  }).observe(main);
  onFrame.push(kick);
  measure();
  document.fonts.ready.then(measure);
}

requestFrame();
