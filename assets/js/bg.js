// ページ全体の背景：パステルの「色の帯」（WebGL）
// ・トップから最後まで途切れずに流れる（canvas は画面に固定）
// ・スクロールにつれて帯が少しずつ下から上へ送られ、料金〜お問い合わせに近づくと暖色が増える
// ・prefers-reduced-motion では止める／WebGL が使えなければ静止画の帯（CSS）に切り替える
(function () {
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uScroll, uWarm, uDpr;

const vec3 BASE = vec3(0.992, 0.988, 0.980);
const vec3 SKY = vec3(0.56, 0.80, 0.96);
const vec3 MINT = vec3(0.60, 0.89, 0.80);
const vec3 LAV = vec3(0.80, 0.77, 0.97);
const vec3 PEACH = vec3(1.00, 0.80, 0.66);
const vec3 ORANGE = vec3(1.00, 0.48, 0.20);
const vec3 LEMON = vec3(1.00, 0.91, 0.58);

vec3 pal(float k){
  k = fract(k) * 5.0;
  if (k < 1.0) return SKY;
  if (k < 2.0) return MINT;
  if (k < 3.0) return LAV;
  if (k < 4.0) return LEMON;
  return SKY;
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main(){
  vec2 frag = gl_FragCoord.xy;
  float px = 1.5 / uRes.y;
  vec2 p = (frag - 0.5 * uRes) / uRes.y;
  p.y -= uScroll * 0.35;                       // スクロールで帯を送る
  float a = -0.32; p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
  float t = uTime;
  vec3 col = BASE;
  for (int i = 0; i < 6; i++){
    float fi = float(i);
    // 帯は縦に繰り返す（ページを送っても途切れない）
    float period = 1.41;
    float y0 = -0.62 + fi * 0.235;
    float y = y0 + 0.07 * sin(p.x * 1.4 + t * 0.22 + fi * 1.9) + 0.035 * sin(p.x * 3.3 - t * 0.17 + fi * 4.1);
    float d = mod(p.y - y + period * 0.5, period) - period * 0.5;
    float w = 0.048 + 0.022 * sin(fi * 2.7 + 1.0);
    col *= 1.0 - smoothstep(w + 0.07, w - 0.01, abs(d + 0.025)) * 0.07;
    vec3 c = mix(pal(fi * 0.2 + 0.02), pal(fi * 0.2 + 0.21), smoothstep(-1.2, 1.2, p.x));
    c = mix(c, PEACH, uWarm * 0.75);            // 料金・お問い合わせに近づくと温かく
    if (i == 2) c = mix(ORANGE, PEACH, smoothstep(-1.0, 1.0, p.x));
    c = mix(c, vec3(1.0), smoothstep(-w, w, d) * 0.28);
    col = mix(col, c, smoothstep(w + px, w - px, abs(d)));
  }
  // ヘッダーの文字が読めるよう、上端を白寄りに
  float top = 1.0 - (uRes.y - frag.y) / (96.0 * uDpr);
  col = mix(col, BASE, smoothstep(0.0, 1.0, top) * 0.88);
  col += (hash(frag + fract(t) * 91.0) - 0.5) * 0.018;
  gl_FragColor = vec4(col, 1.0);
}`;

  const canvas = document.getElementById('bg');
  if (!canvas) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let gl = null;
  try { gl = canvas.getContext('webgl', { antialias: false }); } catch (e) {}
  if (!gl) { document.documentElement.classList.add('no-webgl'); return; }
  const sh = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
  } catch (e) {
    console.warn('WebGL: 静止画に切り替えます', e);
    document.documentElement.classList.add('no-webgl');
    return;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = {};
  ['uRes', 'uTime', 'uScroll', 'uWarm', 'uDpr'].forEach(n => (u[n] = gl.getUniformLocation(prog, n)));

  const dpr = () => Math.min(window.devicePixelRatio || 1, 1.5);
  function resize() {
    const w = Math.round(canvas.clientWidth * dpr()), h = Math.round(canvas.clientHeight * dpr());
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
  }

  // 暖色にする区間（data-warm の付いたセクション）
  const warmZones = [...document.querySelectorAll('[data-warm]')];
  let warm = 0;
  function targetWarm() {
    const mid = window.innerHeight * 0.5;
    let w = 0;
    for (const el of warmZones) {
      const r = el.getBoundingClientRect();
      const inside = Math.min(mid - r.top, r.bottom - mid);
      w = Math.max(w, Math.min(1, Math.max(0, (inside + 200) / 400)));
    }
    return w;
  }

  let running = !document.hidden, raf = 0;
  const t0 = performance.now() - 20000;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; loop(); });

  function draw(now) {
    resize();
    warm += (targetWarm() - warm) * (reduce ? 1 : 0.05);
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform1f(u.uTime, reduce ? 20 : (now - t0) / 1000);
    gl.uniform1f(u.uScroll, window.scrollY / window.innerHeight);
    gl.uniform1f(u.uWarm, warm);
    gl.uniform1f(u.uDpr, dpr());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop() {
    cancelAnimationFrame(raf);
    if (!running) return;
    raf = requestAnimationFrame(now => { draw(now); if (!reduce) loop(); });
  }
  if (reduce) {
    // 動きを減らす設定：時間では動かさず、スクロールと画面の大きさが変わったときだけ描き直す
    const redraw = () => requestAnimationFrame(draw);
    window.addEventListener('scroll', redraw, { passive: true });
    window.addEventListener('resize', redraw);
  }
  canvas.classList.add('is-ready');
  loop();
})();
