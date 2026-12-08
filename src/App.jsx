import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Header, HeaderName, HeaderGlobalBar, HeaderGlobalAction, SkipToContent, Grid, Column, Button, Tag, Toggletip, ToggletipButton, ToggletipContent,
  ContentSwitcher, Switch, ProgressBar, ProgressIndicator, ProgressStep, Tile, Link, Toggle, ComposedModal, ModalHeader, ModalBody, ModalFooter, TextInput, ToastNotification,
  Table, TableHead, TableRow, TableHeader, TableBody, TableCell, InlineLoading
} from '@carbon/react';
import { ArrowRight, Launch, Share, Copy, Information, WarningAltFilled, ErrorFilled, CheckmarkFilled, Reset, Light, Asleep } from '@carbon/icons-react';
import { SCENES, DEMO_URL, CASE_STUDIES, LEGEND, TITLE } from './content.js';
import Stage, { blockPosition } from './components/Stage.jsx';
import SupplyChain from './components/SupplyChain.jsx';
import TitleField from './components/TitleField.jsx';

const STATUS_ICON = { warning: WarningAltFilled, error: ErrorFilled, success: CheckmarkFilled };
const byId = id => SCENES.find(s => s.id === id);

const HEADER = 48;
const DWELL_MS = 8000, REVEAL_MS = 3000;   // trade-off: hint after this long in the scene; open the third tab this long after the hint

// Scroll-linked motion runs as scroll-driven CSS animations where the browser supports them (Safari 26+, Chrome,
// Edge): the browser moves them in step with its own scrolling, so they can't lag a frame behind and shake. The
// curves are worked out in JavaScript only when the layout changes, written as keyframes over pixel scroll ranges.
// Browsers without them fall back to updating the same curves from a scroll listener.
const SCROLL_FX = typeof CSS !== 'undefined' && CSS.supports('animation-timeline: scroll()') && CSS.supports('animation-range: 0px 1px');
const setFx = (id, css) => {
  let el = document.getElementById(id);
  if (!el) { el = Object.assign(document.createElement('style'), { id }); document.head.appendChild(el); }
  el.textContent = css;
};
// Keyframes sampled from a function of progress (0 → 1); between samples the browser interpolates linearly.
const keyframes = (name, steps, at) =>
  `@keyframes ${name} { ${Array.from({ length: steps + 1 }, (_, k) => `${(k / steps * 100).toFixed(3)}% { ${at(k / steps)} }`).join(' ')} }`;
const scrollAnim = (selector, name, from, to, fill = 'both') =>
  `${selector} { animation: ${name} auto linear ${fill}; animation-timeline: scroll(root); animation-range: ${from.toFixed(1)}px ${to.toFixed(1)}px; }`;

export default function App() {
  const [active, setActive] = useState(SCENES[0].id);
  // Wide screens show one pinned stage beside the story; narrower ones show a stage inside each scene. Only the set
  // in use is built: the hidden set used to keep running its animation loops (and doubled the page's SVG).
  const WIDE = '(min-width: 66rem)';
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const mq = window.matchMedia(WIDE), on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  // Day mode swaps the page to Carbon's white theme (the cds--white zone class on body); the choice is remembered.
  const [day, setDay] = useState(() => { try { return localStorage.getItem('theme') === 'day'; } catch { return false; } });
  useEffect(() => {
    document.body.classList.toggle('cds--white', day);
    try { localStorage.setItem('theme', day ? 'day' : 'night'); } catch { /* storage unavailable */ }
  }, [day]);
  const [option, setOption] = useState('safe');
  // The trade-off holds back its third option, Turbonomic's: a dashed "?" slot waits beside the first two tabs. Once
  // both have been tried (or after DWELL_MS in the scene), "There's a third option." fades in and the slot pulses;
  // REVEAL_MS later, or as soon as it's clicked, the slot opens into "Use Turbonomic" and selects it. Scrolling on
  // past the scene reveals it too, so it's never missed. It all resets once the scene is left upward, off screen.
  const [tried, setTried] = useState(() => new Set(['safe']));
  const [hint, setHint] = useState(false);
  const [third, setThird] = useState(false);
  const pickOption = name => { setOption(name); setTried(t => new Set(t).add(name)); };
  const revealThird = (select = true) => { setHint(true); setThird(true); if (select) setOption('balance'); };
  // Results: the customer whose result the stage illustrates, and a count per customer of how many times it has been
  // picked, so picking one replays only its own figures' count-up.
  const [customer, setCustomer] = useState(byId('results').customers[0].name);
  const [replays, setReplays] = useState({});
  const pickCustomer = name => { setCustomer(name); setReplays(r => ({ ...r, [name]: (r[name] || 0) + 1 })); };
  const [actions, setActions] = useState(byId('automation').actions);
  const [automate, setAutomate] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [toast, setToast] = useState(false);
  const [revealed, setRevealed] = useState(() => new Set([SCENES[0].id]));
  const refs = useRef({});
  const timers = useRef([]);
  const activeIdx = SCENES.findIndex(s => s.id === active);
  // Which way the progress marker last travelled, so its leading edge can move first.
  const lastIdx = useRef(activeIdx);
  const [markerDir, setMarkerDir] = useState('down');
  useEffect(() => {
    if (activeIdx !== lastIdx.current) setMarkerDir(activeIdx > lastIdx.current ? 'down' : 'up');
    lastIdx.current = activeIdx;
  }, [activeIdx]);

  // The scene crossing the middle of the viewport drives the stage.
  useEffect(() => {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) setActive(e.target.dataset.scene); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    // A scene's copy builds in once its top passes 65% of the viewport, and resets once it is fully off screen.
    const reveal = new IntersectionObserver(entries => {
      setRevealed(prev => {
        const next = new Set(prev);
        entries.forEach(e => (e.isIntersecting ? next.add(e.target.dataset.scene) : next.delete(e.target.dataset.scene)));
        return next;
      });
    }, { rootMargin: '0px 0px -35% 0px' });
    Object.values(refs.current).forEach(el => { if (el) { io.observe(el); reveal.observe(el); } });
    return () => { io.disconnect(); reveal.disconnect(); };
  }, []);

  // Each scene's copy pins while you scroll through its buffer. A panel marked .scene__fit (the supply chain) first
  // shrinks, down to FIT_MIN, so its scene fits the window and keeps its buffer. If a scene still can't fit (a very
  // short window), it's marked data-tall and scrolls normally instead, so nothing is pinned off screen.
  useEffect(() => {
    const FIT_MIN = 0.6;
    const sections = () => Object.values(refs.current).filter(Boolean);
    const measure = () => sections().forEach(sec => {
      const pin = sec.querySelector('.scene__pin');
      if (!pin) return;
      const avail = window.innerHeight - HEADER;
      const fit = sec.querySelector('.scene__fit');
      if (fit) {
        const z = parseFloat(fit.style.zoom) || 1;
        const shown = fit.getBoundingClientRect().height, natural = shown / z;
        const pinned = window.matchMedia('(min-width: 66rem)').matches;   // Carbon lg: the copy only pins from here up
        const want = pinned ? Math.min(1, Math.max(FIT_MIN, (avail - (pin.offsetHeight - shown)) / natural)) : 1;
        if (Math.abs(want - z) > 0.005) fit.style.zoom = want === 1 ? '' : want.toFixed(3);
      }
      sec.dataset.tall = String(pin.offsetHeight > avail + 1);
    });
    const ro = new ResizeObserver(measure);
    sections().forEach(sec => sec.querySelectorAll('.scene__pin, .scene__inner').forEach(el => ro.observe(el)));
    window.addEventListener('resize', measure);
    measure();
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
  }, []);

  function clearTimers() { timers.current.forEach(clearTimeout); timers.current = []; }
  useEffect(() => clearTimers, []);

  // Once the Automation scene is fully off screen, undo its actions so the demo is fresh on the way back:
  // the red and yellow blocks return and the Execute buttons reappear.
  const automationShown = revealed.has('automation');
  const resetAutomation = () => {
    clearTimers();
    setActions(byId('automation').actions);
    setAutomate(false);
  };
  useEffect(() => {
    if (!automationShown) resetAutomation();
  }, [automationShown]);
  const tradeIdx = SCENES.findIndex(s => s.id === 'trade-off');
  const tradeShown = revealed.has('trade-off');
  useEffect(() => {
    if (tradeShown || activeIdx > tradeIdx) return;
    setTried(new Set(['safe'])); setHint(false); setThird(false); setOption('safe');
  }, [tradeShown, activeIdx > tradeIdx]);
  useEffect(() => { if (activeIdx > tradeIdx && !third) revealThird(false); }, [activeIdx > tradeIdx]);
  useEffect(() => { if (tried.has('safe') && tried.has('cut')) setHint(true); }, [tried]);
  useEffect(() => {
    if (!tradeShown || hint) return undefined;
    const t = setTimeout(() => setHint(true), DWELL_MS);
    return () => clearTimeout(t);
  }, [tradeShown, hint]);
  useEffect(() => {
    if (!hint || third) return undefined;
    const t = setTimeout(() => revealThird(active === 'trade-off'), REVEAL_MS);
    return () => clearTimeout(t);
  }, [hint, third, active]);

  // The reset button is live once anything has changed from the starting state.
  const automationTouched = automate || actions.some((a, n) => a.done !== byId('automation').actions[n].done || a.running);

  const ctx = { option, actions, customer };
  // On wide screens the quote sits just under the blocks in Automation, centered on them. The blocks' drawn
  // extent depends on the stage's zoom and the window, so it's measured, and followed each frame while the stage
  // settles into place (about a second) so the quote arrives with it.
  // The quote is kept to two lines: set in its full size where that fits the stage, stepped down a pixel at a time
  // where it doesn't, then the box is shrunk to its longest line so the quote and credit share one left edge.
  const stageRef = useRef(null), quoteRef = useRef(null);
  useEffect(() => {
    if (active !== 'automation') return;
    const fit = () => {
      const stage = stageRef.current, quote = quoteRef.current;
      const text = quote?.querySelector('blockquote');
      if (!stage || !text) return;
      // measured at the stage's left edge, so the full stage width is available to wrap in
      quote.style.width = ''; quote.style.left = '0px'; text.style.fontSize = ''; text.style.lineHeight = '';
      const range = document.createRange(); range.selectNodeContents(text);
      const lines = () => new Set([...range.getClientRects()].map(r => Math.round(r.top))).size;
      let size = parseFloat(getComputedStyle(text).fontSize);
      while (lines() > 2 && size > 18) { size -= 1; text.style.fontSize = size + 'px'; text.style.lineHeight = '1.3'; }
      quote.style.width = Math.ceil(Math.max(...[...range.getClientRects()].map(r => r.right)) - text.getBoundingClientRect().left) + 1 + 'px';
    };
    const place = () => {
      const stage = stageRef.current, quote = quoteRef.current;
      const art = stage?.querySelector('.stage__svg .stage__root');
      if (!art || !quote) return;
      const s = stage.getBoundingClientRect(), a = art.getBoundingClientRect();
      const gap = 24, room = s.height - quote.offsetHeight - 16;
      quote.style.top = Math.min(room, a.bottom - s.top + gap) + 'px';
      quote.style.left = a.left + a.width / 2 - s.left + 'px';
      quote.style.bottom = 'auto';
    };
    const resize = () => { fit(); place(); };
    let raf; const t0 = performance.now();
    const follow = now => { place(); if (now - t0 < 1400) raf = requestAnimationFrame(follow); };
    fit();
    raf = requestAnimationFrame(follow);
    window.addEventListener('resize', resize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [active, wide]);

  // The color key sits just above the blocks (their drawn top varies by scene and window), following them each frame
  // while the stage morphs so the two move together. The scan plane is left out: it starts far above the stack.
  const legendRef = useRef(null);
  useEffect(() => {
    if (!wide || !LEGEND.scenes.includes(active)) return undefined;
    const place = () => {
      const stage = stageRef.current, legend = legendRef.current;
      if (!stage || !legend) return;
      const parts = stage.querySelectorAll('.stage__svg .block, .stage__svg .stage__plate');
      let top = Infinity;
      parts.forEach(el => { const r = el.getBoundingClientRect(); if (r.height > 2) top = Math.min(top, r.top); });
      if (top === Infinity) return;
      const s = stage.getBoundingClientRect();
      legend.style.top = Math.max(16, top - s.top - 32 - legend.offsetHeight) + 'px';
    };
    let raf; const t0 = performance.now();
    const follow = now => { place(); if (now - t0 < 1600) raf = requestAnimationFrame(follow); };
    raf = requestAnimationFrame(follow);
    window.addEventListener('resize', place);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', place); };
  }, [active, wide, option]);   // the trade-off options stack the blocks to different heights

  // Jumps to a scene (a progress dot, "See how it works") glide rather than snap: an eased scroll whose length grows
  // with the distance (about 1s for the next scene, up to 2.4s across the whole story). Any wheel, touch or key input
  // hands control back at once.
  const glide = useRef(null);
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // A scene's resting scroll position from layout alone, so the eased transition's offset (below) can't skew it.
  const docTop = el => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
  const sceneTop = el => docTop(el) - parseFloat(getComputedStyle(el).scrollMarginTop || 0);
  const scrollTo = id => {
    const el = refs.current[id]; if (!el) return;
    const root = document.documentElement, target = sceneTop(el);
    glide.current?.();
    if (reduced()) { window.scrollTo(0, target); return; }
    const from = window.scrollY, dist = target - from;
    const dur = Math.min(2400, 900 + Math.abs(dist) / window.innerHeight * 180);
    const ease = t => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);   // ease in-out, gentle start and landing
    let raf, t0;
    const stop = () => { cancelAnimationFrame(raf); root.style.scrollBehavior = '';
      ['wheel', 'touchstart', 'keydown'].forEach(e => window.removeEventListener(e, stop)); glide.current = null; };
    const step = now => {
      t0 ??= now; const t = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, from + dist * ease(t));
      if (t < 1) raf = requestAnimationFrame(step); else stop();
    };
    root.style.scrollBehavior = 'auto';   // the page's CSS smooth scrolling would fight the per-frame steps
    ['wheel', 'touchstart', 'keydown'].forEach(e => window.addEventListener(e, stop, { passive: true }));
    glide.current = stop;
    raf = requestAnimationFrame(step);
  };

  // Scene changes you scroll through (wide screens, where each scene holds in place for a buffer of scrolling).
  // Within a buffer nothing changes. In the gap between two scenes the copy follows your scroll on an eased curve
  // instead of one-for-one: it eases off from rest, moves fastest mid-way, and slows into the next scene's rest,
  // a bell-shaped speed that you drive. Stop scrolling and it stops; scroll back and it runs backwards.
  //
  // How: each scene's copy block is fixed on screen, and a scroll-driven animation is the only thing that moves it:
  // up from just below the window as the scene arrives, still through its buffer, out the top as it leaves. Nothing
  // underneath is scrolling natively at the same time, so even if a browser works out the animation a beat behind a
  // fast swipe, the copy can't shake: there is no second motion for it to fight. The sections keep their full height,
  // so the page scrolls the same distance and every resting point, dot and link lands where it did.
  // Browsers without scroll-driven animations, and windows too short to pin a scene, keep native scrolling with the
  // same curve applied as a nudge from a scroll listener.
  useEffect(() => {
    const column = document.querySelector('.story__copy');
    if (!wide || !column) return undefined;
    // Ease in-out of power CURVE: speed rises and falls like a bell, peaking at CURVE times plain scrolling mid-way.
    // Higher is stronger (slower near the scenes, faster between them); 3 is cubic.
    const CURVE = 3;
    const ease = u => (u < 0.5 ? Math.pow(2 * u, CURVE) / 2 : 1 - Math.pow(2 - 2 * u, CURVE) / 2);
    const movers = id => refs.current[id]?.querySelectorAll(':scope > .scene__pin > *') || [];
    const sections = () => SCENES.map(sc => refs.current[sc.id]).filter(Boolean);
    let gaps = [], rests = [], raf = 0, fixed = false;
    const measure = () => {
      const vh = window.innerHeight, secs = sections();
      // Where each scene rests (its top meets the header) and where its buffer ends (its bottom meets the window's).
      rests = secs.map(sec => ({ id: sec.dataset.scene, start: sceneTop(sec), end: docTop(sec) + sec.offsetHeight - vh }));
      gaps = rests.slice(0, -1).map((r, k) => ({ k, from: r.end, to: rests[k + 1].start })).filter(g => g.to - g.from > 4);
    };
    const write = () => {
      const secs = sections();
      fixed = SCROLL_FX && !reduced() && gaps.length > 0 && secs.every(sec => sec.dataset.tall !== 'true');
      column.classList.toggle('is-fixed-copy', fixed);
      if (!fixed) { setFx('fx-gaps', ''); return; }
      // The fixed copy blocks sit exactly where the column's text would be.
      const box = secs[0].getBoundingClientRect();
      column.style.setProperty('--copy-left', box.left + 'px');
      column.style.setProperty('--copy-width', box.width + 'px');
      const css = rests.map((r, k) => {
        // Breakpoints (scroll position → offset from the resting spot), with the eased gaps sampled in between.
        const pts = [];
        const curve = (from, to, startOff, endOff) => {
          for (let i = 0; i <= 48; i++) { const u = i / 48; pts.push([from + (to - from) * u, startOff + (endOff - startOff) * ease(u)]); }
        };
        const gapIn = gaps.find(g => g.k === k - 1), gapOut = gaps.find(g => g.k === k);
        if (k === 0) pts.push([0, r.start], [r.start, 0]);              // arrives with the title's own scroll, one-for-one
        else if (gapIn) curve(gapIn.from, gapIn.to, gapIn.to - gapIn.from, 0);
        pts.push([r.start, 0]);
        if (gapOut) { pts.push([r.end, 0]); curve(gapOut.from, gapOut.to, 0, -(gapOut.to - gapOut.from)); }
        const a = pts[0][0], b = pts.at(-1)[0], span = Math.max(1, b - a);
        const frames = pts.map(([y, off]) => `${((y - a) / span * 100).toFixed(4)}% { translate: 0 ${off.toFixed(2)}px; }`);
        return `@keyframes fx-copy-${k} { ${frames.join(' ')} }\n` +
          `#${r.id} > .scene__pin { animation: fx-copy-${k} auto linear both; animation-timeline: scroll(root); animation-range: ${a.toFixed(1)}px ${b.toFixed(1)}px; }`;
      });
      setFx('fx-gaps', css.join('\n'));
    };
    // Fallback: native scrolling, with the curve applied to the two scenes either side of a gap from a scroll listener.
    let nudged = [];
    const paint = () => {
      raf = 0;
      nudged.forEach(el => { el.style.translate = ''; }); nudged = [];
      if (fixed || reduced()) return;
      const y = window.scrollY, gap = gaps.find(({ from, to }) => y > from && y < to);
      if (!gap) return;
      const L = gap.to - gap.from, u = (y - gap.from) / L, v = `0 ${((u - ease(u)) * L).toFixed(2)}px`;
      nudged = [...movers(SCENES[gap.k].id), ...movers(SCENES[gap.k + 1].id)];
      nudged.forEach(el => { el.style.translate = v; });
    };
    const queue = () => { if (!fixed && !raf) raf = requestAnimationFrame(paint); };
    const refresh = () => { measure(); write(); paint(); };
    refresh();
    const ro = new ResizeObserver(refresh);
    sections().forEach(el => ro.observe(el));
    ro.observe(column);
    // A fixed copy block doesn't scroll into view when something inside it takes keyboard focus, so bring its
    // scene to rest instead (only if it isn't already showing).
    const onFocus = e => {
      if (!fixed) return;
      const sec = e.target.closest?.('section.scene'), r = sec && rests.find(x => x.id === sec.dataset.scene);
      if (r && (window.scrollY < r.start - 1 || window.scrollY > r.end + 1)) window.scrollTo({ top: r.start, behavior: 'instant' });
    };
    column.addEventListener('focusin', onFocus);
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', refresh);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); setFx('fx-gaps', '');
      column.classList.remove('is-fixed-copy');
      nudged.forEach(el => { el.style.translate = ''; });
      column.removeEventListener('focusin', onFocus);
      window.removeEventListener('scroll', queue); window.removeEventListener('resize', refresh);
    };
  }, [wide]);

  // Title screen: the big wordmark glides and shrinks into the header's top-left corner as you scroll down to the
  // first scene, and locks into place exactly over the header's own "IBM Turbonomic". At that moment the header's name
  // takes over (same place, same size, so the handover can't be seen) and stays shown from then on; scrolling back up
  // keeps it pinned there until you reach the very top. The wordmark is
  // fixed (a spacer holds its place) and its path depends only on scroll progress: its left edge travels a straight
  // line to the header name's left edge, setting off at about the speed of the scroll and slowing heavily as it settles; its
  // size shrinks by the same ratio for every bit of scroll.
  const titleRef = useRef(null), titleSubRef = useRef(null), cueRef = useRef(null), spacerRef = useRef(null), titleEyebrowRef = useRef(null);
  const [onTitle, setOnTitle] = useState(true);
  const [fieldOn, setFieldOn] = useState(true);   // the blocks field animates only while it's visible (it has faded out by p = 0.625)
  useLayoutEffect(() => {
    const mark = titleRef.current, sub = titleSubRef.current, cue = cueRef.current, spacer = spacerRef.current;
    const name = document.querySelector('.cds--header__name');
    if (!mark || !name || !spacer) return undefined;
    const settle = t => 1 - Math.pow(1 - t, 3);   // ease-out cubic: a heavy settle, most of the last stretch spent slowing to a stop
    const clamp01 = v => Math.min(1, Math.max(0, v));
    let geo = null, raf = 0;
    const measure = () => {
      // The spacer is where the wordmark sits at the top of the page; the header text is where it ends up.
      const r = spacer.getBoundingClientRect(), top = r.top + window.scrollY;
      const range = document.createRange(); range.selectNodeContents(name);
      const t = range.getBoundingClientRect(), ns = getComputedStyle(name);
      // The header may still be sliding in on load; measure where it will rest, not where it is mid-slide.
      const header = name.closest('.cds--header'), slide = header ? new DOMMatrix(getComputedStyle(header).transform).m42 : 0;
      const fs = parseFloat(getComputedStyle(mark).fontSize), nfs = parseFloat(ns.fontSize);
      mark.style.letterSpacing = (parseFloat(ns.letterSpacing) || 0) / nfs + 'em';   // same spacing once scaled down
      mark.style.left = r.left + 'px';
      mark.style.top = top + 'px';
      const subTop = sub ? sub.getBoundingClientRect().top + window.scrollY : Infinity;
      geo = { x: r.left, cy: top + r.height / 2, tx: t.left, tcy: t.top - slide + t.height / 2, scale: nfs / fs, subTop, halfH: r.height / 2,
        dist: Math.max(300, mark.closest('.title').offsetHeight * 1.25) };   // a little past the first scene's arrival, for a long, slow landing
    };
    // Everything at scroll progress p (0 = top of the page, 1 = landed on the header's name).
    const at = p => {
      const w = settle(p), s = Math.pow(geo.scale, w);
      // The subtitle fades as you scroll, and faster still if it comes within 32px of the wordmark, so they never touch.
      const markBottom = geo.cy + (geo.tcy - geo.cy) * w + geo.halfH * s;
      return {
        transform: `translate(${((geo.tx - geo.x) * w).toFixed(2)}px, ${((geo.tcy - geo.cy) * w).toFixed(2)}px) scale(${s.toFixed(5)})`,
        landed: p >= 1,
        fade: Math.min(clamp01(1 - p * 4), clamp01((geo.subTop - p * geo.dist - markBottom) / 32))
      };
    };
    // Self-check: once you've scrolled a little, confirm the browser is really applying the wordmark's scroll
    // animation (its size should be shrinking). If not, drop the animations and drive everything from here instead.
    let viaCss = SCROLL_FX, checked = false;
    // Pinned: once the wordmark has landed, scrolling back up leaves it in the header instead of gliding it back out.
    // It's only released at the very top of the page, where the big title rises back into place (the same masked word
    // reveal as on load) while the header's name fades; scrolling down from there glides it in again.
    let lastY = window.scrollY, landed = false, pinned = false, backTimer = 0;
    const setPinned = on => {
      if (on === pinned) return;
      pinned = on;
      mark.classList.toggle('is-pinned', on);
      if (!on) {
        mark.classList.remove('is-back'); void mark.offsetWidth; mark.classList.add('is-back');   // restart the reveal
        name.classList.add('is-handing-back');
        clearTimeout(backTimer); backTimer = setTimeout(() => name.classList.remove('is-handing-back'), 600);
      }
    };
    const write = () => {
      if (!viaCss || !geo) return;
      [mark, sub, cue, name].forEach(el => el && (el.style.transform = el.style.opacity = ''));
      // The wordmark fades in the last sliver of its range, where it already sits exactly on the header's name.
      setFx('fx-title', [
        keyframes('fx-title-mark', 80, p => { const v = at(p); return `transform: ${v.transform}; opacity: ${p < 1 ? 1 : 0};`; }),
        keyframes('fx-title-fade', 80, p => `opacity: ${at(p).fade.toFixed(3)};`),
        scrollAnim('.title__mark', 'fx-title-mark', 0, geo.dist),
        scrollAnim('.title__sub', 'fx-title-fade', 0, geo.dist),
        scrollAnim('.title__cue .scroll-cue__chevrons', 'fx-title-fade', 0, geo.dist),
        scrollAnim('.title__eyebrow', 'fx-title-fade', 0, geo.dist),
        keyframes('fx-title-field', 40, p => `opacity: ${clamp01(1 - p * 1.6).toFixed(3)};`),
        scrollAnim('.title__field-wrap', 'fx-title-field', 0, geo.dist)
      ].join('\n'));
    };
    const paint = () => {
      raf = 0; if (!geo) return;
      const y = window.scrollY, p = clamp01(y / geo.dist), up = y < lastY;
      lastY = y;
      if (p >= 1) landed = true;
      if (y <= 1) { landed = false; setPinned(false); }
      else if (landed && up && p < 1) setPinned(true);
      setOnTitle(p < 0.9);   // React skips the render when this hasn't changed
      setFieldOn(p < 0.63);
      // The header's own name is shown or hidden here, never by an animation, so it's there once the title has
      // landed even in a browser where the scroll animations misbehave. It appears just before the wordmark fades,
      // while the two sit exactly on top of each other, so the handover can't be seen.
      name.classList.toggle('is-covered', p < 0.98 && !pinned);
      if (viaCss && !checked && p > 0.1 && p < 0.9) {
        checked = true;
        const shown = new DOMMatrix(getComputedStyle(mark).transform).a, expected = Math.pow(geo.scale, settle(p));
        if (Math.abs(shown - expected) > 0.15) { viaCss = false; setFx('fx-title', ''); }
      }
      if (viaCss) return;
      const v = at(p);
      mark.style.transform = v.transform;
      mark.style.opacity = v.landed || pinned ? '0' : '';
      if (sub) sub.style.opacity = String(v.fade);
      if (cue) cue.style.opacity = String(v.fade);
      if (titleEyebrowRef.current) titleEyebrowRef.current.style.opacity = String(v.fade);
      const field = document.querySelector('.title__field-wrap');
      if (field) field.style.opacity = String(clamp01(1 - p * 1.6));
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(paint); };
    const refresh = () => { measure(); write(); paint(); };
    refresh();
    document.fonts?.ready.then(refresh);
    const header = name.closest('.cds--header');
    header?.addEventListener('animationend', refresh);   // re-measure once the header has finished sliding in
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', refresh);
    // A reload keeps your place (Safari restores the scroll position after the page has started), and Back can
    // restore the whole page from memory; neither reliably sends a scroll event, so check the position again then.
    window.addEventListener('load', refresh);
    window.addEventListener('pageshow', refresh);
    const late = [setTimeout(refresh, 250), setTimeout(refresh, 1000)];
    return () => {
      cancelAnimationFrame(raf); clearTimeout(backTimer); name.classList.remove('is-covered', 'is-handing-back'); mark.classList.remove('is-pinned', 'is-back'); late.forEach(clearTimeout); setFx('fx-title', '');
      header?.removeEventListener('animationend', refresh);
      window.removeEventListener('scroll', queue); window.removeEventListener('resize', refresh);
      window.removeEventListener('load', refresh); window.removeEventListener('pageshow', refresh);
    };
  }, []);

  // Executing an action shows Carbon's inline loading for a moment, then marks it done (and its block rebalances).
  const RUN_MS = 1200;
  const patch = (id, change) => setActions(a => a.map(x => (x.id === id ? { ...x, ...change } : x)));
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };
  const runAction = (id, delay = 0) => {
    later(() => patch(id, { running: true }), delay);
    later(() => patch(id, { running: false, done: true }), delay + RUN_MS);
  };
  const execute = id => runAction(id);
  // Turning automation on works through every pending action in turn, like Turbonomic running them under policy.
  // Turning it off stops the queue; anything already executing finishes.
  const onAutomate = on => {
    setAutomate(on);
    if (on) {
      actions.filter(a => !a.done && !a.running).forEach((a, n) => runAction(a.id, 300 + n * (RUN_MS + 200)));
    } else {
      clearTimers();
      setActions(a => a.map(x => (x.running ? { ...x, running: false, done: true } : x)));
    }
  };
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(window.location.href); } catch (e) { /* clipboard blocked: the field is still selectable */ }
    setShareOpen(false); setToast(true);
  };

  const stageFor = (id, withHotspots) => {
    const s = byId(id);
    const src = id === 'trade-off' ? s.options.find(o => o.name === option) : id === 'results' ? s.customers.find(c => c.name === customer) : s;
    return (
      <div className="stage__canvas">
        <Stage sceneId={id} ctx={ctx} label={src.stageLabel} render={src.render} hotspots={withHotspots && id === 'problem' ? ['0-1', '0-3'] : []} />
        {withHotspots && id === 'problem' && (
          <>
            <Hotspot pos={blockPosition('problem', 1)} text={s.tips.idle} align="top" />
            <Hotspot pos={blockPosition('problem', 3)} text={s.tips.pressure} align="top" />
          </>
        )}
      </div>
    );
  };

  return (
    <>
      <SkipToContent href="#main" />
      <Header aria-label="IBM Turbonomic">
        <HeaderName href="#top" prefix="IBM">Turbonomic</HeaderName>
        <HeaderGlobalBar>
          <HeaderGlobalAction aria-label={day ? 'Switch to night mode' : 'Switch to day mode'} tooltipAlignment="end"
            isActive={false} onClick={() => setDay(d => !d)}>
            {day ? <Asleep size={20} /> : <Light size={20} />}
          </HeaderGlobalAction>
        </HeaderGlobalBar>
      </Header>

      <nav className={'progress progress--' + markerDir + (onTitle ? ' is-waiting' : '')} aria-label="Story progress" style={{ '--k': activeIdx }}>
        <span className="progress__marker" aria-hidden="true" />
        {SCENES.map((s, k) => (
          <button key={s.id} type="button" className={'progress__step' + (active === s.id ? ' is-active' : '')}
            aria-label={`Scene ${k + 1}: ${s.eyebrow}`} aria-current={active === s.id ? 'step' : undefined} onClick={() => scrollTo(s.id)} />
        ))}
      </nav>

      <main id="main" className="story">
        <section className="title" aria-labelledby="title-h">
          <div className="title__field-wrap"><TitleField paused={!fieldOn} /></div>
          <Grid className="title__grid">
            <Column sm={4} md={8} lg={{ start: 2, end: 16 }} className="title__col">
              <p ref={titleEyebrowRef} className="title__eyebrow"><span className="title__in">{TITLE.eyebrow}</span></p>
              <div ref={spacerRef} className="title__spacer" aria-hidden="true" />
              <h1 id="title-h" ref={titleRef} className="title__mark">
                <span className="title__in"><span className="title__word title__prefix">{TITLE.prefix}</span>{'\u00a0'}<span className="title__word title__word--2">{TITLE.name}</span></span>
              </h1>
              <p ref={titleSubRef} className="title__sub"><span className="title__in">{TITLE.subtitle}</span></p>
              <button ref={cueRef} type="button" className="title__cue" aria-label="Start the story" onClick={() => scrollTo(SCENES[0].id)}>
                <span className="scroll-cue__chevrons" aria-hidden="true">{/* one svg per chevron, so each bounces on the compositor */}<svg className="scroll-cue__v" width="28" height="14" viewBox="0 0 28 14"><path d="M5 2 L14 11 L23 2" /></svg><svg className="scroll-cue__v scroll-cue__v--2" width="28" height="14" viewBox="0 0 28 14"><path d="M5 2 L14 11 L23 2" /></svg></span>
              </button>
            </Column>
          </Grid>
        </section>
        <Grid>
          <Column sm={4} md={8} lg={{ start: 2, end: 8 }} className="story__copy">
            {SCENES.map((s, k) => (
              <section key={s.id} id={s.id} data-scene={s.id} ref={el => { refs.current[s.id] = el; }}
                className={'scene' + (revealed.has(s.id) ? ' is-revealed' : '')} aria-labelledby={s.id + '-h'}>
                <div className="scene__pin">
                <div className="scene__inner">
                  <p className="scene__eyebrow">{s.eyebrow}</p>
                  <h2 id={s.id + '-h'} className="scene__headline">{s.headline}</h2>
                  {s.body && <p className="scene__body">{s.body}</p>}

                  {s.id === 'banking' && (
                    <div className="scene__actions">
                      {/* "See how it works" with two stacked chevrons that light in turn; clicking glides to the next scene. */}
                      <button type="button" className="scroll-cue" onClick={() => scrollTo(SCENES[k + 1].id)}>
                        <span className="scroll-cue__label">See how it works</span>
                        <span className="scroll-cue__chevrons" aria-hidden="true">{/* one svg per chevron, so each bounces on the compositor */}<svg className="scroll-cue__v" width="28" height="14" viewBox="0 0 28 14"><path d="M5 2 L14 11 L23 2" /></svg><svg className="scroll-cue__v scroll-cue__v--2" width="28" height="14" viewBox="0 0 28 14"><path d="M5 2 L14 11 L23 2" /></svg></span>
                      </button>
                    </div>
                  )}

                  {s.id === 'problem' && (
                    <div className="scene__tags">
                      {s.tags.map(t => <Tag key={t.label} type="gray" renderIcon={STATUS_ICON[t.status]} className={'status status--' + t.status}>{t.label}</Tag>)}
                    </div>
                  )}

                  {s.id === 'trade-off' && (() => {
                    const o = s.options.find(x => x.name === option);
                    const shown = third ? s.options : s.options.slice(0, 2);
                    const bridge = third ? ('bridge' in o ? o.bridge : s.bridge) : s.bridge;
                    return (
                      <>
                        <p className="scene__body" aria-live="polite">{o.body}</p>
                        <div className={'tradeoff' + (third ? ' is-open' : hint ? ' is-hinting' : '')}>
                          <ContentSwitcher key={third ? 3 : 2} className="scene__switcher" size="md" selectedIndex={Math.max(0, shown.indexOf(o))}
                            onChange={({ name }) => pickOption(name)}>
                            {shown.map((x, n) => <Switch key={x.name} name={x.name} text={x.label} className={n === 2 ? 'tradeoff__new' : undefined} />)}
                          </ContentSwitcher>
                          {!third && (
                            <button type="button" className="tradeoff__slot" onClick={e => { const box = e.currentTarget.parentElement; revealThird(); requestAnimationFrame(() => { const b = box.querySelector('.tradeoff__new'); if (b) b.focus(); }); }} disabled={!hint}
                              aria-label="Reveal the third option" aria-hidden={hint ? undefined : true} tabIndex={hint ? 0 : -1}>?</button>
                          )}
                        </div>
                        <div className={'scene__bars' + (o.name === 'balance' ? ' is-good' : '')}>
                          <ProgressBar className="bar bar--cost" label="Cost" value={revealed.has(s.id) ? o.cost : 0} max={100} />
                          <ProgressBar className="bar bar--risk" label="Risk" value={revealed.has(s.id) ? o.risk : 0} max={100} />
                        </div>
                        {/* Before the hint the line keeps its space, hidden, so nothing below jumps when it appears. */}
                        {bridge && <p className={'scene__bridge' + (third || hint ? '' : ' is-waiting')} aria-hidden={third || hint ? undefined : true}>{bridge}</p>}
                      </>
                    );
                  })()}

                  {s.id === 'visibility' && (
                    <div className="scene__panel scene__fit">
                      <SupplyChain items={s.supplyChain} play={revealed.has(s.id)} />
                      <div className="platforms">
                        <p className="platforms__label">Works across</p>
                        <ul className="platforms__list">
                          {s.platforms.map(p => <li key={p}><Tag type="outline" size="sm">{p}</Tag></li>)}
                        </ul>
                      </div>
                    </div>
                  )}

                  {s.id === 'automation' && (
                    <>
                      {/* Shrinks with the window (like the supply chain) so the scene still pins. */}
                      <div className="scene__fit">
                      <Table size="lg" className="scene__table" aria-label="Pending actions">
                        <TableHead>
                          <TableRow>
                            <TableHeader colSpan={3}>
                              <span className="scene__table-title">
                                Pending actions <Tag type="gray">{actions.filter(a => !a.done).length} pending</Tag>
                              </span>
                            </TableHeader>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {actions.map(a => (
                            <TableRow key={a.id}>
                              <TableCell>
                                <span className="action__title">
                                  {a.title.slice(0, a.title.lastIndexOf(' ') + 1)}
                                  {/* The last word and the info button never wrap apart, so the button can't end up on a line alone.
                                      It explains why Turbonomic recommends the action: the measurement behind it. */}
                                  <span className="action__last">
                                    {a.title.slice(a.title.lastIndexOf(' ') + 1)}
                                    <Toggletip className="action__why" align="top-start">
                                      <ToggletipButton label={`Why: ${a.title}`}><Information size={14} /></ToggletipButton>
                                      <ToggletipContent><p>{a.why}</p></ToggletipContent>
                                    </Toggletip>
                                  </span>
                                </span>
                                <span className="action__detail">{a.detail}</span>
                              </TableCell>
                              <TableCell>
                                <Tag type="gray" renderIcon={a.category === 'Performance' ? ErrorFilled : WarningAltFilled}
                                  className={'status status--' + (a.category === 'Performance' ? 'error' : 'warning')}>{a.category}</Tag>
                              </TableCell>
                              <TableCell>
                                {a.done ? <Tag type="green">Executed</Tag>
                                  : a.running ? <InlineLoading className="action__running" status="active" description="Executing…" />
                                    : <Button size="sm" kind="primary" disabled={automate} onClick={() => execute(a.id)}>Execute</Button>}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      <div className="scene__controls">
                        <Toggle id="automation-toggle" labelText="Automation" labelA="Off" labelB="On"
                          toggled={automate} onToggle={onAutomate} />
                        <Button kind="ghost" size="sm" renderIcon={Reset} disabled={!automationTouched} onClick={resetAutomation}>
                          Reset demo
                        </Button>
                      </div>
                      <ProgressIndicator className="control" spaceEqually aria-label="Adopting automation"
                        currentIndex={automate ? 2 : actions.some((a, n) => a.done !== s.actions[n].done || a.running) ? 1 : 0}>
                        {s.control.map(c => <ProgressStep key={c.label} label={c.label} secondaryLabel={c.text} />)}
                      </ProgressIndicator>
                      </div>
                      {/* Below lg the quote follows the table; on wide screens it sits under the stage instead. */}
                      <Quote quote={s.quote} className="quote--inline" />
                    </>
                  )}

                  {s.id === 'results' && (
                    <>
                      <CountUpGroup className="scene__stats" style={{ '--chars': Math.max(...s.stats.map(st => st.value.length)) }}>
                        {s.stats.map((st, n) => (
                          <Tile key={n} className={'stat' + (st.source === customer ? '' : ' is-dimmed')}>
                            <p className={'stat__value' + (st.small ? ' stat__value--small' : '')}><CountUp value={st.value} delay={n * 150} duration={1400 + n * 850} replay={replays[st.source] || 0} /></p>
                            <p className="stat__label">{st.label}</p>
                            <p className="stat__source">{st.source}</p>
                          </Tile>
                        ))}
                      </CountUpGroup>
                      {/* One row: pick a customer, and the link beside it follows. */}
                      <div className="scene__customer">
                        <ContentSwitcher className="scene__switcher scene__switcher--customer" size="md" selectedIndex={s.customers.findIndex(c => c.name === customer)}
                          onChange={({ name }) => pickCustomer(name)}>
                          {s.customers.map(c => <Switch key={c.name} name={c.name} text={c.name} />)}
                        </ContentSwitcher>
                        <Link href={CASE_STUDIES[customer]} target="_blank" rel="noopener noreferrer" renderIcon={ArrowRight}>Read the {customer} case study</Link>
                      </div>
                    </>
                  )}

                  {s.id === 'next-steps' && (
                    <>
                    <ul className="audiences" aria-label="Who it helps">
                      {s.audiences.map(a => (
                        <li key={a.role} className="audience"><span className="audience__role">{a.role}</span><span className="audience__text">{a.text}</span></li>
                      ))}
                    </ul>
                    <div className="scene__actions scene__actions--pair">
                      <Button kind="primary" href={DEMO_URL} target="_blank" rel="noopener noreferrer" renderIcon={Launch}>Take the product tour</Button>
                      <Button kind="tertiary" renderIcon={Share} onClick={() => setShareOpen(true)}>Share this page</Button>
                    </div>
                    </>
                  )}

                  {/* A footnote that explains the content (rather than citing a source) follows it, not the foot of the screen. */}
                  {s.footnote && s.footnoteNearContent && <p className="scene__footnote scene__footnote--near">{s.footnote}</p>}
                </div>

                {s.footnote && !s.footnoteNearContent && (
                  <p className="scene__footnote">
                    {s.footnoteUrl
                      ? <Link href={s.footnoteUrl} target="_blank" rel="noopener noreferrer" size="sm" inline className="scene__source">{s.footnote}</Link>
                      : s.footnote}
                  </p>
                )}
                </div>

                {!wide && (
                  <div className="scene__stage-inline" aria-hidden="true">{/* Below lg: an upcoming scene's stage holds the previous scene's state, then morphs when you reach it. */}
                    {stageFor(k > activeIdx && k > 0 ? SCENES[k - 1].id : s.id, false)}</div>
                )}
              </section>
            ))}
          </Column>

          <Column lg={{ start: 9, end: 17 }} className="story__stage">
            {wide && (
              <div ref={stageRef} className={'stage' + (active === 'automation' ? ' has-quote' : '')}>
                {stageFor(active, true)}
                <Legend active={active} innerRef={legendRef} />
                <Quote quote={byId('automation').quote} className={'quote--stage' + (active === 'automation' ? ' is-shown' : '')}
                  hidden={active !== 'automation'} innerRef={quoteRef} />
              </div>
            )}
          </Column>
        </Grid>
      </main>

      {/* ComposedModal rather than Modal, so the Copy link button can carry Carbon's Copy icon. */}
      <ComposedModal open={shareOpen} size="sm" onClose={() => setShareOpen(false)}>
        <ModalHeader label={byId('next-steps').share.label} title={byId('next-steps').share.heading} />
        <ModalBody>
          <p className="share__body">{byId('next-steps').share.body}</p>
          <TextInput id="share-link" labelText="Page link" readOnly value={typeof window !== 'undefined' ? window.location.href : ''}
            onFocus={e => e.target.select()} />
        </ModalBody>
        <ModalFooter>
          <Button kind="secondary" onClick={() => setShareOpen(false)}>Cancel</Button>
          <Button kind="primary" renderIcon={Copy} onClick={copyLink}>Copy link</Button>
        </ModalFooter>
      </ComposedModal>

      {toast && (
        <div className="toast-region">
          <ToastNotification kind="success" title={byId('next-steps').share.toastTitle} subtitle={byId('next-steps').share.toastBody}
            timeout={5000} onClose={() => setToast(false)} onCloseButtonClick={() => setToast(false)} />
        </div>
      )}
    </>
  );
}

// What the block colors mean, above the stage. Each swatch is a tiny block drawn with the same face colors.
// Scene 6's figures count up from zero once the stats are fully on screen, and reset once they leave, so they play
// again on the next visit. The group tells its counters when to start; they start close together
// (0.15s apart) but run longer in turn, so they finish a second apart, left to right.
// Screen readers get only the final figure; with reduced motion the final figure shows straight away.
const CountStart = React.createContext(false);
function CountUpGroup({ children, ...props }) {
  const ref = useRef(null);
  const [go, setGo] = useState(false);
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const r = ref.current?.getBoundingClientRect(); if (!r) return;
      if (r.top >= HEADER && r.bottom <= innerHeight) setGo(true);
      else if (r.bottom <= 0 || r.top >= innerHeight) setGo(false);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={ref} {...props}><CountStart.Provider value={go}>{children}</CountStart.Provider></div>;
}

function CountUp({ value, delay = 0, duration = 1400, replay = 0 }) {
  const go = React.useContext(CountStart);
  const [, pre, num, post] = value.match(/^(\D*)([\d,.]+)(.*)$/) || [];
  const target = num ? parseFloat(num.replace(/,/g, '')) : 0, decimals = num?.includes('.') ? num.split('.')[1].length : 0;
  const fmt = v => pre + v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + post;
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el || !num) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = value; return; }
    if (!go) { el.textContent = fmt(0); return; }
    // Ease out, but no harder than lets the last step (second-to-last figure → final) take ~120ms: a strong ease on a
    // small number like 20 would otherwise hold 19 for half the count. Small counts end up nearly linear.
    const steps = target * 10 ** decimals, p = Math.min(4, Math.max(1, Math.log(1 / steps) / Math.log(120 / duration)));
    let raf, t0 = null;
    const tick = t => {
      if (t0 === null) t0 = t;
      const u = Math.min(1, Math.max(0, (t - t0 - delay) / duration)), e = 1 - Math.pow(1 - u, p);
      el.textContent = u >= 1 ? value : fmt(Math.floor(target * e * 10 ** decimals) / 10 ** decimals);
      if (u < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [go, replay]);   // replay: its customer was just picked in the switcher
  return (
    <>
      <span ref={ref} className="stat__count" aria-hidden="true" style={{ minWidth: `${value.length}ch` }}>{num ? fmt(0) : value}</span>
      <span className="cds--visually-hidden">{value}</span>
    </>
  );
}

function Legend({ active, innerRef }) {
  const shown = LEGEND.scenes.includes(active);
  // Past its scene, it leaves upward (as if scrolled off); before it, it waits below.
  const idx = id => SCENES.findIndex(sc => sc.id === id);
  const past = idx(active) > Math.max(...LEGEND.scenes.map(idx));
  return (
    <ul ref={innerRef} className={'legend' + (shown ? ' is-shown' : past ? ' is-leaving' : '')} aria-label="Block colors" aria-hidden={!shown || undefined}>
      {LEGEND.items.map(it => (
        <li key={it.color} className="legend__item">
          <svg className="legend__cube" width="14" height="16" viewBox="0 0 14 16" aria-hidden="true">
            <polygon points="7,0 14,4 7,8 0,4" style={{ fill: `var(--block-${it.color}-top)` }} />
            <polygon points="0,4 7,8 7,16 0,12" style={{ fill: `var(--block-${it.color}-left)` }} />
            <polygon points="7,8 14,4 14,12 7,16" style={{ fill: `var(--block-${it.color}-right)` }} />
          </svg>
          {it.label}
        </li>
      ))}
    </ul>
  );
}

// The customer quote for Automation. On wide screens it sits under the stage, as in the Figma frames;
// below lg it follows the table. Only one of the two is ever displayed.
function Quote({ quote, className, hidden, innerRef }) {
  return (
    <figure ref={innerRef} className={'quote ' + className} aria-hidden={hidden || undefined}>
      <blockquote>“{quote.text}”</blockquote>
      <figcaption><strong>{quote.name}</strong><span>{quote.role}</span></figcaption>
    </figure>
  );
}

function Hotspot({ pos, text, align }) {
  return (
    <div className="hotspot" style={pos}>
      <Toggletip align={align}>
        <ToggletipButton label="Show details">
          <Information />
        </ToggletipButton>
        <ToggletipContent><p>{text}</p></ToggletipContent>
      </Toggletip>
    </div>
  );
}
