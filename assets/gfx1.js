
window.makeGFX = function (cv){
  const gl = cv.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'}); if (!gl) return null;
  const HEAD = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uR; uniform float uT; uniform vec3 uKey, uSky, uL; uniform vec4 uP[6]; uniform vec3 uC[6];
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return noise(p) * .5 + noise(p * 2.03 + 7.1) * .28 + noise(p * 4.1 + 3.7) * .15; }

vec3 points(vec2 p, vec3 n, float gloss){ vec3 o = vec3(0); for (int i = 0; i < 6; i++){ if (uP[i].w <= 0.) continue; vec3 d = vec3(uP[i].xy - p, uP[i].z); float q = dot(d, d); d = normalize(d); float a = uP[i].w / (1. + q / (uP[i].z * uP[i].z * 2.2)); a *= a; o += uC[i] * a * (max(dot(n, d), 0.) + gloss * pow(max(dot(n, normalize(d + vec3(0, 0, 1))), 0.), 30.) * 1.6); } return o; }
`;
  const QV = `uniform vec4 uQ; uniform float uA; out vec2 uv, p; void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); uv = c; vec2 q = (c - .5) * uQ.zw; float s = sin(uA), k = cos(uA); p = uQ.xy + vec2(q.x * k - q.y * s, q.x * s + q.y * k); gl_Position = vec4(p / uR * vec2(2, -2) + vec2(-1, 1), 0, 1); }`;
  const FV = `out vec2 uv; void main(){ uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(uv * 2. - 1., 0, 1); }`;
  const progs = [];
  function prog(v, f){
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]){ const h = gl.createShader(t); gl.shaderSource(h, HEAD + s); gl.compileShader(h); gl.attachShader(p, h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--){ const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } const o = {p, u}; progs.push(o); return o;
  }
  let P, err = null;
  try { P = {

    bg: prog(FV, `in vec2 uv; out vec4 o; uniform sampler2D T, T2; uniform vec2 uF; uniform float uH, uZoom, uMix, uLift; uniform vec2 uTilt;
      vec3 pic(vec2 q){ vec3 a = texture(T, q).rgb; return uMix < 1. ? mix(texture(T2, q).rgb, a, uMix) : a; }
      void main(){ vec2 p = vec2(uv.x, 1. - uv.y), px = p * uR; float y = px.y / uH; vec2 q = vec2(px.x / uR.x, y);
        float sky = smoothstep(.95, .35, y); vec2 w = vec2(fbm(q * 3. + uT * .03), fbm(q * 3. + 9. - uT * .025)) - .46;
        vec2 t = (q - .5) * uF * .94 + .5 + uTilt * mix(.022, .006, sky) + w * .014 * sky; vec3 c = pic(t) * uLift;
        if (uZoom > .002){ vec2 d = (vec2(.5, .4) - t) * uZoom * .5; vec3 s = c; for (int i = 1; i < 12; i++) s += pic(t + d * (float(i) + hash(px + uT)) / 12.); c = s / 12.; }
        c += uSky * pow(fbm(q * vec2(2.2, 3.4) + vec2(uT * .02, -uT * .012) + w), 3.) * .55 * sky;
        vec2 s = px - vec2(uR.x * .12, -uR.y * .1); float a = atan(s.x, s.y), r = length(s) / uR.y;
        float ray = pow(noise(vec2(a * 9. + uT * .07, uT * .05)), 2.5) * .7 + pow(noise(vec2(a * 23. - uT * .05, 3.)), 3.) * .5;
        c += uKey * ray * exp(-r * 1.9) * .42;
        c += points(px, vec3(0, 0, 1), 0.) * .12; o = vec4(mix(c, vec3(.05, .06, .17), smoothstep(.93, 1.06, y)), 1); }`),

    dust: prog(`uniform vec4 uW; uniform float uS, uZ; out float f; out float a; flat out float k; void main(){ float i = float(gl_VertexID), d = hash(vec2(i, 1.7)); d = .25 + d * d * 1.5; k = i;
        vec2 p = vec2(hash(vec2(i, 3.1)), hash(vec2(i, 5.3))) * (uR + 80.) + uW.xy * uT * d + vec2(sin(uT * (.3 + d * .4) + i), cos(uT * .37 + i * 2.)) * uW.z; p = mod(p, uR + 80.) - 40.;
        f = d; a = .5 + .5 * sin(uT * (.8 + d) + i * 3.); gl_Position = vec4(p / uR * vec2(2, -2) + vec2(-1, 1), 0, 1); gl_PointSize = uS * (1. + d * d * 2.2) * uZ; }`,
      `in float f, a; flat in float k; out vec4 o; uniform vec3 uD; uniform float uBox; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = length(q), m;
        if (uBox > .5){ float s = sin(uT + k), c = cos(uT + k); q = mat2(c, s, -s, c) * q; m = smoothstep(.72, .6, max(abs(q.x), abs(q.y))) * (.5 + .5 * step(0., q.x + q.y)); }
        else m = f > 1.2 ? smoothstep(1., .82, r) * (.35 + .65 * smoothstep(.3, .95, r)) * .5 : exp(-r * r * 4.) * smoothstep(1., .7, r);
        o = vec4(uD * m * (.25 + .6 * a) * (f > 1.2 ? .35 : 1.), 0); }`),

    tray: prog(QV, `in vec2 uv, p; out vec4 o; uniform vec2 uO, uG; uniform float uCell, uV, uHot; uniform vec3 uMet, uTrim; uniform float uS[30];
      float box(vec2 q, vec2 b, float r){ q = abs(q) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
      float plate(vec2 q){ return box(q - uO - uG * uCell * .5, uG * uCell * .5 + 5., uCell * .3); }
      float well(vec2 q){ vec2 c = clamp(floor((q - uO) / uCell), vec2(0), uG - 1.); return box(q - uO - (c + .5) * uCell, vec2(uCell * .5 - 3.), uCell * .2); }
      float H(vec2 q){ return smoothstep(.5, -3.5, plate(q)) * 3.2 - smoothstep(1., -4.5, well(q)) * 4.2; }
      void main(){ float d = plate(p); if (d > 14.) discard; float e = .6; vec3 n = normalize(vec3(H(p - vec2(e, 0)) - H(p + vec2(e, 0)), H(p - vec2(0, e)) - H(p + vec2(0, e)), 1.5));
        vec2 c = clamp(floor((p - uO) / uCell), vec2(0), uG - 1.); float s = uS[int(c.y * uG.x + c.x)], w = well(p), in_ = smoothstep(.6, -1.2, w); vec2 q = (p - uO) / uCell - c - .5;
        float brush = noise(vec2(p.x * .09, p.y * 2.6)) * .6 + noise(p * 1.7) * .4; n.xy += (brush - .5) * mix(.16, .05, in_); n = normalize(n);
        vec2 g2 = (p - uO) / uCell, gi = floor(g2 + .5), gd = (g2 - gi) * uCell; float bolt = length(gd), scuff = smoothstep(.62, .8, noise(p * .11) * .7 + noise(p * .9) * .3);
        vec3 metal = uMet * (.8 + .3 * brush) * (1. - scuff * .16), glass = .02 + uMet * .17 + .016 * smoothstep(-.35, .5, q.y);
        metal *= 1. - .55 * smoothstep(3.4, 2.8, bolt) + .75 * smoothstep(2.5, 1.9, bolt) * (.7 - .12 * (gd.x + gd.y));
        metal = mix(metal, uTrim * (.8 + .25 * brush), smoothstep(1.1, .5, abs(d + 2.6)) * .8);
        float lid = step(s, .5), want = step(1.5, s) * step(s, 2.5), gold = step(2.5, s); glass = mix(glass, vec3(.56, .36, .09), want * (.5 + .1 * sin(uT * 3.)) * smoothstep(.9, .1, length(q)) + want * .15); glass = mix(glass, vec3(.42, .2, .06), gold * .6); glass = mix(glass, vec3(.05, .055, .12), lid * .7);
        vec3 k = normalize(vec3(uL.xy, .75)), a = mix(metal, glass, in_); float sh = smoothstep(-9., 1.5, well(p + uL.xy * 7.)) * in_;
        float dif = max(dot(n, k), 0.), sp = pow(max(dot(n, normalize(k + vec3(0, 0, 1))), 0.), mix(26., 70., in_));
        vec3 col = a * (.42 + uSky * .22 + uKey * dif * 1.05) * (1. - sh * .62) + uKey * sp * mix(.34, .3, in_) * (1. - sh); col += uSky * pow(1. - n.z, 1.5) * .55 * max(0., n.y * .8 + .3);
        col += in_ * uKey * .1 * .35 * smoothstep(.06, 0., abs(q.x + q.y * .55 - fract(uT * .045 + c.x * .07 + c.y * .04) * 5. + 2.5) - .07) * (1. - lid);
        col += points(p, n, 1.) * (a * 2.4 + .05); col += want * in_ * vec3(1., .72, .2) * smoothstep(-4.5, -.5, w) * .75; col += uHot * vec3(1., .5, .12) * smoothstep(4., -2., abs(w)) * (.5 + .3 * sin(uT * 12.));
        float al = smoothstep(.6, -.6, d), dark = smoothstep(14., 0., d) * .42; al *= mix(.98, .9, in_); o = vec4(col * al, max(al, dark)) * uV; }`),

    item: prog(QV, `in vec2 uv, p; out vec4 o; uniform sampler2D T, N; uniform int uM; uniform float uV, uE, uSd, uB; uniform vec4 uK;
      void main(){ vec2 t = uv;
        if (uM == 0){ t = (uv - .5) * 1.5 + .5; vec2 x = max(-t, t - 1.); float a = 0.; for (int i = 0; i < 8; i++){ float g = float(i) * .785; a += textureLod(T, t + vec2(cos(g), sin(g)) * uB, 3.2).a; } o = vec4(0, 0, 0, a / 8. * smoothstep(.2, -.02, max(x.x, x.y)) * uV); return; }
        if (p.x < uK.x || p.y < uK.y || p.x > uK.z || p.y > uK.w) discard;
        if (uM == 2){ vec4 c = textureLod(T, vec2(uv.x + (noise(p * .35) - .5) * .03, 1. - uv.y), 1.6); o = c * uV * smoothstep(.34, .0, uv.y); return; }
        vec4 m = texture(N, t); t -= uL.xy * (m.b - .35) * .016; vec4 c = texture(T, t); if (c.a < .004) discard; m = texture(N, t); vec2 g = m.xy * 2. - 1.; vec3 n = normalize(vec3(g, sqrt(max(.04, 1. - dot(g, g)))));
        vec3 k = normalize(vec3(uL.xy, .7)); float l = dot(c.rgb, vec3(.3, .6, .1)) / max(c.a, .01), sat = (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))) / max(c.a, .01);
        vec3 col = c.rgb * (mix(vec3(1), uKey, .35) * (.6 + .44 * max(dot(n, k), 0.)) + uSky * .05);
        col += c.a * uKey * pow(max(dot(n, normalize(k + vec3(0, 0, 1.1))), 0.), 70.) * (.05 + .34 * l * l);
        col += c.a * uSky * pow(1. - n.z, 1.6) * max(0., dot(normalize(n.xy + .0001), vec2(.75, .35))) * .4;
        col += (c.rgb * 1.7 + c.a * .06) * points(p, n, .8); col += c.rgb * uE * smoothstep(.35, .95, sat) * l * .6 * (.4 + .6 * sin(uT * 2.2 + uSd));
        if (uM == 3) col = c.rgb * .9 + c.a * uKey * .12 * pow(max(dot(n, k), 0.), 6.); o = vec4(col, c.a) * uV; }`),
    nrm: prog(FV, `in vec2 uv; out vec4 o; uniform sampler2D T; float L(vec2 u){ vec4 c = textureLod(T, u, 1.4); return dot(c.rgb, vec3(.3, .6, .1)); }
      void main(){ vec2 g = vec2(0); float h = 0.; for (int j = 1; j < 5; j++) for (int i = 0; i < 12; i++){ float a = float(i) * .5236 + float(j); vec2 d = vec2(cos(a), sin(a)); float r = float(j) * .05, v = textureLod(T, uv + d * r, 2.4).a; g += d * v * (1.25 - r * 2.); h += v; }
        float e = .008; vec2 f = vec2(L(uv + vec2(e, 0)) - L(uv - vec2(e, 0)), L(uv + vec2(0, e)) - L(uv - vec2(0, e))); g = -g * .085 - f * .85; g /= max(1., length(g) * 1.06); o = vec4(g * .5 + .5, h / 48., 1); }`),
    down: prog(FV, `in vec2 uv; out vec4 o; uniform sampler2D T; uniform vec2 uX; uniform float uTh; void main(){ vec3 c = vec3(0); for (int i = -1; i < 2; i += 2) for (int j = -1; j < 2; j += 2) c += texture(T, uv + uX * vec2(i, j)).rgb; c *= .25; float l = max(c.r, max(c.g, c.b)); o = vec4(c * smoothstep(uTh, uTh + .3, l), 1); }`),
    blur: prog(FV, `in vec2 uv; out vec4 o; uniform sampler2D T; uniform vec2 uX; void main(){ vec3 c = texture(T, uv).rgb * .227; c += (texture(T, uv + uX * 1.385).rgb + texture(T, uv - uX * 1.385).rgb) * .316 + (texture(T, uv + uX * 3.23).rgb + texture(T, uv - uX * 3.23).rgb) * .0703; o = vec4(c, 1); }`),

    post: prog(FV, `in vec2 uv; out vec4 o; uniform sampler2D T, B, B2; uniform float uBl; void main(){ vec3 c = texture(T, uv).rgb; c += (texture(B, uv).rgb * .5 + texture(B2, uv).rgb * .55) * uBl; float l = dot(c, vec3(.3, .6, .1));
        c = mix(c * vec3(.94, .98, 1.1), c * vec3(1.05, 1.01, .95), smoothstep(.1, .75, l)); c = mix(vec3(l), c, 1.16); c = c / (1. + max(vec3(0), c - .72) * .75); c = mix(c, c * c * (3. - 2. * c), .22);
        vec2 q = uv - .5; c *= 1. - dot(q, q) * .42; c += (hash(uv * uR + fract(uT)) - .5) * .018; o = vec4(c, 1); }`)}; } catch (e){ err = e; }
  if (err){ console.warn('GFX', err.message); return null; }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);

  const MT = [[[.17, .26, .4], [.85, .38, .08]], [[.33, .31, .42], [.9, .5, .14]], [[.38, .22, .165], [.95, .55, .2]], [[.14, .32, .31], [.85, .66, .28]], [[.27, .4, .5], [.5, .9, 1]], [[.3, .185, .265], [1, .5, .5]], [[.265, .225, .165], [.95, .55, .12]], [[.19, .12, .31], [.66, .32, 1]]];
  const PL = [
    [[1, .94, .82], [.36, .6, 1], [3, -5, 8, 5, [.7, .88, 1], 0]], [[1, .84, .64], [.62, .48, 1], [5, -7, 10, 6, [1, .82, .5], 0]], [[1, .8, .6], [.95, .46, .36], [70, 9, 12, 5, [1, .72, .45], 0]], [[1, .95, .78], [.3, .9, .78], [0, -9, 9, 5, [.6, 1, .85], 0]],
    [[.9, .97, 1], [.36, .84, 1], [9, 34, 14, 7, [.85, .96, 1], 0]], [[1, .84, .86], [1, .46, .8], [2, -18, 16, 9, [1, .65, .85], 0]], [[1, .84, .55], [.9, .6, .3], [8, -26, 14, 5, [1, .62, .22], 0]], [[.96, .86, 1], [.62, .4, 1], [0, -16, 5, 7, [.75, .5, 1], 1]]];
  const tex = new Map(), px = (w, h, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t; };
  const target = (w, h) => { const t = px(w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return {t, f, w, h}; };
  const kill = o => { if (o){ gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); } };
  const upload = (im, mip) => { const t = px(0, 0, mip); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t; };
  let W = 1, H = 1, scale = 1, cur = null, sc, b1, b2, b3, b4, bgA = null, bgB = null, bgMix = 1, bgSrc = '', asp = .66, full = 0;
  const bind = (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); };
  const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3), quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  const pass = (pr, to) => { use(pr); gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : cv.width, to ? to.h : cv.height); };
  let F = {t: 0, key: PL[0][0], sky: PL[0][1], L: [-.5, -.6, 1], P: new Float32Array(24), C: new Float32Array(18)};
  function use(pr){ gl.useProgram(pr.p); cur = pr.u; const u = pr.u; if (u.uR) gl.uniform2f(u.uR, W, H); if (u.uT) gl.uniform1f(u.uT, F.t); if (u.uKey) gl.uniform3fv(u.uKey, F.key); if (u.uSky) gl.uniform3fv(u.uSky, F.sky); if (u.uL) gl.uniform3fv(u.uL, F.L); if (u.uP) gl.uniform4fv(u.uP, F.P); if (u.uC) gl.uniform3fv(u.uC, F.C); if (u.T) gl.uniform1i(u.T, 0); for (const k of ['N', 'T2', 'B']) if (u[k]) gl.uniform1i(u[k], 1); if (u.B2) gl.uniform1i(u.B2, 2); }
  function sprite(im){
    let s = tex.get(im.src); if (s || !im.complete || !im.naturalWidth) return s; const t = upload(im, true), n = target(192, 192);
    gl.disable(gl.BLEND); pass(P.nrm, n); bind(0, t); tri(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); s = {t, n: n.t}; tex.set(im.src, s); return s;
  }
  const api = {
    lost: false, scale: 1,
    resize(w, h, d){ W = w; H = h; scale = d; api.scale = d; const a = Math.max(2, Math.round(w * d)), b = Math.max(2, Math.round(h * d)); if (cv.width === a && cv.height === b && sc) return; cv.width = a; cv.height = b; [sc, b1, b2, b3, b4].forEach(kill); sc = target(a, b); const q = k => [Math.max(2, a / k | 0), Math.max(2, b / k | 0)]; b1 = target(...q(4)); b2 = target(...q(4)); b3 = target(...q(10)); b4 = target(...q(10)); },
    sprite,
    frame(o){ // o: {t, dt, planet, bg, items, board, lights, zoom, shake, light}
      if (api.lost || !sc) return; F.t = o.t % 3600; const pl = PL[o.planet] || PL[0], e = Math.min(1, o.dt * 3); F.key = F.key.map((v, i) => v + (pl[0][i] - v) * e); F.sky = F.sky.map((v, i) => v + (pl[1][i] - v) * e); const mt = MT[o.planet] || MT[0]; F.met = F.met ? F.met.map((v, i) => v + (mt[i / 3 | 0][i % 3] - v) * e) : mt.flat();
      F.L = [-.42 + Math.sin(o.t * .5) * .3 + o.light[0], -.62 + Math.cos(o.t * .37) * .16 + o.light[1], 1]; F.P.fill(0); o.lights.slice(0, 6).forEach((l, i) => { F.P.set([l.x, l.y, l.z || 46, l.i], i * 4); F.C.set(l.c, i * 3); });
      if (o.bg.complete && o.bg.naturalWidth && o.bg.src !== bgSrc){ bgSrc = o.bg.src; asp = o.bg.naturalWidth / o.bg.naturalHeight; if (bgB) gl.deleteTexture(bgB); bgB = bgA; bgA = upload(o.bg, false); bgMix = bgB ? 0 : 1; } bgMix = Math.min(1, bgMix + o.dt * 1.6);
      for (const i of o.items) sprite(i.im);
      gl.disable(gl.BLEND); pass(P.bg, sc); if (bgA){ bind(1, bgB || bgA); bind(0, bgA); } full += ((o.full ? 1 : 0) - full) * Math.min(1, o.dt * 6); const bh = H - (W > H * 1.2 ? 0 : Math.min(150, H * .2)) * (1 - full), a = W / bh; gl.uniform2f(cur.uF, a > asp ? 1 : a / asp, a > asp ? asp / a : 1); gl.uniform1f(cur.uH, bh); gl.uniform1f(cur.uZoom, o.zoom); gl.uniform1f(cur.uLift, 1.14 + full * .7); gl.uniform1f(cur.uMix, bgMix); gl.uniform2f(cur.uTilt, F.L[0] + .42, F.L[1] + .62); tri();
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const D = pl[2];
      const dust = (n, z) => { pass(P.dust, sc); gl.uniform4f(cur.uW, D[0] * z, D[1] * z, D[2], 0); gl.uniform1f(cur.uS, D[3] * scale); gl.uniform1f(cur.uZ, z); gl.uniform3fv(cur.uD, D[4]); gl.uniform1f(cur.uBox, D[5]); gl.drawArrays(gl.POINTS, 0, n); }; dust(54, 1);
      const B = o.board; if (B.v > .01){
        const sx = o.shake[0], sy = o.shake[1]; pass(P.tray, sc); const w = B.cell * B.cols, h = B.cell * B.rows; gl.uniform4f(cur.uQ, B.x + w / 2 + sx, B.y + h / 2 + sy, w + 40, h + 40); gl.uniform1f(cur.uA, 0); gl.uniform2f(cur.uO, B.x + sx, B.y + sy); gl.uniform2f(cur.uG, B.cols, B.rows); gl.uniform1f(cur.uCell, B.cell); gl.uniform1f(cur.uV, B.v); gl.uniform1f(cur.uHot, B.hot); gl.uniform3fv(cur.uMet, F.met.slice(0, 3)); gl.uniform3fv(cur.uTrim, F.met.slice(3)); gl.uniform1fv(cur.uS, B.state); quad();
        pass(P.item, sc); gl.uniform1f(cur.uA, 0); const all = [0, 0, W, H], lx = -F.L[0], ly = -F.L[1];
        const draw = (i, m, x, y, w, h, v) => { const s = tex.get(i.im.src); if (!s) return; bind(1, s.n); bind(0, s.t); gl.uniform1i(cur.uM, m); gl.uniform4f(cur.uQ, x + sx, y + sy, w, h); gl.uniform1f(cur.uV, v * B.v); quad(); };
        const one = (i, top) => { const z = i.z || 0, w = i.s * (i.sx || 1), h = i.s * (i.sy || 1), k = i.clip ? [i.clip[0] + sx, i.clip[1] + sy, i.clip[2] + sx, i.clip[3] + sy] : all; gl.uniform4fv(cur.uK, k); gl.uniform1f(cur.uE, i.e || 0); gl.uniform1f(cur.uSd, i.x * .1 + i.y * .07);
          if (top !== 1 && !i.over){ gl.uniform1f(cur.uB, .03 + z * .0016); draw(i, 0, i.x + lx * (6 + z * .5), i.gy + ly * (5 + z * .55), w * 1.5, h * 1.44, Math.max(.16, .66 - z * .006) * (i.a ?? 1)); if (i.clip && z < 30) draw(i, 2, i.x, i.gy + h * .93 + z * .8, w, h, .5 * (1 - z / 30)); }
          if (top !== 0) draw(i, i.over ? 3 : 1, i.x, i.y, w, h, i.a ?? 1); };
        for (const i of o.items) if (!i.top) one(i, 0); for (const i of o.items) if (!i.top) one(i, 1); for (const i of o.items) if (i.top) one(i);
      }
      dust(9, 2.4);
      gl.disable(gl.BLEND); pass(P.down, b1); bind(0, sc.t); gl.uniform2f(cur.uX, 1 / sc.w, 1 / sc.h); gl.uniform1f(cur.uTh, .8); tri(); const bl = (s, d, x, y) => { pass(P.blur, d); bind(0, s.t); gl.uniform2f(cur.uX, x / s.w, y / s.h); tri(); }; bl(b1, b2, 1, 0); bl(b2, b1, 0, 1);
      pass(P.down, b3); bind(0, b1.t); gl.uniform2f(cur.uX, 1 / b1.w, 1 / b1.h); gl.uniform1f(cur.uTh, -.4); tri(); bl(b3, b4, 1.3, 0); bl(b4, b3, 0, 1.3);
      pass(P.post, null); bind(2, b3.t); bind(1, b1.t); bind(0, sc.t); gl.uniform1f(cur.uBl, .6); tri();
    }};
  return api;
};
