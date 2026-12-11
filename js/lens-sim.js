/* Lens Simulator: one photograph, a depth map, and honest optics.
 *
 * The plate is a single 35mm-equivalent photograph. Its depth map was made offline
 * (MiDaS v3.1 BEiT-L 512 monocular depth, scaled to metres on the road surface, with a
 * hair-level matte for the woman) and ships as a PNG:
 *   R = inverse depth of the background (with her removed), G = her matte, B = her inverse depth.
 *   Each value is 2.0 m / distance, times 255, so 0 means infinity.
 * Every pixel is blurred by its own circle of confusion, computed from focal length,
 * aperture and focus distance. She and the street are blurred as two layers and then
 * composited through the matte, so her hair keeps its strands and a blurred street never
 * borrows her outline.
 */
(function () {
    'use strict';
    var root = document.getElementById('lens-sim');
    if (!root) return;

    var W = 1200, H = 600, TW = 1200, TH = 600, SENSOR = 36, REF_F = 35, ZMIN = 2.0, COC = 0.03;
    var AX = 0.27, AY = 0.30;             // the crop zooms in around her face
    var MAX_R = 48;                        // blur radius cap, canvas pixels
    var STOP = [1.4, 1.8, 2, 2.8, 4, 5.6, 8, 11, 16, 22];
    var TARGETS = [                        // measured from the depth map at load
        { key: 'her', name: 'her face', x: 318, y: 135, d: 3.0 },
        { key: 'shop', name: 'the bicycle shop', x: 1028, y: 365, d: 30 },
        { key: 'tower', name: 'Tokyo Tower', x: 756, y: 169, d: 510 }
    ];
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

    var $ = function (id) { return document.getElementById(id); };
    var cv = $('ls-canvas');
    var st = { f: 50, N: 2.8, s: 3.0, auto: true, depthView: false };
    var quality = 1, calib = 0, depthData = null, gl = null, prog = null, uni = {}, ready = false, ctx2d = null, plateImg = null;

    /* ---------- optics ---------- */
    function fFromT(t) { return 14 * Math.pow(200 / 14, t / 1000); }
    function tFromF(f) { return 1000 * Math.log(f / 14) / Math.log(200 / 14); }
    // Focus ring: linear in 1/distance, from 1 m (0) to infinity (1000)
    function sFromT(t) { var inv = 1 - t / 1000; return inv <= 0.0005 ? Infinity : 1 / inv; }
    function tFromS(s) { return s === Infinity ? 1000 : Math.round(1000 * (1 - 1 / s)); }
    function crop() { return st.f / REF_F; }
    function pxPerMM() { return W * crop() / SENSOR; }
    // Blur-circle RADIUS on the canvas, in pixels, per unit of |1/s - 1/d| (1/m)
    function cocScale() {
        var f = st.f, s = st.s === Infinity ? 1e9 : st.s * 1000;
        var cocPerInvM = (f * f * s) / (st.N * (s - f)) / 1000;   // mm of CoC per 1/m
        return 0.5 * cocPerInvM * pxPerMM();
    }
    function invS() { return st.s === Infinity ? 0 : 1 / st.s; }
    function radiusAt(d) { return Math.abs((d === Infinity ? 0 : 1 / d) - invS()) * cocScale(); }
    function optics() {
        var f = st.f, N = st.N, c = COC, s = st.s === Infinity ? Infinity : st.s * 1000;
        var Hh = (f * f) / (N * c) + f, near, far;
        if (s === Infinity) { near = Hh / 1000; far = Infinity; }
        else {
            near = (s * (Hh - f)) / (Hh + s - 2 * f) / 1000;
            far = (Hh > s) ? (s * (Hh - f)) / (Hh - s) / 1000 : Infinity;
        }
        return { aov: 2 * Math.atan(SENSOR / (2 * f)) * 180 / Math.PI, near: near, far: far,
                 dof: far === Infinity ? Infinity : far - near, hyper: Hh / 1000 };
    }
    function shutter() { return 125 * Math.pow(2.8 / st.N, 2); }
    function shutterLabel() { var sh = shutter(); return sh >= 1 ? '1/' + Math.round(sh) : (1 / sh).toFixed(1) + 's'; }
    function mLabel(d, digits) {
        if (d === Infinity) return '∞';
        if (d >= 100) return Math.round(d) + 'm';
        return d.toFixed(digits === undefined ? (d < 10 ? 2 : 1) : digits) + 'm';
    }

    /* ---------- depth lookups (for click-to-focus and the labels) ---------- */
    function depthAt(x, y) {          // plate coords in canvas units (1200x600)
        if (!depthData) return null;
        var vals = [];
        var sx = TW / W, sy = TH / H;
        for (var j = -4; j <= 4; j++) for (var i = -4; i <= 4; i++) {
            var xx = Math.min(TW - 1, Math.max(0, Math.round(x * sx + i))), yy = Math.min(TH - 1, Math.max(0, Math.round(y * sy + j)));
            var k = (yy * TW + xx) * 4, a = depthData[k + 1] / 255;
            vals.push(a > 0.5 ? depthData[k + 2] : depthData[k]);
        }
        vals.sort(function (p, q) { return p - q; });
        var v = vals[vals.length >> 1];
        return v === 0 ? Infinity : (255 * ZMIN) / v;
    }
    function canvasToPlate(cx, cy) {  // canvas px -> plate px under the current crop
        var k = crop();
        return { x: (cx - AX * W * (1 - k)) / k, y: (cy - AY * H * (1 - k)) / k };
    }

    /* ---------- WebGL ---------- */
    var VS = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    var FS = [
        '#version 300 es',
        'precision highp float;',
        'uniform sampler2D uBehind,uSubj,uDepth;',
        'uniform vec2 uRes,uOff;uniform float uK,uTex,uCoc,uInvS,uMaxR,uSpacing,uNear,uFar;uniform int uN,uMode;',
        'out vec4 o;',
        'const float ENC=' + (1 / ZMIN).toFixed(4) + ';',
        'float rad(float inv){return min(abs(inv-uInvS)*uCoc,uMaxR);}',
        'void main(){',
        '  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);',
        '  vec2 uv=(p-uOff)/uK/uRes;',
        '  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.){o=vec4(.035,.047,.07,1.);return;}',
        '  if(uMode==1){',
        '    vec4 d=texture(uDepth,uv);float inv=mix(d.r,d.b,step(.5,d.g))*ENC;',
        '    float t=pow(clamp(inv*' + ZMIN.toFixed(1) + ',0.,1.),.55);',
        '    vec3 c=mix(vec3(.02,.03,.08),vec3(.55,.62,.75),t);',
        '    bool inF=inv>=uFar&&inv<=uNear;',
        '    o=vec4(inF?mix(c,vec3(0.,.95,1.),.7):c,1.);return;}',
        '  vec3 aB=vec3(0.);float wB=0.;vec4 aS=vec4(0.);float wS=0.;',
        '  vec2 step2=1./(uK*uRes);',
        '  float jit=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));',
        '  for(int i=0;i<97;i++){',
        '    if(i>uN)break;',
        '    float r=0.;vec2 off=vec2(0.);',
        '    if(i>0){float fi=float(i);r=sqrt((fi-.5)/float(uN))*uMaxR;float th=fi*2.3999632;off=r*vec2(cos(th+jit),sin(th+jit));}',
        '    vec2 s=uv+off*step2;',
        '    vec4 d=texture(uDepth,s);',
        '    float rb=rad(d.r*ENC),rs=rad(d.b*ENC);',
        '    float cb=clamp(rb-r+1.,0.,1.),cs=clamp(rs-r+1.,0.,1.);',
        '    if(cb>0.){float w=cb/max(rb*rb,1.);float l=log2(max(1.,min(rb,uSpacing)*uTex/uK));aB+=textureLod(uBehind,s,l).rgb*w;wB+=w;}',
        '    if(cs>0.){float w=cs/max(rs*rs,1.);float l=log2(max(1.,min(rs,uSpacing)*uTex/uK));aS+=textureLod(uSubj,s,l)*w;wS+=w;}',
        '  }',
        '  vec3 B=aB/max(wB,1e-6);vec4 S=aS/max(wS,1e-6);',
        '  o=vec4(S.rgb+(1.-S.a)*B,1.);',
        '}'
    ].join('\n');

    function compile(type, src) {
        var sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        return sh;
    }
    function texture(unit, source, mip) {
        var t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        if (source instanceof Uint8Array) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TW, TH, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
        else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        if (!mip) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        return t;
    }
    function pixels(img) {
        var c = document.createElement('canvas'); c.width = TW; c.height = TH;
        var g = c.getContext('2d'); g.drawImage(img, 0, 0, TW, TH);
        return g.getImageData(0, 0, TW, TH).data;
    }
    function initGL(plate, behind, depth) {
        gl = cv.getContext('webgl2', { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true });
        if (!gl) return false;
        prog = gl.createProgram();
        gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
        gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
        gl.useProgram(prog);
        var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        var loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        // Her colour, premultiplied by the matte: I = aF + (1-a)B  ->  aF = I - (1-a)B
        var P = pixels(plate), B = pixels(behind), subj = new Uint8Array(TW * TH * 4);
        for (var i = 0; i < TW * TH * 4; i += 4) {
            var A8 = depthData[i + 1], a = A8 / 255;
            // premultiplied colour can never exceed its own alpha
            subj[i] = Math.max(0, Math.min(A8, P[i] - (1 - a) * B[i]));
            subj[i + 1] = Math.max(0, Math.min(A8, P[i + 1] - (1 - a) * B[i + 1]));
            subj[i + 2] = Math.max(0, Math.min(A8, P[i + 2] - (1 - a) * B[i + 2]));
            subj[i + 3] = depthData[i + 1];
        }
        texture(0, behind, true); texture(1, subj, true); texture(2, new Uint8Array(depthData.buffer.slice(0)), false);
        ['uBehind', 'uSubj', 'uDepth', 'uRes', 'uOff', 'uK', 'uTex', 'uCoc', 'uInvS', 'uMaxR', 'uSpacing', 'uNear', 'uFar', 'uN', 'uMode']
            .forEach(function (n) { uni[n] = gl.getUniformLocation(prog, n); });
        gl.uniform1i(uni.uBehind, 0); gl.uniform1i(uni.uSubj, 1); gl.uniform1i(uni.uDepth, 2);
        gl.uniform2f(uni.uRes, W, H);
        gl.uniform1f(uni.uTex, TW / W);
        cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gl = null; fallback(); });
        return true;
    }
    function drawGL() {
        var k = crop(), cs = cocScale();
        // the largest blur anywhere in the frame decides how far each pixel has to look
        var maxR = Math.min(MAX_R, Math.max(cs * Math.abs(0 - invS()), cs * Math.abs(1 / ZMIN - invS())));
        var n = Math.max(12, Math.round(Math.min(96, maxR * maxR * 0.25) * quality));
        var o = optics();
        gl.viewport(0, 0, W, H);
        gl.uniform2f(uni.uOff, AX * W * (1 - k), AY * H * (1 - k));
        gl.uniform1f(uni.uK, k);
        gl.uniform1f(uni.uCoc, cs);
        gl.uniform1f(uni.uInvS, invS());
        gl.uniform1f(uni.uMaxR, Math.max(maxR, 0.01));
        gl.uniform1f(uni.uSpacing, maxR * Math.sqrt(Math.PI / n));
        gl.uniform1i(uni.uN, maxR < 0.75 ? 0 : n);
        gl.uniform1i(uni.uMode, st.depthView ? 1 : 0);
        gl.uniform1f(uni.uNear, 1 / o.near);
        gl.uniform1f(uni.uFar, o.far === Infinity ? -1 : 1 / o.far);
        var t0 = performance.now();
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        // On the first few heavy frames, wait for the GPU and time it. A slow machine
        // (software rendering, an old Chromebook) gets fewer samples per pixel.
        if (calib < 4 && n >= 40) {
            calib++;
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
            if (performance.now() - t0 > 90 && quality > 0.25) quality /= 2;
        }
    }
    function fallback() {
        // No WebGL2: show the crop unblurred and say so. The numbers stay right.
        if (!plateImg) return;
        if (!ctx2d) {
            var c2 = cv.cloneNode(false); cv.parentNode.replaceChild(c2, cv); cv = c2; bindCanvas();
            ctx2d = cv.getContext('2d');
        }
        var k = crop();
        ctx2d.setTransform(1, 0, 0, 1, 0, 0); ctx2d.fillStyle = '#090c12'; ctx2d.fillRect(0, 0, W, H);
        ctx2d.translate(AX * W * (1 - k), AY * H * (1 - k)); ctx2d.scale(k, k);
        ctx2d.drawImage(plateImg, 0, 0, W, H);
        var nb = $('ls-nogl'); if (nb) nb.hidden = false;
    }

    /* ---------- UI ---------- */
    var raf = 0;
    function schedule() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; render(); }); }
    function render() {
        var o = optics(), f = Math.round(st.f), k = crop();
        if (ready) { if (gl) drawGL(); else fallback(); }
        $('ls-focal-val').textContent = f + 'mm';
        $('ls-aperture-val').textContent = 'f/' + st.N;
        $('ls-focus-val').textContent = mLabel(st.s);
        $('ls-hud-f').textContent = f + 'mm';
        $('ls-hud-n').textContent = 'f/' + st.N;
        $('ls-hud-s').textContent = 'focus ' + mLabel(st.s);
        $('ls-hud-c').textContent = st.f > REF_F ? (k.toFixed(1) + '× crop of the 35mm plate') : (st.f < REF_F ? 'wider than the plate' : '35mm reference');
        $('ls-aov').textContent = o.aov.toFixed(1) + '°';
        $('ls-dof').textContent = o.dof === Infinity ? '∞' : (o.dof < 0.01 ? '<1cm' : (o.dof < 1 ? Math.round(o.dof * 100) + 'cm' : mLabel(o.dof)));
        $('ls-nf').textContent = mLabel(o.near) + ' / ' + mLabel(o.far);
        $('ls-hyp').textContent = mLabel(o.hyper, 1);
        var rHer = radiusAt(TARGETS[0].d), rTower = radiusAt(TARGETS[2].d);
        $('ls-blur-her').textContent = blurLabel(rHer);
        $('ls-blur-tower').textContent = blurLabel(rTower);
        var ph = st.f * 1.7 / 3.0;
        $('ls-subj').textContent = ph.toFixed(1) + 'mm' + (ph > 24 ? ' (overflows)' : ' of 24');
        $('ls-exp').textContent = st.auto ? shutterLabel() : '1/125 fixed · ' + (-2 * Math.log2(st.N / 2.8)).toFixed(1) + ' EV';
        cv.style.filter = st.auto ? 'none' : 'brightness(' + Math.pow(2.8 / st.N, 2).toFixed(3) + ')';

        $('ls-focal').setAttribute('aria-valuetext', f + ' millimetres');
        $('ls-aperture').setAttribute('aria-valuetext', 'f ' + st.N);
        $('ls-focus').setAttribute('aria-valuetext', st.s === Infinity ? 'infinity' : mLabel(st.s).replace('m', ' metres'));
        TARGETS.forEach(function (t) {
            var b = $('ls-t-' + t.key); if (!b) return;
            b.setAttribute('aria-pressed', Math.abs(1 / t.d - invS()) < 0.004 ? 'true' : 'false');
        });

        var warn = $('ls-warn');
        if (st.f > 105) {
            warn.hidden = false;
            warn.textContent = 'Past about 105mm there is no photograph left to crop: this is a ' + k.toFixed(1) +
                '× enlargement of a ' + W + 'px plate. ' +
                (o.dof < 0.15 ? 'At f/' + st.N + ' the depth of field is ' + Math.max(1, Math.round(o.dof * 100)) + 'cm, so almost nothing is sharp. ' : '') +
                'The numbers below are still true. The picture is not.';
        } else warn.hidden = true;
        cannot();
        clearTimeout(render.t);
        render.t = setTimeout(function () {
            $('ls-sr').textContent = f + ' millimetre at f ' + st.N + ', focused at ' + (st.s === Infinity ? 'infinity' : mLabel(st.s).replace('m', ' metres')) +
                '. Depth of field ' + (o.dof === Infinity ? 'infinite' : $('ls-dof').textContent) + '. Her blur ' + $('ls-blur-her').textContent + ', tower blur ' + $('ls-blur-tower').textContent + '.';
            if (document.body.classList.contains('ls-text-only')) note();
        }, 450);
    }
    function blurLabel(r) {
        if (r < 0.5) return 'sharp';
        return (r >= MAX_R ? (MAX_R * 2) + 'px+' : Math.round(r * 2) + 'px') + ' circle';
    }
    function blurPhrase(r) { return r < 0.5 ? 'sharp' : 'blurred into a ' + blurLabel(r).replace(' circle', ' circle of confusion'); }
    /* the part a crop can never show: walk back to keep her the same size */
    function cannot() {
        var towerD = TARGETS[2].d, f = st.f;
        var standBack = 3.0 * f / REF_F;
        var rel = function (ff) { var sb = 3.0 * ff / REF_F; return (sb) / (towerD + sb - 3.0); };
        var ratio = rel(f) / rel(REF_F);
        $('ls-cannot-main').textContent = 'Keep her the same size in frame and the lens decides where you stand. At ' + Math.round(f) +
            'mm that is ' + standBack.toFixed(1) + 'm from her. She is unchanged. The tower behind her is not.';
        $('ls-cannot-bars').innerHTML = bar('her, held', 1, Math.max(ratio, 1.2)) + bar('tower at 35mm', 1, Math.max(ratio, 1.2)) +
            bar('tower at ' + Math.round(f) + 'mm', ratio, Math.max(ratio, 1.2), true);
        $('ls-cannot-note').textContent = 'Same woman, same size in frame: the tower is ' + ratio.toFixed(2) +
            '× the size it was at 35mm. A crop of one photograph cannot show this, because a crop has no camera position.';
    }
    function bar(label, val, max, hot) {
        var pct = Math.max(2, Math.min(100, val / max * 100));
        return '<div class="ls-bar"><span>' + label + '</span><span class="ls-track"><span class="ls-fill' + (hot ? ' hot' : '') +
            '" style="width:' + pct.toFixed(1) + '%"></span><em>' + val.toFixed(2) + '×</em></span></div>';
    }
    function note() {
        var o = optics();
        $('ls-note-body').innerHTML =
            '<p>The camera is fixed ' + '3.0m from her on a Shiba street, on a full-frame (36mm) sensor. The lens is ' + Math.round(st.f) +
            'mm, a ' + o.aov.toFixed(1) + '° horizontal field of view, at f/' + st.N + ', focused at ' + (st.s === Infinity ? 'infinity' : mLabel(st.s)) + '.</p>' +
            '<p>Everything from ' + mLabel(o.near) + ' to ' + mLabel(o.far) + ' is acceptably sharp. Her face is ' + blurPhrase(radiusAt(TARGETS[0].d)) +
            ', the bicycle shop (about ' + Math.round(TARGETS[1].d) + 'm) is ' + blurPhrase(radiusAt(TARGETS[1].d)) + ', and Tokyo Tower (about ' +
            Math.round(TARGETS[2].d / 10) * 10 + 'm) is ' + blurPhrase(radiusAt(TARGETS[2].d)) + ' on this screen. The shutter would be ' + shutterLabel() + '.</p>' +
            '<p>' + $('ls-cannot-note').textContent + '</p>';
    }

    /* rack focus: an eased pull, or a jump when motion is reduced */
    var pull = 0;
    function focusTo(s) {
        cancelAnimationFrame(pull);
        var from = invS(), to = s === Infinity ? 0 : 1 / s;
        var done = function () { st.s = s; $('ls-focus').value = tFromS(s); schedule(); };
        if ((reduceMotion && reduceMotion.matches) || !ready) return done();
        var t0 = performance.now(), dur = 520;
        (function step(now) {
            var t = Math.min(1, (now - t0) / dur), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            var inv = from + (to - from) * e;
            st.s = inv <= 0.0005 ? Infinity : 1 / inv; $('ls-focus').value = tFromS(st.s); render();
            if (t < 1) pull = requestAnimationFrame(step); else done();
        })(t0);
    }

    $('ls-focal').addEventListener('input', function (e) { st.f = +fFromT(+e.target.value).toFixed(1); schedule(); });
    $('ls-aperture').addEventListener('input', function (e) { st.N = STOP[+e.target.value]; schedule(); });
    $('ls-focus').addEventListener('input', function (e) { cancelAnimationFrame(pull); st.s = sFromT(+e.target.value); schedule(); });
    $('ls-auto').addEventListener('change', function (e) { st.auto = e.target.checked; schedule(); });
    $('ls-depthview').addEventListener('change', function (e) { st.depthView = e.target.checked; schedule(); });
    Array.prototype.forEach.call(root.querySelectorAll('[data-f]'), function (b) {
        b.addEventListener('click', function () { st.f = +b.dataset.f; $('ls-focal').value = Math.round(tFromF(st.f)); schedule(); });
    });
    TARGETS.forEach(function (t) {
        var b = $('ls-t-' + t.key); if (b) b.addEventListener('click', function () { focusTo(t.d); });
    });
    function bindCanvas() {
        cv.addEventListener('click', function (e) {
            var r = cv.getBoundingClientRect();
            var p = canvasToPlate((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H);
            if (p.x < 0 || p.y < 0 || p.x >= W || p.y >= H) return;
            var d = depthAt(p.x, p.y); if (d) focusTo(d);
        });
    }
    bindCanvas();
    $('ls-text').addEventListener('click', function (e) {
        var on = document.body.classList.toggle('ls-text-only');
        e.target.setAttribute('aria-expanded', on ? 'true' : 'false');
        e.target.textContent = on ? 'Show the frame' : 'Show just the text';
        if (on) note();
    });

    /* ---------- load ---------- */
    function load(src) {
        return new Promise(function (res, rej) {
            var i = new Image(); i.decoding = 'async';
            i.onload = function () { res(i); }; i.onerror = rej; i.src = src;
        });
    }
    Promise.all([load(root.dataset.plate), load(root.dataset.behind), load(root.dataset.depth)]).then(function (im) {
        plateImg = im[0]; TW = im[2].naturalWidth; TH = im[2].naturalHeight;
        depthData = pixels(im[2]);
        TARGETS.forEach(function (t) {
            var d = depthAt(t.x, t.y); if (d) t.d = d;
            var lab = $('ls-t-' + t.key + '-d'); if (lab) lab.textContent = mLabel(t.d, 1).replace(/\.0m$/, 'm');
        });
        var ok = false;
        try { ok = initGL(im[0], im[1], im[2]); } catch (err) { ok = false; if (window.console) console.warn('lens-sim:', err); }
        ready = true;
        if (!ok) { gl = null; fallback(); }
        root.classList.add('is-ready');
        render();
    }).catch(function () { var nb = $('ls-nogl'); if (nb) { nb.hidden = false; nb.textContent = 'The photograph did not load. The numbers below are still true.'; } render(); });
    render();
})();
