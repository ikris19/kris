/* ============================================================
   The 3D lotus. No library: petals, stem and light are drawn by the
   graphics card, straight from the formulas below.

   await Lotus(canvas, { still }) gives { point, near, pulse, run }
   or null when the device can't draw it (a picture is used instead).
   ============================================================ */
window.Lotus = async (canvas, { still = false } = {}) => {

    /* ring by ring, from the heart outwards:
       petals, angle at the base, angle at the tip (0 = straight up), length, width */
    const RINGS = [
        [6, 0.98, 0.02, 0.52, 0.165],
        [7, 1.04, 0.10, 0.74, 0.205],
        [8, 1.22, 0.30, 0.90, 0.235],
        [8, 1.42, 0.58, 1.00, 0.255],
        [9, 1.62, 0.98, 1.02, 0.255]
    ];
    const SCALE = 0.80, HEAD = -0.40, ROOT = -0.955, TILT = 0.56;

    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !still });
    if (!gl) return null;

    /* ── Shaders ── */
    const COMMON = `
        precision highp float;
        uniform float time, open, grow, wave, wide, dpr;
        uniform mat3 turn;
        vec2 stem(float s) { return vec2(.085 * sin(s * 6.283) * (1. - s * .45), ${((ROOT - HEAD) / SCALE).toFixed(4)} * (1. - s)); }
        vec4 place(vec3 p) { return vec4(p.x * ${SCALE}, p.y * ${SCALE} + ${HEAD} * (1. - p.z * .16), -p.z * .3, 1. - p.z * .16); }
        float size() { return mix(.16, 1., smoothstep(.1, 1., grow)); }
        vec3 head(vec3 p) { return turn * p * size() + vec3(stem(grow), 0.); }
    `;
    const PETAL_V = COMMON + `
        attribute vec2 uv;      // across (-1..1), along (0..1)
        attribute vec4 shape;   // base angle, tip angle, length, width
        attribute vec4 who;     // direction, ring (0..1), random, leaf height (0 = petal)
        varying vec3 N, P; varying vec2 U; varying vec3 W;
        float o;
        float angle(float v) {
            float bud = .80 - 1.62 * v;
            float full = mix(shape.x, shape.y, v) + .22 * smoothstep(.70, 1., v);
            return mix(bud, full, o);
        }
        vec3 at(float u, float v) {
            float r = .035 + .06 * who.y, y = 0., ds = v / 8.;
            for (int i = 0; i < 8; i++) { float a = angle((float(i) + .5) * ds); r += sin(a) * ds * shape.z; y += cos(a) * ds * shape.z; }
            float a = angle(v), w = shape.w * pow(v, .72) * pow(max(1. - v, 0.), .78) / .362 * mix(.86, 1., clamp(o, 0., 1.));
            float cup = w * u * u * mix(.95, .62, clamp(o, 0., 1.)) + .008 * sin(u * 5. + v * 9. + who.z * 20.) * v;
            r -= cos(a) * cup; y += sin(a) * cup;
            return vec3(r, y, w * u);
        }
        void main() {
            float leaf = step(.001, who.w);
            // outer petals open first, each a little out of step with its neighbours
            float mine = clamp(open * 1.75 - (1. - who.y) * .55 - who.z * .20, 0., 1.);
            mine = mine * mine * (3. - 2. * mine);
            float air = sin(time * .9 + who.z * 6.283 + who.y * 2.) * .022 + sin(time * .53 + who.x) * .016;
            o = mix(mine + (air + wide * .10) * mine, smoothstep(who.w, who.w + .35, grow) * (1. + air * 2.), leaf);
            float u = uv.x, v = uv.y, vn = clamp(v, .03, .95);
            vec3 p = at(u, v), n = cross(at(u + .02, vn) - at(u - .02, vn), at(u, vn + .02) - at(u, vn - .02));
            float c = cos(who.x), s = sin(who.x);
            mat3 dir = mat3(c, 0., s, 0., 1., 0., -s, 0., c);
            p = dir * p; n = normalize(dir * n);
            U = uv; W = vec3(who.y, who.z, leaf); P = p;
            if (leaf > .5) { p = p * smoothstep(who.w, who.w + .4, grow) + vec3(stem(who.w), 0.); N = n; }
            else { p = head(p); N = turn * n; }
            gl_Position = place(p);
        }`;
    const PETAL_F = `
        precision highp float;
        uniform float open, wave, wide;
        varying vec3 N, P; varying vec2 U; varying vec3 W;
        void main() {
            vec3 n = normalize(N); float inside = step(0., n.z); n *= inside * 2. - 1.;
            float u = abs(U.x), v = U.y, ring = W.x;
            float light = .5 + .5 * dot(n, normalize(vec3(-.35, .80, .50)));
            float shine = pow(max(dot(n, normalize(vec3(-.28, .62, .74))), 0.), 22.);
            float rim = pow(1. - n.z, 2.6);
            float vein = smoothstep(.55, 1., cos(U.x * (15. + 9. * v) + sin(v * 5.) * .3)) * (1. - u) * smoothstep(.04, .3, v) * (1. - smoothstep(.72, .98, v));
            float edge = smoothstep(.80, 1., u) + smoothstep(.90, 1., v);
            vec3 c;
            if (W.z > .5) {
                c = mix(vec3(.05, .30, .20), vec3(.22, .74, .46), v) * (.35 + .95 * light);
                c += vec3(.30, .95, .60) * (edge * .30 + rim * .30 + vein * .10 + smoothstep(.90, 1., 1. - u) * .18);
            } else {
                vec3 base = mix(vec3(1., .84, .66), vec3(1., .66, .70), ring);
                vec3 body = mix(vec3(1., .58, .74), vec3(.90, .30, .62), ring);
                vec3 tip = mix(vec3(1., .84, .90), vec3(1., .60, .82), ring);
                c = mix(base, body, smoothstep(.02, .46, v));
                c = mix(c, tip, smoothstep(.50, 1., v));
                c *= mix(vec3(.54, .20, .44), vec3(1.05, 1., 1.02), light * light * (.62 + .38 * smoothstep(0., .40, v)) + .06);
                c *= mix(.90, 1., inside);
                c += vec3(1., .78, .92) * shine * .30;
                c += vec3(1., .46, .86) * rim * .30;
                c += vec3(1., .80, .92) * (edge * .20 + vein * .085);
                // warm light from the heart, seen through the petals
                c += vec3(1., .60, .24) * exp(-length(P) * 3.6) * (.62 + .4 * wide) * open;
                // a soft wave of light that travels from the heart to the tips
                float d = length(P) - wave;
                c += vec3(1., .72, .80) * exp(-d * d * 38.) * .42 * (1. - smoothstep(1., 1.5, wave));
            }
            gl_FragColor = vec4(c, 1.);
        }`;
    /* stem, seed pod and stamen threads */
    const SOLID_V = COMMON + `
        attribute vec3 pos, nor; attribute vec2 kind;   // 0 stem, 1 pod, 2 thread; second value: height
        varying vec3 N; varying vec2 K; varying float D;
        void main() {
            K = kind; D = 0.;
            vec3 p = pos;
            if (kind.x < .5) { float s = kind.y * grow * .93; p = vec3(stem(s), 0.) + pos * mix(1.25, .85, kind.y); N = nor; D = s; }
            else {
                float o = smoothstep(.45, 1., open);
                if (kind.x > 1.5) { p.xz *= mix(.35, 1., o) * (1. + .05 * sin(time * 1.3 + pos.x * 30.) * kind.y); p.y *= mix(.6, 1., o); }
                else p.xz *= mix(.30, 1., o);   // the heart widens as the bud opens
                p = head(p); N = turn * nor; D = length(pos.xz);
            }
            gl_Position = place(p);
        }`;
    const SOLID_F = `
        precision highp float;
        uniform float open, time, wide;
        varying vec3 N; varying vec2 K; varying float D;
        void main() {
            vec3 n = normalize(N); float light = .5 + .5 * dot(n, normalize(vec3(-.35, .80, .50))), rim = pow(1. - abs(n.z), 2.);
            vec3 c;
            if (K.x < .5) {
                c = mix(vec3(.07, .34, .23), vec3(.30, .70, .42), D) * (.40 + .85 * light) + vec3(.31, .92, .58) * rim * .45;
                float s = fract(D * .8 - time * .22); c += vec3(.65, 1., .72) * exp(-pow((s - .5) * 9., 2.)) * .40;   // sap of light
            } else if (K.x < 1.5) {
                float a = fract(D * 19.), dots = smoothstep(.22, .42, abs(a - .5));
                c = mix(vec3(.80, .52, .16), vec3(1., .86, .46), light) * mix(1.16, .84, dots) + vec3(1., .62, .25) * (.12 + .14 * wide);
            } else c = mix(vec3(.96, .55, .30), vec3(1., .90, .60), K.y);
            gl_FragColor = vec4(c, 1.);
        }`;
    /* glowing stamen tips and floating pollen */
    const DOT_V = COMMON + `
        attribute vec4 dot;   // stamen: place + 0. pollen: three random numbers + 1
        varying vec4 C;
        void main() {
            if (dot.w < .5) {
                float o = smoothstep(.45, 1., open);
                vec3 p = dot.xyz; p.xz *= mix(.35, 1., o) * (1. + .05 * sin(time * 1.3 + dot.x * 30.)); p.y *= mix(.6, 1., o);
                gl_Position = place(head(p) + vec3(0., 0., .02));
                gl_PointSize = dpr * (6.5 + 2. * sin(time * 1.7 + dot.x * 50.));
                C = vec4(1., .86, .50, .95 * o);
            } else {
                float t = fract(dot.z + time * (.025 + .025 * dot.x)), a = dot.y * 6.283 + time * .12;
                float r = mix(.12, .95, sqrt(t)) * (.35 + .65 * dot.x);
                gl_Position = vec4(cos(a) * r + .04 * sin(time * .7 + dot.z * 40.), ${HEAD} + .16 + t * 1.12 + .08 * sin(a), -.9 + step(.35, dot.y) * 1.7, 1.);
                gl_PointSize = dpr * mix(3., 8., dot.x * dot.x);
                C = vec4(mix(vec3(1., .82, .50), vec3(1., .62, .84), step(.55, dot.y)), smoothstep(0., .14, t) * (1. - smoothstep(.55, 1., t)) * (.45 + .45 * sin(time * 1.4 + dot.z * 60.)) * smoothstep(.6, 1., open));
            }
        }`;
    const DOT_F = `
        precision highp float; varying vec4 C;
        void main() {
            float d = length(gl_PointCoord - .5) * 2., a = max(0., (exp(-d * d * 5.) + .6 * exp(-d * d * 30.)) - .007) * C.a;
            gl_FragColor = vec4(C.rgb * a, a * .35);
        }`;

    const program = (v, f) => {
        const p = gl.createProgram();
        for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
            const s = gl.createShader(type);
            gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
            if (still && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
        }
        gl.linkProgram(p);
        return p;
    };
    const check = p => {
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
        const u = {};
        for (const n of ['time', 'open', 'grow', 'wave', 'wide', 'dpr', 'turn']) u[n] = gl.getUniformLocation(p, n);
        return { p, u };
    };
    // start all three, and let the page carry on while the graphics card prepares them
    const made = [[PETAL_V, PETAL_F], [SOLID_V, SOLID_F], [DOT_V, DOT_F]].map(s => program(...s));
    const later = gl.getExtension('KHR_parallel_shader_compile');
    for (let i = 0; later && i < 250 && !gl.isContextLost() && !made.every(p => gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR)); i++) await new Promise(r => setTimeout(r, 16));
    const [petals, solids, dots] = made.map(check);
    if (!petals || !solids || !dots) return null;

    /* ── Shapes ── */
    let seed = 7;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const TAU = Math.PI * 2;

    // each petal is a small grid, bent into shape by the shader
    const pv = [], pi = [], ACROSS = 12, ALONG = 22;
    const petal = (az, ring, r, shape, leaf) => {
        const first = pv.length / 10;
        for (let j = 0; j <= ALONG; j++) for (let i = 0; i <= ACROSS; i++) {
            pv.push(i / ACROSS * 2 - 1, 1 - (1 - j / ALONG) ** 1.35, ...shape, az, ring, r, leaf);
            if (i < ACROSS && j < ALONG) { const k = first + j * (ACROSS + 1) + i, n = k + ACROSS + 1; pi.push(k, k + 1, n, n, k + 1, n + 1); }
        }
    };
    RINGS.forEach(([count, ...shape], ring) => {
        for (let i = 0; i < count; i++) {
            const r = rnd();
            petal((i + ring * 0.5 + (rnd() - 0.5) * 0.16) / count * TAU, ring / (RINGS.length - 1), r, [shape[0] + (r - 0.5) * 0.12, shape[1] + (r - 0.5) * 0.16, shape[2] * (0.96 + rnd() * 0.08), shape[3]], 0);
        }
    });
    petal(0.30, 0, 0.2, [1.02, 1.62, 0.40, 0.105], 0.34);
    petal(2.86, 0, 0.7, [0.96, 1.66, 0.36, 0.095], 0.22);

    const sv = [], si = [], dv = [];
    const vert = (p, n, k) => { sv.push(...p, ...n, ...k); return sv.length / 8 - 1; };
    const tube = (rows, cols, f) => {
        const first = sv.length / 8;
        for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
            vert(...f(j / rows, i / cols * TAU));
            if (i < cols && j < rows) { const k = first + j * (cols + 1) + i, n = k + cols + 1; si.push(k, n, k + 1, k + 1, n, n + 1); }
        }
    };
    tube(26, 10, (t, a) => [[Math.cos(a) * 0.026, 0, Math.sin(a) * 0.026], [Math.cos(a), 0, Math.sin(a)], [0, t]]);
    const pod = [[0.095, -0.01], [0.10, 0.12], [0.135, 0.20], [0.14, 0.225], [0.125, 0.24], [0.06, 0.247], [0, 0.248]];
    tube(6, 24, (t, a) => {
        const k = Math.round(t * 6), [r, y] = pod[k], up = k > 3 ? 1 : k === 3 ? 0.6 : -0.25, out = Math.sqrt(1 - Math.min(1, up * up)) || 0.01;
        return [[Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a) * out, up, Math.sin(a) * out], [1, t]];
    });
    for (let i = 0; i < 54; i++) {
        const a = i * 2.39996, r = 0.20 + rnd() * 0.10, y = 0.25 + rnd() * 0.12, c = Math.cos(a), s = Math.sin(a), w = 0.0042;
        const row = [[0.10, 0.06], [0.16 + r * 0.12, y * 0.62], [r, y]].map(([q, h], k) => [
            vert([c * q - s * w, h, s * q + c * w], [c, 0.4, s], [2, k / 2]), vert([c * q + s * w, h, s * q - c * w], [c, 0.4, s], [2, k / 2])]);
        for (let k = 0; k < 2; k++) si.push(row[k][0], row[k][1], row[k + 1][0], row[k + 1][0], row[k][1], row[k + 1][1]);
        dv.push(c * r, y, s * r, 0);
    }
    for (let i = 0; i < 46; i++) dv.push(rnd(), rnd(), rnd(), 1);

    const buffer = (type, data) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, gl.STATIC_DRAW); return b; };
    const mesh = (prog, data, index, layout) => {
        const step = layout.reduce((n, [, k]) => n + k, 0) * 4;
        const m = { ...prog, vb: buffer(gl.ARRAY_BUFFER, new Float32Array(data)), ib: index && buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index)), n: index ? index.length : data.length * 4 / step, at: [] };
        let off = 0;
        for (const [name, k] of layout) { m.at.push([gl.getAttribLocation(prog.p, name), k, step, off]); off += k * 4; }
        return m;
    };
    const parts = [
        mesh(petals, pv, pi, [['uv', 2], ['shape', 4], ['who', 4]]),
        mesh(solids, sv, si, [['pos', 3], ['nor', 3], ['kind', 2]]),
        mesh(dots, dv, null, [['dot', 4]])
    ];
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    /* ── Drawing ── */
    let quality = Math.min(devicePixelRatio || 1, 2), side = 0;
    const fit = () => {
        const px = Math.min(1500, Math.round(canvas.clientWidth * quality));
        if (px && px !== side) { side = canvas.width = canvas.height = px; gl.viewport(0, 0, px, px); }
    };
    let time = 0, wave = 9, wide = 0, wantWide = 0, px = 0, py = 0, tx = 0, ty = 0, nextWave = 4.6;
    const ease = t => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

    const draw = () => {
        const grow = still ? 1 : ease(time / 1.7), open = still ? 1 : ease((time - 0.75) / 3.4);
        const spin = -0.15 + time * 0.07 - (1 - open) * 1.1, tilt = TILT + py * 0.16 + Math.sin(time * 0.6) * 0.018, roll = -px * 0.10 + Math.sin(time * 0.45) * 0.022;
        const a = spin + px * 0.28, ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(tilt), st = Math.sin(tilt), cr = Math.cos(roll), sr = Math.sin(roll);
        // spin around the stem, then tip toward the viewer, then roll (column by column)
        const m = [[ca, 0, -sa], [0, 1, 0], [sa, 0, ca]].flatMap(([x, y, z]) => {
            const Y = y * ct - z * st, Z = y * st + z * ct;
            return [x * cr - Y * sr, x * sr + Y * cr, Z];
        });
        gl.clearColor(0, 0, 0, 0);
        gl.depthMask(true);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        for (const o of parts) {
            gl.useProgram(o.p);
            gl.uniform1f(o.u.time, time); gl.uniform1f(o.u.open, open); gl.uniform1f(o.u.grow, grow);
            gl.uniform1f(o.u.wave, wave); gl.uniform1f(o.u.wide, wide); gl.uniform1f(o.u.dpr, side / 640);
            gl.uniformMatrix3fv(o.u.turn, false, m);
            gl.bindBuffer(gl.ARRAY_BUFFER, o.vb);
            for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i);
            for (const [loc, k, step, off] of o.at) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, k, gl.FLOAT, false, step, off); }
            if (o.ib) { gl.disable(gl.BLEND); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.ib); gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_SHORT, 0); }
            else { gl.enable(gl.BLEND); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, o.n); }
        }
    };

    let raf = 0, last = 0, slow = 0, frames = 0, lost = false;
    const frame = now => {
        raf = requestAnimationFrame(frame);
        const gap = last ? now - last : 16;
        last = now;
        // on a slow device, draw fewer pixels rather than fewer frames
        if (gap < 250) { slow += gap; if (++frames === 40) { if (slow / 40 > 22 && quality > 0.8) { quality = Math.max(0.75, quality * 0.75); fit(); } slow = frames = 0; } }
        const dt = Math.min(gap, 120) / 1000;
        time += dt;
        px += (tx - px) * Math.min(1, dt * 4); py += (ty - py) * Math.min(1, dt * 4);
        wide += (wantWide - wide) * Math.min(1, dt * 3);
        if (time > nextWave) { wave = 0; nextWave = time + 6.5; }
        if (wave < 2) wave += dt * 0.75;
        draw();
    };
    const run = on => {
        if (still || lost) return;
        if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); }
        if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    canvas.addEventListener('webglcontextlost', () => { run(false); lost = true; canvas.dispatchEvent(new Event('lotuslost')); });
    new ResizeObserver(() => { fit(); if (!raf && !lost) draw(); }).observe(canvas);
    fit();
    if (still) { time = 1.2; draw(); }

    return {
        run, draw,
        point: (x, y) => { tx = x; ty = y; },                     // -1..1, where the pointer is
        near: on => { wantWide = on ? 1 : 0; },                   // petals open a little wider
        pulse: () => { if (wave > 0.5) { wave = 0; nextWave = time + 6.5; } }
    };
};
