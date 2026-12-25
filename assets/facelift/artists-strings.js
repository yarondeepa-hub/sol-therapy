/* הדגמה ה: מיתרים. 26 מיתרים אמיתיים (משוואת גל, קצוות קבועים) ו-25 אמנים ביניהם.
   יד אחת עוברת על הכלי: כל מיתר שהיא חוצה נפרט, והאמן שמתחתיה נפתח. סבב קבוע: לכל 25 אותו זמן ואותו רוחב. */
(function () {
    var wall = document.querySelector('.artists-wall'), box = wall && wall.parentNode;
    if (!wall || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    var cv = document.createElement('canvas'), gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }); if (!gl) return;
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec4 p; attribute vec2 q; uniform vec2 sz; varying vec2 t; varying vec2 g; void main(){ t=p.zw; g=q; gl_Position=vec4(p.x/sz.x*2.-1.,1.-p.y/sz.y*2.,0.,1.); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float; uniform sampler2D T; uniform float mode,o,a; varying vec2 t; varying vec2 g; float h(vec2 p){vec3 b=fract(vec3(p.xyx)*.1031);b+=dot(b,b.yzx+33.33);return fract((b.x+b.y)*b.z);} void main(){ float s=g.x,e=g.y; if(mode<.5){ vec3 c=texture2D(T,t).rgb; float r=1.-o; float body=sqrt(max(0.,1.-s*s)); float sh=mix(1.,.30+.62*body,r); c*=sh*mix(.80,1.,o); c*=1.+abs(e)*(.08+.7*r); c=mix(c,1.-exp(-1.5*c),.35*abs(e)); c+=vec3(.87,.80,.66)*r*(.42*max(0.,e)*pow(max(0.,1.-abs(s+.35)),3.)+.05*pow(max(0.,1.-abs(s+.35)),6.)); c+=(h(gl_FragCoord.xy)-.5)*.018; c=mix(vec3(.082,.114,.114),c,a); gl_FragColor=vec4(min(c,vec3(.95,.92,.84)),1.); } else { float f=mode<1.5?1.-smoothstep(.35,1.,abs(s)):pow(1.-abs(s),.6); float k=f*a*e; gl_FragColor=vec4(vec3(.95,.86,.68)*k,k*.55); } }')); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    // האמן הראשון מימין
    var li = [].slice.call(wall.children).reverse(), N = li.length, FOC = [0.5, 0.38, 0.46, 0.58, 0.66, 0.7, 0.6, 0.42, 0.44, 0.45, 0.44, 0.62, 0.38, 0.55, 0.62, 0.36, 0.4, 0.36, 0.55, 0.34, 0.4, 0.53, 0.6, 0.42, 0.55].reverse(), OPEN = [0.55, 0.42, 0.5, 0.5, 0.45, 0.6, 0.5, 0.5, 0.5, 0.5, 0.52, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5].reverse(), M = 49, EXT = 16, U = {}, tex = [], on = [];
    var STEP = 7, HOLD = 1.65, MOVE = 1.05;   // כל תחנה: תנועה ואז שהייה, זהות לכולם
    var V = N, vis = new Float32Array(N);   // V: כמה רצועות נראות יחד. במסך רחב כולן; במסך צר חלון שנע עם היד
    var W = 0, H = 0, IH = 0, IW = 0, O = 0, K = 1, small = false, SIDE, SMAX, AMP;
    var u = [], v = [], X = new Float32Array(N + 1), PX = null, o = new Float32Array(N), ov = new Float32Array(N), oe = new Float32Array(N), env = [];
    var hand, handY = .4, from, to, clock = 0, ring = -1, ringAt = 0, time = 0, lastH, user = false, idle = 0, run = false, seen = false, stopped = false, last = 0, acc = 0, dead = false, breath = 1;
    for (var j = 0; j <= N; j++) { u.push(new Float32Array(M)); v.push(new Float32Array(M)); env.push(new Float32Array(M)); }
    var SH = new Float32Array(M); for (j = 0; j < M; j++) SH[j] = Math.sin(Math.PI * j / (M - 1));
    var host = document.createElement('div'), sec = wall.closest('.lineup-section'); host.className = 'harp'; host.setAttribute('aria-hidden', 'true');
    // השמות: אותה רשימה עצמה, כל שם הופך לכפתור שפורט על הכלי
    var LO = [150, 147, 134], HI = [242, 234, 211], cur = -1, release = 0, land = false, rate = 16;
    var lab = li.map(function (e, i) {
        var s = e.querySelector('.artists-wall__name'), b = document.createElement('button'); b.type = 'button'; b.className = 'harp-name'; b.textContent = s.textContent; s.textContent = ''; s.appendChild(b);
        b.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') play(i, 0); });
        b.addEventListener('focus', function () { if (b.matches(':focus-visible')) play(i, 0); });
        b.addEventListener('click', function () { play(i, b.matches(':hover') && matchMedia('(hover: hover)').matches || b.matches(':focus-visible') ? 0 : 3.2); });
        return b;
    });
    wall.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') leave(); }); wall.addEventListener('focusout', function (e) { if (!wall.contains(e.relatedTarget)) leave(); });
    wall.setAttribute('role', 'list'); host.appendChild(cv); box.parentNode.insertBefore(host, box); box.classList.add('is-strings'); box.removeAttribute('tabindex');
    function icon(p) { return '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + (p ? 'M4 2l10 6-10 6z' : 'M3 2h3.5v12H3zM9.5 2H13v12H9.5z') + '"/></svg>'; }
    var bar = document.createElement('div'), pause = document.createElement('button');
    bar.className = 'wall-ctrl'; pause.type = 'button';
    function label() { pause.innerHTML = icon(stopped); pause.setAttribute('aria-label', stopped ? 'הפעלת התנועה' : 'עצירת התנועה'); }
    label(); pause.addEventListener('click', function () { stopped = !stopped; label(); kick(); });
    bar.appendChild(pause); document.querySelector('.lineup-section .plexus-header').appendChild(bar);

    gl.useProgram(pr); ['sz', 'T', 'mode', 'o', 'a'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    var VN = (N * M * 2) + (N + 1) * M * 4, D = new Float32Array(VN * 6), buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW);
    var ap = gl.getAttribLocation(pr, 'p'), aq = gl.getAttribLocation(pr, 'q'); gl.enableVertexAttribArray(ap); gl.enableVertexAttribArray(aq);
    gl.vertexAttribPointer(ap, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(aq, 2, gl.FLOAT, false, 24, 16);
    gl.enable(gl.BLEND); gl.uniform1i(U.T, 0);
    cv.addEventListener('webglcontextlost', function () { dead = true; host.remove(); bar.remove(); box.classList.remove('is-strings'); box.tabIndex = 0; wall.style.maxWidth = ''; lab.forEach(function (b) { b.parentNode.textContent = b.textContent; }); });

    function load() {
        if (load.done) return; load.done = true;
        li.forEach(function (e, i) {
            var m = new Image(), src = e.querySelector('source').srcset.split(',').pop().trim().split(' ')[0];
            m.onload = function () {
                if (dead) return; tex[i] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, m);
                [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); }); on[i] = 0;
            };
            m.onerror = function () { if (m.src.indexOf('.jpg') < 0) m.src = e.querySelector('img').src; }; m.src = src;
        });
    }
    // שורות מאוזנות: בין הרוחבים ששומרים על מספר השורות, זה שבו השורות הכי דומות באורכן, כדי ששם לא יישאר לבד בסוף
    function balance() {
        wall.style.maxWidth = ''; var full = wall.clientWidth, g = parseFloat(getComputedStyle(wall).columnGap) || 0, w = [].map.call(wall.children, function (e) { return e.getBoundingClientRect().width; }), top = Math.max.apply(null, w), base = 0, best = 1e9, pick = full;
        for (var m = full; m >= top; m -= 2) {
            var rows = [], x = 0; w.forEach(function (a) { if (x && x + g + a > m - 1) { rows.push(x); x = a; } else x += (x ? g : 0) + a; }); rows.push(x);
            base = base || rows.length; if (rows.length > base) break; var d = Math.max.apply(null, rows) - Math.min.apply(null, rows); if (d < best) { best = d; pick = m; }
        }
        wall.style.maxWidth = pick + 'px';
    }
    function size() {
        var r = cv.getBoundingClientRect(); if (r.width === W && r.height === H) return; W = r.width; H = r.height; small = W < 700; IH = H - 2 * EXT; IW = IH * .8; O = small ? IW * .84 : IW; V = Math.max(7, Math.min(N, Math.round((W - 1.5 * O) / 34) + 1)); K = Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.round(W * K); cv.height = Math.round(H * K); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.sz, W, H);
        var cm = small ? 14 : 16; SMAX = (W - V * cm) / (O - cm); SIDE = small ? [1, .06, .015] : [1, .2, .06, .015]; AMP = small ? 13 : 30;
        balance(); PX = null; kick();
    }
    // פריטה: משולש קטן בנקודת המגע, והגל רץ ממנו לשני הקצוות
    function pluck(s, y, a) { var c = Math.min(.92, Math.max(.08, y)); for (var k = 1; k < M - 1; k++) { var z = k / (M - 1), f = z < c ? z / c : (1 - z) / (1 - c); u[s][k] += a * f * f * (.4 + .6 * f); } }
    function physics(dt) {
        for (var i = 0; i < N; i++) {
            var d = Math.abs(i - hand), k = Math.floor(d), f = d - k, a = SIDE[k] || 0, b = SIDE[k + 1] || 0, tg = a + (b - a) * (f * f * (3 - 2 * f));
            ov[i] += ((tg - o[i]) * 150 - ov[i] * 14.5) * dt; o[i] += ov[i] * dt;
        }
        var st = 6, h = dt / st;
        for (var s = 0; s < st; s++) for (var j = 0; j <= N; j++) {
            var U0 = u[j], V0 = v[j], fo = breath * AMP * 95 * (Math.sin(time * 1.9 - j * .55) + .6 * Math.sin(time * 1.2 + j * .9)), L = j ? u[j - 1] : U0, R = j < N ? u[j + 1] : U0;
            for (var q = 1; q < M - 1; q++) V0[q] += h * (95000 * (U0[q - 1] - 2 * U0[q] + U0[q + 1]) + 60 * (V0[q - 1] - 2 * V0[q] + V0[q + 1]) + 26 * (L[q] + R[q] - 2 * U0[q]) - 2.1 * V0[q] + fo * SH[q]);
            for (q = 1; q < M - 1; q++) U0[q] += h * V0[q];
        }
    }
    function layout() {
        var S = 0, i; for (i = 0; i < N; i++) { oe[i] = Math.max(0, o[i]); S += oe[i]; }
        if (S > SMAX) { // מה שחורג נלקח מהשכנים, לא מהפתוח
            var mi = 0; for (i = 1; i < N; i++) if (oe[i] > oe[mi]) mi = i; var keep = Math.min(oe[mi], SMAX), r = (SMAX - keep) / Math.max(.0001, S - oe[mi]); for (i = 0; i < N; i++) oe[i] = i === mi ? keep : oe[i] * r; S = 0; for (i = 0; i < N; i++) S += oe[i]; }
        var c = (W - O * S) / (V - S), x = 0, h0 = Math.max(0, Math.min(N - 1, hand)) * (N - V) / (N - 1);
        for (i = 0; i < N; i++) { vis[i] = Math.max(0, Math.min(1, Math.min(i + 1, h0 + V) - Math.max(i, h0))); X[i] = x; x += c * vis[i] + (O - c) * oe[i]; } X[N] = W;
        if (PX) for (i = 1; i < N; i++) { var dx = X[i] - PX[i]; if (dx) for (var q = 1; q < M - 1; q++) u[i][q] -= dx * (V < N ? .16 : .5) * SH[q]; }
        PX = PX || new Float32Array(N + 1); PX.set(X);
    }
    function soft(d) { return AMP * Math.tanh(d / AMP); }
    function draw(dt) {
        var i, j, q, p = 0, gap = small ? .5 : 1.1, xs = draw.xs || (draw.xs = new Float32Array((N + 1) * M));
        for (j = 0; j <= N; j++) for (q = 0; q < M; q++) {
            var x = X[j] + (j && j < N ? soft(u[j][q]) : 0); if (j) x = Math.max(x, xs[(j - 1) * M + q] + Math.min(1, X[j] - X[j - 1])); xs[j * M + q] = Math.min(x, W + 2);
            var ab = Math.abs(soft(u[j][q])); env[j][q] = Math.max(ab, env[j][q] * Math.exp(-dt * 3.2));
        }
        for (i = 0; i < N; i++) {
            var wd = X[i + 1] - X[i], op = Math.min(1, oe[i]), iw = Math.max(IW, wd), hw = wd / iw / 2, cc = Math.min(1 - hw, Math.max(hw, FOC[i] + (OPEN[i] - FOC[i]) * op)), mid = (X[i] + X[i + 1]) / 2;
            for (q = 0; q < M; q++) {
                var z = q / (M - 1), y = EXT + z * IH, qi = (y / H) * (M - 1), q0 = Math.min(M - 2, Math.floor(qi)), fr = qi - q0;
                var xl = xs[i * M + q0] * (1 - fr) + xs[i * M + q0 + 1] * fr + gap, xr = xs[(i + 1) * M + q0] * (1 - fr) + xs[(i + 1) * M + q0 + 1] * fr - gap;
                var dm = ((xl + xr) / 2 - mid) * (1 - op), sl = ((u[i][q0 + 1] - u[i][q0]) + (u[i + 1][q0 + 1] - u[i + 1][q0])) / AMP * 3.2, sc = IW / iw, vv = .5 + (z - .5) * sc;
                sl = Math.max(-1, Math.min(1, sl)); if (xr < xl) xr = xl;
                D[p++] = xl; D[p++] = y; D[p++] = cc + (xl - mid - dm) / iw; D[p++] = vv; D[p++] = -1; D[p++] = sl;
                D[p++] = xr; D[p++] = y; D[p++] = cc + (xr - mid - dm) / iw; D[p++] = vv; D[p++] = 1; D[p++] = sl;
            }
        }
        for (j = 0; j <= N; j++) for (var pass = 0; pass < 2; pass++) for (q = 0; q < M; q++) {
            var e = env[j][q], cx = pass ? X[j] : xs[j * M + q], hwid = pass ? e + .5 : (small ? .7 : 1.25), y2 = q / (M - 1) * H, al = pass ? Math.min(1, e / (AMP * .35)) : .42 + .58 * Math.min(1, e / (AMP * .3));
            if (small && !pass) al *= .8; if (V < N) al *= Math.min(1, Math.max(j ? X[j] - X[j - 1] : 0, j < N ? X[j + 1] - X[j] : 0) / 8);
            D[p++] = cx - hwid; D[p++] = y2; D[p++] = 0; D[p++] = 0; D[p++] = -1; D[p++] = al; D[p++] = cx + hwid; D[p++] = y2; D[p++] = 0; D[p++] = 0; D[p++] = 1; D[p++] = al;
        }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, D); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(U.mode, 0);
        for (i = 0; i < N; i++) if (tex[i]) { on[i] = Math.min(1, on[i] + dt * 1.6); if (X[i + 1] - X[i] < .3) continue; gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.uniform1f(U.o, Math.min(1, oe[i])); gl.uniform1f(U.a, on[i]); gl.drawArrays(gl.TRIANGLE_STRIP, i * M * 2, M * 2); }
        for (j = 0; j <= N; j++) { var b = N * M * 2 + j * M * 4; gl.uniform1f(U.mode, 2); gl.uniform1f(U.a, small ? .035 : .16); gl.drawArrays(gl.TRIANGLE_STRIP, b + M * 2, M * 2); gl.uniform1f(U.mode, 1); gl.uniform1f(U.a, small ? .5 : .8); gl.drawArrays(gl.TRIANGLE_STRIP, b, M * 2); }
        // ההארה של השם נגזרת מפתיחת המיתר עצמו: רק צבע, בלי שינוי רוחב
        for (i = 0; i < N; i++) {
            var t = Math.max(0, Math.min(1, (oe[i] - .5) / .4)), e2 = Math.round(t * t * (3 - 2 * t) * 40) / 40; if (e2 === (lab[i].t || 0)) continue; lab[i].t = e2;
            lab[i].style.color = e2 ? 'rgb(' + LO.map(function (a, k) { return Math.round(a + (HI[k] - a) * e2); }) + ')' : '';
            if (e2 > .5 && cur !== i) { if (cur >= 0) lab[cur].removeAttribute('aria-current'); cur = i; lab[i].setAttribute('aria-current', 'true'); }
        }
    }
    function move(t) { // היד: אוטומטית או של הגולש. כל מיתר שנחצה נפרט בכיוון התנועה
        for (var s = 1; s < N; s++) { var e = s - .5; if ((lastH - e) * (hand - e) < 0) { var sp = Math.min(1, Math.abs(hand - lastH) * 1.6 + .45); pluck(s, handY + .06 * Math.sin(s * 1.7), (hand > lastH ? 1 : -1) * AMP * .8 * sp); } }
        lastH = hand;
    }
    function echo(dt) { // אדוות יוצאות מהמיתר שנפתח, מיתר אחר מיתר, ודועכות עם המרחק
        if (ring < 0) return; var a = ring; ring += dt * 15;
        for (var s = 1; s < N; s++) { var d = Math.abs(s - .5 - ringAt) + .5; if (d > a && d <= ring) pluck(s, handY, (s - .5 > ringAt ? 1 : -1) * AMP * .62 * Math.exp(-d * .075)); }
        if (ring > N) ring = -1;
    }
    function auto(dt) {
        var was = clock; clock += dt; if (was < MOVE * .86 && clock >= MOVE * .86) { ring = 0; ringAt = to; }
        if (clock >= MOVE + HOLD) { clock -= MOVE + HOLD; from = to; to = (to + STEP) % N; }
        var q = Math.min(1, clock / MOVE), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(2 - 2 * q, 3) / 2; hand = from + (to - from) * e; handY = .22 + .5 * (.5 + .5 * Math.sin(to * 2.4 + q * 1.6));
    }
    function frame(t) {
        if (dead) return; var dt = Math.min(.05, (t - last) / 1000); last = t; var held = stopped && !user;
        if (user) {
            hand += (aim - hand) * (1 - Math.exp(-dt * rate)); if (Math.abs(aim - hand) < .002) hand = aim;
            if (land && Math.abs(aim - hand) < .3) { land = false; ring = 0; ringAt = aim; }
            if (release > 0 && (release -= dt) <= 0) free();
        }
        else if (idle > 0) idle -= dt; else if (!held) auto(dt);
        move(); if (!held) { echo(dt); time += dt; } breath = held ? 0 : 1; acc += dt; var n = 0; while (acc >= 1 / 120 && n++ < 8) { physics(1 / 120); acc -= 1 / 120; }
        layout(); draw(dt);
        var E = 0; if (held) { for (var j = 1; j < N; j++) for (var q = 4; q < M; q += 9) E = Math.max(E, env[j][q], Math.abs(v[j][q]) * .02); for (j = 0; j < N; j++) E = Math.max(E, Math.abs(ov[j]) * 20); }
        run = seen && !(held && E < .12 && on.length === N && Math.min.apply(null, on) === 1); if (run) requestAnimationFrame(frame);
    }
    function kick() { if (seen && !run && !dead) { run = true; last = performance.now(); requestAnimationFrame(frame); } }
    var aim = 0;
    var grab = null;
    function point(e, down) {
        var r = cv.getBoundingClientRect(), x = e.clientX - r.left, touch = e.pointerType !== 'mouse';
        if (touch && V < N) { // חלון חלקי: הנגיעה פותחת את הרצועה שמתחת לאצבע, והגרירה ממשיכה ממנה
            if (down || !grab) { for (var i = 0; i < N - 1 && X[i + 1] <= x; i++); grab = { x: x, i: i }; }
            aim = Math.round(grab.i + (x - grab.x) / r.width * N);
        } else { aim = x / r.width * N - .5; var ro = Math.round(aim); aim = touch ? ro : ro + (aim - ro) * .35; }
        aim = Math.max(0, Math.min(N - 1, aim)); handY = Math.max(.08, Math.min(.92, (e.clientY - r.top) / r.height)); user = true; release = 0; land = false; rate = 16; kick();
    }
    function play(i, s) { land = Math.abs(i - hand) > .5; aim = i; handY = .3 + .35 * (.5 + .5 * Math.sin(i * 2.4)); user = true; release = s; rate = 9; kick(); }
    function leave() { if (!user) return; var f = wall.querySelector(':focus-visible'); if (f) return play(lab.indexOf(f), 0); aim = Math.round(aim); grab = null; release = Math.max(release, .7); }
    function free() { user = false; release = 0; idle = .4; from = to = aim; hand = lastH = aim; clock = MOVE; }
    host.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || user) point(e); });
    host.addEventListener('pointerdown', function (e) { point(e, true); if (e.pointerType !== 'mouse' && host.setPointerCapture) host.setPointerCapture(e.pointerId); });
    ['pointerleave', 'pointercancel'].forEach(function (k) { host.addEventListener(k, leave); }); host.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') { leave(); release = 2.4; } });
    to = Math.floor(Math.random() * N); if (window.__start !== undefined) to = window.__start; from = to; hand = lastH = to; clock = MOVE * .9;
    size(); window.addEventListener('resize', size); if (document.fonts) document.fonts.ready.then(balance);
    new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) load(); }, { rootMargin: '600px 0px' }).observe(host);
    new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen && !frame.first) { frame.first = true; for (var s = 1; s < N; s++) pluck(s, .5, AMP * .5 * Math.cos(s * .7)); } kick(); }).observe(sec);
    if (window.__harp) window.__harp = function () { var m = 0; for (var i = 1; i < N; i++) if (X[i + 1] - X[i] > X[m + 1] - X[m]) m = i; return { open: li[m].querySelector('img').getAttribute('src'), w: X[m + 1] - X[m], x: X[m], hand: hand, aim: aim, user: user, run: run, V: V, time: time, closed: (W - (X[m + 1] - X[m])) / (V - 1) }; };
})();
