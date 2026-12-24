// 第一画面の立体の町。青い町の中で、お店だけに色がつく。ライブラリなしのWebGL2
(function () {
  const canvas = document.getElementById('town');
  if (!canvas) return;
  const stage = canvas.parentElement;
  const card = stage.querySelector('.town-card');
  const chips = [...stage.querySelectorAll('[data-to]')].map((el) => ({
    el, to: el.dataset.to.split(',').map(Number), show: +el.dataset.show, line: document.getElementById(el.dataset.line),
  }));
  const gl = canvas.getContext('webgl2', { antialias: true, premultipliedAlpha: true });
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const still = () => { stage.classList.add('is-still'); card.classList.add('on'); };
  if (!gl) { still(); return; }
  let dead = false;
  canvas.addEventListener('webglcontextlost', () => { dead = true; still(); });
  try { build(); } catch (e) { dead = true; still(); }

  function build() {

  // ---------- 配色 ----------
  const T = {
    road: '#4C83CB', block: '#2F66B0', park: '#49A39A', home: '#FFE3CC', walls: ['#FFFFFF', '#F4F8FF', '#E9F1FD', '#DFEAFB'], top: '#FFFFFF', unit: '#C9DAF3',
    leaf: ['#6CC7A4', '#8AD6B4'], main: '#F3F7FD', dash: '#9DBCE6', bank: '#49A39A', river: '#79C6F7', bridge: '#DCE8F9', rail: '#A9C3E8', route: '#FF7A33',
    side: [0.56, 0.67, 0.88], up: [0.80, 0.85, 0.95],
  };

  // ---------- 形を作る道具 ----------
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const mesh = () => ({ p: [], n: [], c: [], a: [] });
  const vert = (m, p, n, c, a) => { m.p.push(...p); m.n.push(...n); m.c.push(...c); m.a.push(...a); };
  const anim = (o, y) => [o.delay ?? -9, o.base ?? y, o.delay === undefined ? 0 : 1, o.kind ?? 0];
  function quad(m, a, b, c, d, col, an) {
    const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1; n = n.map((v) => v / l);
    for (const q of [a, b, c, a, c, d]) vert(m, q, n, col, an);
  }
  // x,z は中心、y は底
  function box(m, x, y, z, w, h, d, hex, o = {}) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h, c = rgb(hex), an = anim(o, y);
    quad(m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], o.top ? rgb(o.top) : c, [an[0], an[1], an[2], 0]);
    quad(m, [x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], c, an);
    quad(m, [x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], c, an);
    quad(m, [x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], c, an);
    quad(m, [x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], c, an);
  }
  function ball(m, x, y, z, r, hex, o = {}) {
    const c = rgb(hex), an = anim(o, y), LA = 6, LO = 10;
    const at = (i, j) => { const a = (i / LA) * Math.PI, b = (j / LO) * Math.PI * 2; return [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; };
    for (let i = 0; i < LA; i++) for (let j = 0; j < LO; j++)
      for (const n of [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1)])
        vert(m, [x + n[0] * r, y + n[1] * r, z + n[2] * r], n, c, an);
  }
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- 町 ----------
  const SHOP = { x: 1.55, z: -2.0 };
  const AZ = (36 * Math.PI) / 180;
  const town = mesh();
  const rise = (x, z) => 0.15 + Math.hypot(x - SHOP.x, z - SHOP.z) * 0.07;

  box(town, 0, -0.4, 0, 90, 0.4, 90, T.road);                       // 道の白
  const xs = [[-27, -22], [-20.8, -16.2], [-15, -9.6], [-8.4, -3.2], [-1.9, 5], [6.2, 11.4], [12.6, 18], [19.2, 25]];
  const zs = [[-30, -25], [-23.8, -19.2], [-18, -12.8], [-11.6, -5.4], [-4.2, 0], [2.4, 6.4], [12, 16.5], [17.5, 23]];
  const tree = (x, z, k = 1) => {
    const o = { delay: rise(x, z) + 0.35, base: 0.06 }, r = (0.3 + rnd() * 0.14) * k;
    box(town, x, 0.06, z, 0.09, 0.4, 0.09, '#B98A5E', o);
    ball(town, x, 0.42 + r * 0.8, z, r, T.leaf[rnd() > 0.5 ? 0 : 1], o);
  };
  zs.forEach(([z0, z1], j) => xs.forEach(([x0, x1], i) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, home = i === 4 && j === 4;
    const park = (i === 4 && j === 5) || (i === 2 && j === 3) || (i === 6 && j === 2) || (i === 5 && j === 6);
    box(town, cx, 0, cz, x1 - x0, 0.06, z1 - z0, park ? T.park : home ? T.home : T.block, { kind: 0, top: park ? T.park : home ? T.home : T.block });
    if (home) return;
    if (park) {
      for (let n = 0; n < 13; n++) tree(x0 + 0.5 + rnd() * (x1 - x0 - 1), z0 + 0.5 + rnd() * (z1 - z0 - 1), i === 4 ? 0.85 : 1.15);
      return;
    }
    const nx = Math.max(2, Math.round((x1 - x0) / 1.75)), nz = Math.max(2, Math.round((z1 - z0) / 1.75));
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
      const sx = (x1 - x0) / nx, sz = (z1 - z0) / nz, x = x0 + sx * (a + 0.5), z = z0 + sz * (b + 0.5);
      if (rnd() < 0.1) { tree(x, z); continue; }
      const w = sx * (0.7 + rnd() * 0.16), d = sz * (0.7 + rnd() * 0.16);
      const near = (x - SHOP.x) * Math.sin(AZ) + (z - SHOP.z) * Math.cos(AZ);     // 正の値は、お店より手前
      const h = near > -1.5 ? 0.55 + rnd() * 0.75 : 0.9 + rnd() * rnd() * 2.7 + Math.min(1, -near * 0.05);
      const o = { delay: rise(x, z), base: 0.06, kind: 1, top: T.top }, wall = T.walls[Math.floor(rnd() * 4)];
      box(town, x, 0.06, z, w, h, d, wall, o);
      if (h > 2 && rnd() > 0.45) box(town, x - w * 0.08, 0.06 + h, z, w * 0.62, 0.5 + rnd() * 0.9, d * 0.62, wall, o);
      else if (rnd() > 0.5) box(town, x + w * 0.15, 0.06 + h, z - d * 0.1, w * 0.3, 0.16, d * 0.3, T.unit, { ...o, kind: 0, top: T.unit });
    }
  }));
  // 大通り
  box(town, 0, 0, 1.2, 90, 0.03, 2.1, T.main);
  for (let x = -26; x < 26; x += 1.3) box(town, x, 0.03, 1.2, 0.62, 0.006, 0.08, T.dash);
  for (let x = -20; x < 24; x += 1.7) if (Math.abs(x + 2.55) > 1.1 && Math.abs(x - 5.6) > 1.1 && !(x > -1.4 && x < 4.8)) tree(x, 2.75, 0.75);
  // 川と橋
  box(town, 0, 0, 9.2, 90, 0.02, 4, T.bank);
  const bend = (x) => 9.2 + 0.45 * Math.sin(x * 0.32);
  for (let x = -45; x < 45; x += 0.8)
    quad(town, [x, 0.03, bend(x) + 1.35], [x + 0.8, 0.03, bend(x + 0.8) + 1.35], [x + 0.8, 0.03, bend(x + 0.8) - 1.35], [x, 0.03, bend(x) - 1.35], rgb(T.river), [-9, 0, 0, 3]);
  for (const x of [-15.6, -9, -2.55, 5.6, 12, 18.6]) {
    box(town, x, 0.02, 9.2, 1.2, 0.12, 4.2, T.bridge);
    for (const s of [-1, 1]) box(town, x + s * 0.58, 0.14, 9.2, 0.07, 0.2, 4.2, T.rail);
  }

  // ---------- お店（ここだけ色をつける） ----------
  const S = { delay: 0.35, base: 0.06 }, X = SHOP.x, Z = SHOP.z, F = Z + 1.45;
  box(town, X, 0.06, Z, 4.3, 2.35, 2.9, '#FFF1DE', S);
  box(town, X, 2.41, Z, 4.56, 0.2, 3.16, '#1B2B44', S);
  box(town, X, 2.61, Z, 4.1, 0.02, 2.7, '#2A3D5C', S);
  box(town, X - 1.1, 2.6, Z - 0.5, 0.9, 0.36, 0.7, '#E7ECF2', S);
  const n = 11, sw = 4.3 / n;
  for (let i = 0; i < n; i++) {
    const c = rgb(i % 2 ? '#FFFFFF' : '#FF7A33'), a = X - 2.15 + i * sw, b = a + sw, an = anim(S, 0);
    quad(town, [a, 1.36, F + 0.95], [b, 1.36, F + 0.95], [b, 1.74, F], [a, 1.74, F], c, an);
    quad(town, [a, 1.12, F + 0.95], [b, 1.12, F + 0.95], [b, 1.36, F + 0.95], [a, 1.36, F + 0.95], c, an);
  }
  box(town, X, 1.84, F + 0.05, 2.7, 0.44, 0.1, '#FF7A33', S);
  box(town, X + 0.18, 2.01, F + 0.11, 1.5, 0.1, 0.03, '#FFFFFF', S);
  box(town, X - 0.95, 1.95, F + 0.11, 0.22, 0.22, 0.03, '#FFFFFF', S);
  box(town, X - 0.7, 0.3, F + 0.02, 2.3, 0.96, 0.06, '#FFD98C', S);
  for (const k of [-1.85, -0.7, 0.45]) box(town, X + k, 0.26, F + 0.06, 0.07, 1.04, 0.04, '#1B2B44', S);
  box(town, X - 0.7, 0.24, F + 0.08, 2.4, 0.07, 0.12, '#1B2B44', S);
  box(town, X + 1.35, 0.06, F + 0.02, 0.86, 1.24, 0.08, '#2F7A5C', S);
  box(town, X + 1.35, 0.5, F + 0.07, 0.5, 0.6, 0.02, '#BFE6D3', S);
  for (const k of [-0.85, 0.35]) box(town, X + 2.16, 0.6, Z + k, 0.05, 0.9, 0.8, '#FFD98C', S);
  for (const k of [-1.9, 0.72]) {
    box(town, X + k, 0.06, F + 0.62, 0.34, 0.28, 0.34, '#C9834A', S);
    ball(town, X + k, 0.55, F + 0.62, 0.27, '#6FBF7C', S);
  }

  // ---------- ピン（四角。いつもこちらを向く） ----------
  const pin = mesh();
  box(pin, 0, 0.62, 0, 1.9, 1.9, 0.42, '#FF7A33');
  {
    const c = rgb('#FF7A33'), z = 0.21, an = [-9, 0, 0, 0];
    for (const q of [[-0.5, 0.64, z], [0, 0, z], [0.5, 0.64, z]]) vert(pin, q, [0, 0, 1], c, an);
    quad(pin, [0, 0, z], [0, 0, -z], [0.5, 0.64, -z], [0.5, 0.64, z], c, an);
    quad(pin, [0, 0, -z], [0, 0, z], [-0.5, 0.64, z], [-0.5, 0.64, -z], c, an);
  }
  const ic = (x, y, w, h, hex, z = 0.24) => box(pin, x, y, z, w, h, 0.06, hex);
  ic(0, 0.98, 1.0, 0.62, '#FFFFFF');                                   // 壁
  ic(0, 1.7, 1.28, 0.24, '#FFFFFF');                                   // 日よけ
  ic(0, 1.98, 1.06, 0.18, '#FFFFFF');                                  // 屋根
  ic(0, 0.96, 0.32, 0.42, '#FF7A33', 0.26);                            // 入口

  // ---------- 道順（青い線が伸びる） ----------
  const path = [[-2.55, 7.0], [-2.55, 1.2], [X + 1.35, 1.2], [X + 1.35, 0.05]];
  const route = mesh(), HW = 0.2;
  let run = 0;
  path.slice(0, -1).forEach(([ax, az], i) => {
    const [bx, bz] = path[i + 1], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, col = rgb(T.route);
    const s0 = i ? HW : 0, s1 = len + HW;
    const P = (s, k) => [ax + dx * s - dz * HW * k, 0.1, az + dz * s + dx * HW * k];
    for (const [s, k] of [[s0, -1], [s1, -1], [s1, 1], [s0, -1], [s1, 1], [s0, 1]]) vert(route, P(s, k), [k, 1, 0], col, [-9, run + s, 0, 2]);
    run += len;
  });
  const here = mesh();
  box(here, path[0][0], 0.05, path[0][1], 0.96, 0.1, 0.96, '#FFFFFF');
  box(here, path[0][0], 0.15, path[0][1], 0.62, 0.12, 0.62, T.route);

  // ---------- 車 ----------
  const car = (hex, side) => {
    const m = mesh(), w = side ? 0.42 : 0.86, d = side ? 0.86 : 0.42;
    box(m, 0, 0.12, 0, w, 0.22, d, hex);
    box(m, 0, 0.34, 0, w * (side ? 0.88 : 0.52), 0.18, d * (side ? 0.52 : 0.88), '#DCE9F3');
    return m;
  };
  const cars = [
    { m: car('#FFFFFF'), z: 0.72, v: 1.5, ph: 4 }, { m: car('#5B7FA8'), z: 1.72, v: -1.2, ph: 15 }, { m: car('#FFFFFF'), z: 1.72, v: -1.2, ph: 31 },
    { m: car('#5B7FA8', 1), x: 5.85, v: 1, ph: 9 }, { m: car('#FFFFFF', 1), x: 12, v: -0.9, ph: 22 }, { m: car('#FFFFFF'), z: -4.8, v: 1.1, ph: 27 },
  ];

  // ---------- 描き方 ----------
  const VS = `#version 300 es
  layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aCol; layout(location=3) in vec4 aAnim;
  uniform mat4 uVP, uLVP; uniform float uT, uRot; uniform vec3 uOff;
  out vec3 vN, vC, vW; out vec4 vL; out float vKind, vBase;
  void main(){
    vec3 p = aPos, n = aNor;
    if (aAnim.z > .5) {
      float t = clamp((uT - aAnim.x) / .9, 0., 1.) - 1.;
      p.y = aAnim.y + (p.y - aAnim.y) * max(1. + 2.2 * t * t * t + 1.2 * t * t, .001);
    }
    float c = cos(uRot), s = sin(uRot);
    p.xz = vec2(c * p.x + s * p.z, c * p.z - s * p.x);
    if (aAnim.w != 2.) n.xz = vec2(c * n.x + s * n.z, c * n.z - s * n.x);
    p += uOff;
    vW = p; vN = n; vC = aCol; vKind = aAnim.w; vBase = aAnim.y; vL = uLVP * vec4(p, 1.);
    gl_Position = uVP * vec4(p, 1.);
  }`;
  const FS = `#version 300 es
  precision highp float; precision highp sampler2DShadow;
  in vec3 vN, vC, vW; in vec4 vL; in float vKind, vBase;
  uniform sampler2DShadow uShadow; uniform vec3 uL, uMid; uniform float uT, uProg, uFade, uSolid; uniform vec3 uView, uSide, uUp;
  out vec4 o;
  void main(){
    vec3 base = vC;
    float edge = uSolid > .5 ? 1. : 1. - smoothstep(uFade * .55, uFade, length(vW.xz - uMid.xz));
    if (vKind > 1.5 && vKind < 2.5) {
      if (vBase > uProg) discard;
      float f = fract((vBase - uT * .8) / .62) - .5;
      base = mix(base, vec3(1.), 1. - smoothstep(.3, .42, length(vec2(f * 3.1, vN.x))));
      o = vec4(base, 1.) * edge; return;
    }
    vec3 N = normalize(vN), s = vL.xyz * .5 + .5;
    if (uSolid > .5) { o = vec4(base * (.74 + .28 * max(dot(N, uView), 0.)), 1.); return; }
    float ndl = max(dot(N, uL), 0.), sh = 0.;
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++)
      sh += texture(uShadow, vec3(s.xy + vec2(i, j) * .0008, s.z - .0012 - .002 * (1. - ndl)));
    sh /= 9.;
    if (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1.) sh = 1.;
    if (vKind > .5 && vKind < 1.5) {
      float u = abs(N.x) > .5 ? vW.z : vW.x, v = vW.y - .3;
      vec2 q = vec2(u / .34, v / .42), f = fract(q), w = fwidth(q);
      float g = smoothstep(.24, .24 + w.x, f.x) * (1. - smoothstep(.76 - w.x, .76, f.x)) * smoothstep(.3, .3 + w.y, f.y) * (1. - smoothstep(.8 - w.y, .8, f.y));
      base = mix(base, vec3(.74, .84, .93), g * step(0., v) * .75);
    }
    if (vKind > 2.5) base = mix(base, vec3(1.), .45 * smoothstep(.93, 1., sin(vW.x * 1.7 + uT * .8 + sin(vW.z * 5.) * 1.5) * sin(vW.z * 6. + vW.x * .4)));
    if (N.y > .5 && vW.y < .062 && vKind < .5 && base.b > base.r) {
      vec2 g = abs(fract(vW.xz / 1.1) - .5), w = fwidth(vW.xz / 1.1);
      base = mix(base, vec3(.62, .78, 1.), .34 * max(smoothstep(.5 - w.x * 1.2, .5, g.x), smoothstep(.5 - w.y * 1.2, .5, g.y)));
    }
    vec3 sky = mix(uSide, uUp, N.y * .5 + .5);
    vec3 col = base * (sky + ndl * sh * vec3(.36, .29, .17));
    if (N.y < .5) col *= mix(.88, 1., smoothstep(0., .9, vW.y));
    o = vec4(min(col, 1.), 1.) * edge;
  }`;
  const compile = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  const U = {}; for (const k of ['uVP', 'uLVP', 'uT', 'uRot', 'uOff', 'uShadow', 'uL', 'uMid', 'uProg', 'uFade', 'uSolid', 'uView', 'uSide', 'uUp']) U[k] = gl.getUniformLocation(prog, k);

  for (let i = 0; i < pin.p.length; i++) pin.p[i] *= 1.22;
  const upload = (m) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    [[m.p, 3], [m.n, 3], [m.c, 3], [m.a, 4]].forEach(([data, size], i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0);
    });
    return { vao, n: m.p.length / 3 };
  };
  const G = { town: upload(town), pin: upload(pin), route: upload(route), here: upload(here) };
  cars.forEach((c) => (c.g = upload(c.m)));

  const SIZE = 2048, depth = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, depth);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SIZE, SIZE, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);

  // ---------- カメラ ----------
  const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const lookAt = (eye, at) => {
    const z = norm(eye.map((v, i) => v - at[i])), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
  };
  const ortho = (r, nr, f) => [1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - nr), 0, 0, 0, -(f + nr) / (f - nr), 1];
  // sx, sy は、注視点を画面のどこへずらすか（-1〜1）
  const persp = (tan, asp, nr, f, sx, sy) => [1 / (tan * asp), 0, 0, 0, 0, 1 / tan, 0, 0, -sx, -sy, -(f + nr) / (f - nr), -1, 0, 0, (-2 * f * nr) / (f - nr), 0];
  const mul = (a, b) => { const r = new Array(16); for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) r[c * 4 + k] = a[k] * b[c * 4] + a[4 + k] * b[c * 4 + 1] + a[8 + k] * b[c * 4 + 2] + a[12 + k] * b[c * 4 + 3]; return r; };
  const MID = [X, 1.2, Z + 1], L = norm([-0.62, 0.78, 0.42]);
  const LVP = mul(ortho(21, 1, 90), lookAt(L.map((v, i) => MID[i] + v * 45), MID));

  let W = 0, H = 0, quality = 1;
  const resize = () => {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2) * quality;
    W = r.width; H = r.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  };
  let mx = 0, my = 0, px = 0, py = 0, last = 0;
  if (!reduce) window.addEventListener('pointermove', (e) => { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

  const ease = (t) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);
  const put = (g, off = [0, 0, 0], rot = 0) => { gl.uniform3fv(U.uOff, off); gl.uniform1f(U.uRot, rot); gl.bindVertexArray(g.vao); gl.drawArrays(gl.TRIANGLES, 0, g.n); };
  const carAt = (c, t) => { const s = ((((c.v * t + c.ph) % 44) + 44) % 44) - 22; return c.z !== undefined ? [s, 0, c.z] : [c.x, 0, s]; };

  function draw(t) {
    if (!W || !H) return;
    last = t;
    px += (mx - px) * 0.05; py += (my - py) * 0.05;
    const phone = W < 768, far = phone ? 33 : 38, tan = Math.tan((13 * Math.PI) / 180);
    const az = AZ + px * 0.09 - (1 - ease(t / 3)) * 0.28, el = ((36 - py * 2.5) * Math.PI) / 180, dist = far * (1 + (1 - ease(t / 3)) * 0.12);
    const eye = [MID[0] + dist * Math.cos(el) * Math.sin(az), MID[1] + dist * Math.sin(el), MID[2] + dist * Math.cos(el) * Math.cos(az)];
    const VP = mul(persp(phone ? tan * 1.12 : tan, W / H, 4, 120, phone ? -0.04 : 0.1, phone ? 0.06 : 0.02), lookAt(eye, MID));
    const pinT = ease((t - 1.3) / 0.8), pinOff = [X, 3.3 + (1 - pinT) * 7 + Math.sin(t * 1.8) * 0.1 * pinT, Z + 0.2];
    const pinOn = t > 1.3;

    gl.useProgram(prog); gl.enable(gl.DEPTH_TEST);
    gl.uniform1f(U.uT, t); gl.uniform3fv(U.uL, L); gl.uniform3fv(U.uMid, MID); gl.uniformMatrix4fv(U.uLVP, false, LVP);
    gl.uniform1f(U.uFade, phone ? 17 : 23); gl.uniform1f(U.uProg, ease((t - 1.9) / 1.7) * (run + 1)); gl.uniform1f(U.uSolid, 0); gl.uniform1i(U.uShadow, 0); gl.uniform3fv(U.uSide, T.side); gl.uniform3fv(U.uUp, T.up); gl.uniform3fv(U.uView, [Math.sin(az), 0, Math.cos(az)]);
    const solids = () => { put(G.town); cars.forEach((c) => put(c.g, carAt(c, t))); if (t > 1.7) put(G.here); if (pinOn) { gl.uniform1f(U.uSolid, 1); put(G.pin, pinOff, az + Math.sin(t * 0.9) * 0.12); gl.uniform1f(U.uSolid, 0); } };

    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, SIZE, SIZE); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.colorMask(false, false, false, false); gl.uniformMatrix4fv(U.uVP, false, LVP); solids(); gl.colorMask(true, true, true, true);

    gl.bindTexture(gl.TEXTURE_2D, depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(U.uVP, false, VP); solids(); put(G.route);

    // 吹き出しから、お店へ線を引く
    const box0 = stage.getBoundingClientRect();
    for (const c of chips) {
      const on = t > c.show; c.el.classList.toggle('on', on); c.line.classList.toggle('on', on);
      const [x, y, z] = c.to, w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
      const r = c.el.getBoundingClientRect(), left = r.left - box0.left, right = left + r.width;
      const tx = ((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w * 0.5 + 0.5) * W, ty = (0.5 - (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w * 0.5) * H;
      c.line.setAttribute('x1', tx > right ? right : left); c.line.setAttribute('y1', r.top - box0.top + r.height / 2);
      c.line.setAttribute('x2', tx); c.line.setAttribute('y2', ty);
    }
    card.classList.toggle('on', t > +card.dataset.show);
  }

  new ResizeObserver(() => { resize(); draw(last); }).observe(canvas);
  resize();
  if (reduce) { draw(60); return; }
  let visible = true, start = null, prev = 0, frames = 0, spent = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; prev = 0; }).observe(stage);
  requestAnimationFrame(function loop(now) {
    if (dead) return;
    requestAnimationFrame(loop);
    if (!visible || document.hidden) { prev = 0; return; }
    if (prev && now - prev < 15) return;
    if (start === null) start = now;
    if (prev && quality === 1 && now - start > 1500) {
      spent += now - prev; frames++;
      if (frames === 45) { if (spent / frames > 30) { quality = 0.6; resize(); } frames = spent = 0; }
    }
    prev = now;
    draw((now - start) / 1000);
  });
  }
})();
