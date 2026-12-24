const root = document.documentElement;
const all = (what, from = document) => [...from.querySelectorAll(what)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* Color and menu follow the part you look at */
const parts = all('[data-part]');
const links = all('.top nav a');
function follow() {
  const here = parts.findLast(part => part.getBoundingClientRect().top < innerHeight * .55) ?? parts[0];
  if (root.dataset.part === here.dataset.part && follow.id === here.id) return;
  root.dataset.part = here.dataset.part;
  follow.id = here.id;
  for (const link of links) link.toggleAttribute('aria-current', link.hash === `#${here.id}`);
}
addEventListener('scroll', follow, { passive: true });
follow();

/* Words come in once */
const seen = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('in');
    seen.unobserve(entry.target);
  }
}, { rootMargin: '0px 0px -12% 0px' });
for (const part of all('.open h2, .open p, .words, .small li, .reading, .three > div, .way li, .built, .family li, .next, .radar, .guard h3, .guard > div > p, .guard li, .loads h3, .loads > p, .loads dl > div, .bye')) {
  part.classList.add('rise');
  seen.observe(part);
}

/* Pictures lean towards the pointer */
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !calm.matches) {
  for (const shot of all('.tilt')) {
    shot.addEventListener('pointermove', event => {
      const box = shot.getBoundingClientRect();
      shot.style.setProperty('--x', (event.clientX - box.left) / box.width * 2 - 1);
      shot.style.setProperty('--y', (event.clientY - box.top) / box.height * 2 - 1);
    });
    shot.addEventListener('pointerleave', () => shot.removeAttribute('style'));
  }
}

for (const range of all('.compare input')) {
  range.addEventListener('input', () => range.parentElement.style.setProperty('--cut', `${range.value}%`));
}

/* What this page loaded, measured by the browser that shows it. Browsers don't agree on films, so they are left out. */
function weigh() {
  const files = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')].filter(file => file.name.startsWith(location.origin) && !file.name.includes('.mp4'));
  const code = ['', '.css', '.js'].map((end, i) => i ? files.find(file => new URL(file.name).pathname.endsWith(end)) : files[0]);
  const sum = list => list.reduce((total, file) => total + file.encodedBodySize, 0);
  if (!code.every(file => file?.encodedBodySize)) return;
  const text = bytes => bytes < 1e5 ? `${Math.round(bytes / 1000)} KB` : `${(bytes / 1e6).toFixed(1)} MB`;
  const show = (id, value) => { document.querySelector(id).textContent = value; };
  all('.loads .bar i').forEach((part, i) => { part.style.flexGrow = code[i].decodedBodySize / 1000; });
  all('.loads li b').forEach((part, i) => { part.textContent = text(code[i].decodedBodySize); });
  show('#code', text(sum(code)));
  weigh.first ??= text(sum(files));
  show('#first', weigh.first);
  show('#sofar', `Up to here your browser loaded ${text(sum(files))} in ${new Set(files.map(file => file.name)).size} files. The films come on top, up to 9 MB each if you watch to the end.`);
  document.querySelector('#sofar').hidden = false;
}
addEventListener('load', () => {
  const start = () => {
    if (weigh.first) return;
    weigh();
    new IntersectionObserver(entries => entries.some(entry => entry.isIntersecting) && weigh(), { threshold: [0, .3, .6, 1] }).observe(document.querySelector('.loads'));
  };
  setTimeout(start, 1200);
  addEventListener('scroll', start, { once: true, passive: true });
});

/* The two films: they play while you see them, and their light spills over the edge */
const ICON = {
  sound: '<path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  mute: '<path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="m16 9.5 5 5m0-5-5 5"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  pause: '<path d="M8.5 6v12M15.5 6v12"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
};
const svg = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;
const films = all('.film').map(film => {
  const video = film.querySelector('video');
  const screen = film.querySelector('.screen');
  const spill = film.querySelector('.spill');
  const paint = spill.getContext('2d');
  const keys = document.createElement('div');
  keys.className = 'keys';
  keys.innerHTML = '<button type="button" class="big"></button><button type="button"></button><button type="button"></button>';
  const [sound, play, full] = keys.children;
  full.innerHTML = svg('full');
  full.ariaLabel = 'Full screen';
  video.controls = false;
  screen.append(keys);
  const state = { video, stopped: calm.matches };

  function show() {
    sound.innerHTML = video.muted ? `${svg('sound')}<span>Play with sound</span>` : `${svg('mute')}<span>Sound off</span>`;
    sound.ariaLabel = video.muted ? 'Play with sound' : 'Sound off';
    play.innerHTML = svg(video.paused ? 'play' : 'pause');
    play.ariaLabel = video.paused ? 'Play' : 'Pause';
    screen.classList.toggle('playing', !video.paused);
  }
  function light() {
    if (video.paused) return;
    if (video.readyState > 1) paint.drawImage(video, 0, 0, 32, 18);
    setTimeout(light, 80);
  }
  const start = () => video.play().catch(() => {});
  function toggle() {
    state.stopped = !video.paused;
    if (video.paused) start();
    else video.pause();
  }
  sound.onclick = () => {
    video.muted = !video.muted;
    if (video.muted) return;
    films.forEach(other => { if (other.video !== video) other.video.muted = true; });
    video.currentTime = 0;
    state.stopped = false;
    start();
  };
  play.onclick = toggle;
  video.onclick = toggle;
  full.onclick = () => (video.requestFullscreen ? video.requestFullscreen() : video.webkitEnterFullscreen?.());
  document.addEventListener('fullscreenchange', () => { video.controls = document.fullscreenElement === video; });
  video.onplay = () => { show(); light(); };
  video.onpause = show;
  video.onvolumechange = show;
  show();
  new IntersectionObserver(([entry]) => {
    if (document.fullscreenElement) return;
    if (!entry.isIntersecting) video.pause();
    else if (!state.stopped) start();
  }, { threshold: .35 }).observe(video);
  return state;
});

/* Light: one cloud of points that becomes the eye, the screen, a heart and the two drives */
const EYE = 'M699 1028C647 933 745 855 904 797C991 765 1092 752 1195 764C1137 770 1082 783 1037 808C1071 835 1089 877 1089 927C1089 1011 1022 1078 939 1078C869 1078 813 1030 796 968C746 953 703 978 699 1028ZM990 829C946 847 898 866 862 892C845 904 839 918 842 937C850 988 891 1022 939 1022C993 1022 1037 977 1037 922C1037 883 1018 848 990 829Z';

const OPENING = EYE.slice(EYE.lastIndexOf('M'));

/* Top and bottom of the opening in 48 columns: what is behind a lid or the brow is out of sight */
const RIM = new Float32Array(96);

function random(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

/* Every shape is about 2 wide around 0. The fourth number says what moves: 1 is the pupil, 2 and 3 the lids. */
function eye(count, rand) {
  const size = 420;
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const paint = canvas.getContext('2d', { willReadFrequently: true });
  const scale = size / 560;
  paint.setTransform(scale, 0, 0, scale, size / 2 - 921 * scale, size / 2 - 915 * scale);
  paint.fill(new Path2D(EYE), 'evenodd');
  const read = () => {
    const { data } = paint.getImageData(0, 0, size, size);
    return (x, y) => data[(y * size + x) * 4 + 3] > 127;
  };
  const on = read();
  paint.clearRect(0, 0, 2000, 2000);
  paint.fill(new Path2D(OPENING));
  const open = read();
  const lid = [];
  for (let x = 0; x < size; x++) {
    const rows = Array.from({ length: size }, (_, y) => y).filter(y => open(x, y));
    for (let i = 0; i < rows.length; i++) lid.push([x, rows[0], rows.length]);
  }
  for (let i = 0; i < 48; i++) {
    const x = Math.round((.7 + i * .72 / 47) * size / 2);
    const rows = Array.from({ length: size }, (_, y) => y).filter(y => open(x, y));
    RIM.set(rows.length ? [1 - rows[0] / size * 2, 1 - (rows.at(-1) + 1) / size * 2] : [-1, 1], i * 2);
  }
  const inside = [];
  const edge = [];
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      if (!on(x, y)) continue;
      inside.push([x, y]);
      if (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1)) edge.push([x, y]);
    }
  }
  return Array.from({ length: count }, (_, i) => {
    if (i < count * .1) {
      const r = 46 * Math.sqrt(rand());
      const a = rand() * 6.2832;
      return [(903 + Math.cos(a) * r - 921) / 280, -(906 + Math.sin(a) * r - 915) / 280, .16, 1];
    }
    if (i < count * .3) {
      const [x, y, fall] = lid[Math.floor(rand() * lid.length)];
      const behind = rand() < .08 ? rand() * .04 : rand() * .98;
      const at = (x + rand() - size / 2) / size * 2;
      if (rand() < .12) return [at, 1 - (y + fall) / size * 2, fall * .24 / size, 3 + behind];
      return [at, 1 - y / size * 2, -fall * 1.76 / size, 2 + behind];
    }
    const from = i < count * .54 ? edge : inside;
    const [x, y] = from[Math.floor(rand() * from.length)];
    return [(x + rand() - size / 2) / size * 2, -(y + rand() - size / 2) / size * 2, (rand() - .5) * .22, 0];
  });
}

/* The edge of a screen, with light flying off it. x and y are times half the width and height. */
function screenEdge(count, rand) {
  return Array.from({ length: count }, () => {
    const side = rand() * 2 * (16 + 9);
    const [x, y] = side < 16 ? [side / 8 - 1, 1] : side < 32 ? [(side - 16) / 8 - 1, -1] : side < 41 ? [-1, (side - 32) / 4.5 - 1] : [1, (side - 41) / 4.5 - 1];
    const out = 1.012 + rand() ** 3 * .3;
    return [x * out, y * out, rand() ** 2 * .9, 0];
  });
}

function heart(count, rand) {
  const found = [];
  while (found.length < count) {
    const a = rand() * 6.2832;
    const r = found.length % 5 ? 1 + (rand() - .5) * rand() * .16 : Math.sqrt(rand());
    found.push([Math.sin(a) ** 3 * r, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2) / 16 * r, (rand() - .5) * .5 * (1.1 - r), 0]);
  }
  return found;
}

/* Two platters with the same tracks: what is on one is on the other. The fourth number is 2 left and 3 right. */
function discs(count, rand) {
  return Array.from({ length: count }, (_, i) => {
    const pair = random(Math.floor(i / 2) * 7919 + 13);
    pair(); pair();
    const track = Math.floor(pair() ** .72 * 15);
    const r = track === 0 ? .1 : .19 + track * .0205;
    const gap = Math.floor(pair() * 5) * 1.2566 + track * .7;
    return [gap + pair() ** 1.1 * 1.02, r + (rand() - .5) * .004, (rand() - .5) * .02, 2 + i % 2];
  });
}

const VERTEX = `
attribute vec4 a, b, c, d, s;
uniform vec4 from, to, boxFrom, boxTo;
uniform vec2 size, look;
uniform float mixed, time, blink, dots, start, beat;
uniform vec2 rim[48];
varying float light, tint, side, fresh;

float seen(vec2 at) {
  float column = clamp((at.x + .3) / .72, 0., .9999) * 47.;
  int i = int(column);
  vec2 edge = mix(rim[i], rim[i + 1], fract(column));
  float high = mix(edge.x, edge.y, blink * .88);
  float low = mix(edge.y, edge.x, blink * .12);
  return smoothstep(.004, .016, high - at.y) * smoothstep(.004, .016, at.y - low);
}

/* The third number is how much of the light is left, the fourth how new the data is */
vec4 place(vec4 which, vec4 box) {
  vec4 p = a * which.x + b * which.y + c * which.z + d * which.w;
  vec3 at = p.xyz;
  float shown = 1.;
  float young = 0.;
  if (which.x > .5) {
    if (p.w > 1.5) {
      float shut = blink - fract(p.w);
      at = vec3(p.x, p.y + p.z * shut, 0.);
      shown = smoothstep(0., .03, shut) * 1.2;
    } else if (p.w > .5) {
      at = vec3(at.xy + look * vec2(.075, .05), 0.);
      shown = seen(at.xy);
    }
    at.xy += look * at.z * .3;
    at.xy += .004 * vec2(sin(time * .9 + s.x * 40.), cos(time * .8 + s.y * 40.));
  } else if (which.y > .5) {
    at.xy *= 1. + p.z * .045 * (1. + sin(time * .5 + s.x * 30.));
    at.xy += .012 * p.z * vec2(sin(time + s.y * 50.), cos(time * .8 + s.x * 50.));
  } else if (which.z > .5) {
    at.xy *= 1. + beat * .07 + p.z * .1;
  } else {
    float turn = p.x + time * (.5 - p.y * .55);
    float hand = p.w > 2.5 ? 1. : -1.;
    young = pow(1. - mod(time * 1.5 - p.y * 5. - turn, 6.2832) / 6.2832, 1.7);
    shown = .8 + young * .7;
    at = vec3(cos(turn) * p.y, sin(turn) * p.y * .52, 0.);
    float lean = -.24;
    at.xy = mat2(cos(lean), sin(lean), -sin(lean), cos(lean)) * at.xy;
    at.xy += vec2(hand * .5, hand * -.05) + look * .02 + p.z * .5;
  }
  return vec4(box.xy + at.xy * box.zw, shown, young);
}

void main() {
  float own = smoothstep(s.z * .5, s.z * .5 + .5, mixed);
  vec4 there = mix(place(from, boxFrom), place(to, boxTo), own);
  vec2 p = there.xy;
  float way = sin(own * 3.1416);
  p += way * size.y * .13 * vec2(sin(s.x * 30. + time * .7), cos(s.y * 30. + time * .6));
  float dust = step(.93, s.w);
  vec2 far = size * fract(s.xy * 7.3 + vec2(time * .004, time * .007 * (1. + s.z))) - size * .5;
  float come = smoothstep(s.z * .45, s.z * .45 + .55, start);
  p = mix(far * 1.25, p, come);
  p = mix(p, far, dust);
  gl_Position = vec4(p / size * 2., 0., 1.);
  float twinkle = .72 + .28 * sin(time * (1. + s.y * 2.) + s.x * 60.);
  light = mix(there.z * twinkle * mix(.8, .55, way), .3 * twinkle, dust) * smoothstep(0., .28, start) * mix(.4, 1., come);
  tint = s.y;
  fresh = there.w * (1. - dust);
  side = step(s.w, smoothstep(-.42, .42, p.x / size.y));
  gl_PointSize = dots * (.75 + s.x * s.x * 1.5);
}`;

const FRAGMENT = `
precision mediump float;
uniform vec3 left, right;
uniform float bright;
varying float light, tint, side, fresh;
void main() {
  float d = length(gl_PointCoord - .5);
  float glow = smoothstep(.5, .08, d);
  vec3 color = mix(mix(left, right, side), vec3(.1, .5, 1.), smoothstep(.12, .6, fresh));
  gl_FragColor = vec4(mix(color, vec3(1.), max(smoothstep(.84, 1., tint) * .7, smoothstep(.93, 1., fresh) * .85)), glow * light * bright);
}`;

function light() {
  const canvas = document.querySelector('#light');
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false, powerPreference: 'low-power' });
  if (!gl) return root.classList.add('flat');
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      root.classList.add('flat');
      return console.error(gl.getShaderInfoLog(shader));
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);

  const count = innerWidth < 760 ? 8000 : 17000;
  document.querySelector('#points').textContent = count.toLocaleString('en');
  const rand = random(20261224);
  const shapes = { eye: eye(count, rand), screen: screenEdge(count, rand), heart: heart(count, rand), discs: discs(count, rand) };
  const names = Object.keys(shapes);
  const seeds = Array.from({ length: count }, () => [rand(), rand(), rand(), rand()]);
  const stride = 20;
  const points = new Float32Array(count * stride);
  shapes.eye.sort(() => rand() - .5);
  for (let i = 0; i < count; i++) points.set([...names.flatMap(name => shapes[name][i]), ...seeds[i]], i * stride);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
  ['a', 'b', 'c', 'd', 's'].forEach((name, i) => {
    const at = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 4, gl.FLOAT, false, stride * 4, i * 16);
  });
  const uniform = Object.fromEntries(['from', 'to', 'boxFrom', 'boxTo', 'size', 'look', 'mixed', 'time', 'blink', 'dots', 'start', 'beat', 'left', 'right', 'bright', 'rim'].map(name => [name, gl.getUniformLocation(program, name)]));
  gl.uniform2fv(uniform.rim, RIM);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

  const places = all('[data-shape]').map(element => ({ element, shape: element.dataset.shape, is: names.map(name => Number(name === element.dataset.shape)) }));
  let ratio = 1;
  function fit() {
    ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  addEventListener('resize', fit);
  fit();

  const goal = [0, 0];
  const look = [0, 0];
  let pointer = 0;
  addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    goal[0] = event.clientX / innerWidth * 2 - 1;
    goal[1] = 1 - event.clientY / innerHeight * 2;
    pointer = performance.now();
  }, { passive: true });

  /* Where a shape is on the page now, in points from the middle of the window */
  function box({ element, shape }) {
    const r = (shape === 'screen' ? element.querySelector('.screen') : element).getBoundingClientRect();
    const [w, h] = [r.width / 2, r.height / 2];
    const x = r.left + w - innerWidth / 2;
    const y = innerHeight / 2 - r.top - h;
    if (shape === 'screen') return [x, y, w, h];
    if (shape === 'heart') return [x, y + h * .06, w * 1.16, h * 1.28];
    const s = shape === 'eye' ? Math.min(w * .98, h * 1.62, 620) : Math.min(w * .98, h * 1.7);
    return [x, y, s, s];
  }

  /* 70 ms to close, 180 ms to open, never at regular times, and now and then twice */
  let next = 0;
  function lids(time) {
    const t = time - next;
    if (t > .28) next = time + (Math.random() < .18 ? .1 : 2.2 + Math.random() * 4.6);
    if (t < 0 || t > .28) return 0;
    if (t < .07) return (t / .07) ** 1.5;
    return t < .1 ? 1 : (1 - (t - .1) / .18) ** 2;
  }

  let began = 0;
  const [BLUE, RED, GREEN, PINK] = [[.1, .5, 1], [1, .2, .15], [.16, .78, .32], [1, .22, .42]];
  const COLORS = { home: [BLUE, RED], stream: [BLUE, BLUE], control: [RED, RED], photos: [GREEN, GREEN] };
  const colors = structuredClone(COLORS.home);
  function draw(now) {
    began ||= now;
    const time = now / 1000;
    const boxes = places.map(box);
    const next = boxes.findIndex(b => b[1] < 0);
    const to = next === -1 ? boxes.length - 1 : next;
    const from = Math.max(0, next === -1 ? to : next - 1);
    /* Halfway means: the one before is as far above the middle as the next one is below it */
    const [up, down] = [Math.abs(boxes[from][1]), Math.abs(boxes[to][1])];
    const near = Math.min(up, down) / innerHeight;
    let mixed = from === to ? 1 : clamp((up / (up + down || 1) - .25) / .5);
    if (up + down > innerHeight * 2.4) mixed = up < down ? 0 : 1;

    if (now - pointer > 3500) {
      goal[0] = Math.sin(time * .5) * .55;
      goal[1] = Math.sin(time * .37) * .3;
    }
    for (const i of [0, 1]) look[i] += (goal[i] - look[i]) * .07;
    const beat = Math.max(0, Math.sin(time * 5.2)) ** 6 + .5 * Math.max(0, Math.sin(time * 5.2 - .9)) ** 6;
    const wanted = places[mixed > .5 ? to : from].shape === 'heart' ? [PINK, PINK] : COLORS[root.dataset.part];
    for (const i of [0, 1]) for (const k of [0, 1, 2]) colors[i][k] += (wanted[i][k] - colors[i][k]) * (calm.matches ? 1 : .05);

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4fv(uniform.from, places[from].is);
    gl.uniform4fv(uniform.to, places[to].is);
    gl.uniform4fv(uniform.boxFrom, boxes[from]);
    gl.uniform4fv(uniform.boxTo, boxes[to]);
    gl.uniform2f(uniform.size, innerWidth, innerHeight);
    gl.uniform2fv(uniform.look, calm.matches ? [0, 0] : look);
    gl.uniform1f(uniform.mixed, mixed);
    gl.uniform1f(uniform.time, calm.matches ? 0 : time % 3600);
    gl.uniform1f(uniform.blink, calm.matches ? 0 : lids(time));
    gl.uniform1f(uniform.beat, calm.matches ? 0 : beat);
    gl.uniform1f(uniform.start, calm.matches ? 1 : clamp((now - began) / 1800));
    gl.uniform3fv(uniform.left, colors[0]);
    gl.uniform3fv(uniform.right, colors[1]);
    const bright = 1.3 - clamp((near - .5) * 1.4, 0, .75);
    const dots = (innerWidth < 760 ? 2.1 : 2.6) * ratio;
    /* The glow is every fourth point again, big and soft */
    for (const [n, dot, much] of [[count >> 2, dots * 8, .05], [count, dots, 1]]) {
      gl.uniform1f(uniform.dots, dot);
      gl.uniform1f(uniform.bright, bright * much);
      gl.drawArrays(gl.POINTS, 0, n);
    }
    if (!calm.matches && !document.hidden) requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !calm.matches) requestAnimationFrame(draw); });
  if (calm.matches) for (const what of ['scroll', 'resize']) addEventListener(what, () => requestAnimationFrame(draw), { passive: true });
}
light();
