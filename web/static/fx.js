// Particules sur canvas : ambiances continues et salves (confettis d'une alerte, d'un gagnant…).
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

const HEART = new Path2D('M0 8S-9 2.6-9-4A5.2 5.2 0 0 1 0-7.6 5.2 5.2 0 0 1 9-4C9 2.6 0 8 0 8z');
const STAR = new Path2D('M0-9l2.7 6 6.5.7-4.9 4.4L5.7 8.5 0 5.2-5.7 8.5l1.4-6.4-4.9-4.4 6.5-.7z');
const PETAL = new Path2D('M0-9C6-6 6 4 0 9-6 4-6-6 0-9z');

/** Dessine une particule de forme `s` centrée en (0,0), d'environ 18 px de large. */
function draw(g, p) {
  g.fillStyle = p.c;
  switch (p.s) {
    case 'heart': g.fill(HEART); break;
    case 'star': g.fill(STAR); break;
    case 'petal': g.fill(PETAL); break;
    case 'rect': g.fillRect(-7, -4, 14, 8); break;
    case 'line': g.fillRect(-.7, -14, 1.4, 28); break;
    case 'ring': g.strokeStyle = p.c; g.lineWidth = 1.3; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.stroke();
      g.globalAlpha *= .8; g.beginPath(); g.arc(-3, -3, 2, 0, TAU); g.fill(); break;
    case 'glow': {
      const r = g.createRadialGradient(0, 0, 0, 0, 0, 9);
      r.addColorStop(0, p.c); r.addColorStop(1, p.c + '00');
      g.fillStyle = r; g.fillRect(-9, -9, 18, 18); break;
    }
    default: g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill();
  }
}

/** Ambiances : forme, direction (vy en px/s), balancement et couleurs proposées. */
export const MOODS = {
  snow: { s: 'dot', vy: [35, 110], sway: 26, size: [.18, .62], spin: 0, colors: ['#ffffff', '#e8f3ff', '#cfe4ff'] },
  confetti: { s: 'rect', vy: [90, 200], sway: 40, size: [.6, 1.1], spin: 4, flip: true, colors: ['#ff5c8a', '#ffd23f', '#3ddc97', '#4cc9f0', '#a970ff'] },
  hearts: { s: 'heart', vy: [-100, -40], sway: 30, size: [.6, 1.7], spin: .3, colors: ['#ff5c8a', '#ff8fb3', '#ffc2d6'] },
  stars: { s: 'star', vy: [-14, 14], sway: 8, size: [.25, .9], spin: .4, twinkle: true, colors: ['#fff6c9', '#ffe27a', '#ffffff'] },
  fireflies: { s: 'glow', vy: [-26, 16], sway: 50, size: [.6, 1.9], spin: 0, twinkle: true, colors: ['#ffe27a', '#c8ff7a', '#fff3b0'] },
  bubbles: { s: 'ring', vy: [-90, -30], sway: 24, size: [.5, 2.2], spin: 0, colors: ['#bfeaff', '#e3d4ff', '#ffffff'] },
  petals: { s: 'petal', vy: [40, 95], sway: 70, size: [.5, 1.1], spin: 1.4, flip: true, colors: ['#ffc2d6', '#ff9fc0', '#ffe3ec'] },
  rain: { s: 'line', vy: [900, 1400], sway: 0, size: [.6, 1.2], spin: 0, colors: ['#9fc8ff', '#cfe4ff'] },
};

export class Fx {
  constructor(parent = document.body) {
    this.cv = document.createElement('canvas');
    this.cv.className = 'fx';
    parent.append(this.cv);
    this.g = this.cv.getContext('2d');
    this.items = [];
    this.mood = null;
    this.running = false;
    this.resize = () => { this.w = this.cv.width = innerWidth; this.h = this.cv.height = innerHeight; if (this.mood) this.setMood(this.mood); };
    addEventListener('resize', this.resize);
    this.w = this.cv.width = innerWidth; this.h = this.cv.height = innerHeight;
  }

  /** mood : { type, count, speed, size, colors, opacity } ; null pour arrêter. */
  setMood(mood) {
    this.mood = mood;
    this.items = this.items.filter(p => p.life !== undefined);
    if (mood) for (let i = 0; i < mood.count; i++) this.items.push(this.spawn(true));
    this.start();
  }

  spawn(anywhere) {
    const m = MOODS[this.mood.type] || MOODS.snow;
    const vy = rnd(...m.vy);
    return {
      s: m.s, c: pick(this.mood.colors?.length ? this.mood.colors : m.colors), k: rnd(...m.size) * this.mood.size,
      x: rnd(0, this.w), y: anywhere ? rnd(0, this.h) : vy > 0 ? -30 : this.h + 30,
      vy: vy * this.mood.speed, sway: m.sway, ph: rnd(0, TAU), f: rnd(.3, 1.1), a: m.s === 'line' ? 0 : rnd(0, TAU), va: rnd(-m.spin, m.spin),
      flip: m.flip, tw: m.twinkle, o: rnd(.55, 1) * this.mood.opacity,
    };
  }

  /** Salve depuis un point (en fraction de l'écran). */
  burst({ x = .5, y = .5, count = 90, shapes = ['rect', 'rect', 'dot'], colors = MOODS.confetti.colors, power = 1 } = {}) {
    const R = Math.min(this.w, this.h) * 1.3 * power;
    for (let i = 0; i < count; i++) {
      const a = rnd(0, TAU), v = rnd(.25, 1) * R;
      this.items.push({
        s: pick(shapes), c: pick(colors), k: rnd(.45, 1.1) * Math.max(.7, this.h / 900), x: x * this.w, y: y * this.h,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - R * .35, g: R * 1.2, drag: 1.9, a: rnd(0, TAU), va: rnd(-9, 9), flip: true, ph: rnd(0, TAU), f: 1.5,
        life: 0, max: rnd(1.3, 2.6), o: 1, sway: 0,
      });
    }
    if (this.items.length > 1500) this.items.splice(0, this.items.length - 1500);
    this.start();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.t = performance.now();
    requestAnimationFrame(t => this.frame(t));
  }

  frame(now) {
    const dt = Math.min(.05, (now - this.t) / 1000), T = now / 1000, g = this.g;
    this.t = now;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.w, this.h);
    const keep = [];
    for (let p of this.items) {
      let x = p.x, o = p.o;
      if (p.life !== undefined) {
        p.life += dt;
        if (p.life > p.max) continue;
        const d = Math.exp(-p.drag * dt);
        p.vx *= d; p.vy = p.vy * d + p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        x = p.x;
        o *= Math.min(1, (p.max - p.life) * 2);
      } else {
        p.y += p.vy * dt;
        if (p.y > this.h + 40 || p.y < -40) p = this.spawn(false);
        x = p.x + Math.sin(T * p.f + p.ph) * p.sway;
        if (p.tw) o *= .35 + .65 * Math.abs(Math.sin(T * p.f * 1.7 + p.ph));
      }
      p.a += p.va * dt;
      const c = Math.cos(p.a) * p.k, s = Math.sin(p.a) * p.k, fl = p.flip ? Math.cos(T * p.f * 4 + p.ph) : 1;
      g.setTransform(c, s, -s * fl, c * fl, x, p.y);
      g.globalAlpha = o;
      draw(g, p);
      keep.push(p);
    }
    this.items = keep;
    if (keep.length) requestAnimationFrame(t => this.frame(t));
    else { this.running = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.w, this.h); }
  }
}
