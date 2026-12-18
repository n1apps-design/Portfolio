/* Category filter: show only the cards in the chosen category. */
(function () {
	var section = document.getElementById('work');
	if (!section) {
		return;
	}
	var buttons = section.querySelectorAll('[data-filter]');
	var track = section.querySelector('[data-work-track]');
	buttons.forEach(function (btn) {
		btn.addEventListener('click', function () {
			var f = btn.dataset.filter;
			buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
			track.querySelectorAll('.pf-item').forEach(function (item) {
				item.hidden = f !== 'All' && item.dataset.categories.split('|').indexOf(f) < 0;
			});
			track.scrollTo({ left: 0 });
		});
	});
})();

/* Homepage "Selected work" carousel (WorkCarousel.astro):
   a liquid-glass cursor over the cards, plus mouse grab-and-swipe.

   The glass is Bencho's "Glass bubble" (LiquidGlass), MIT licensed — bencho.dev/licence —
   ported from React to plain JS. Bencho's comments are kept as they were (marked
   "Bencho:"); notes about this port are marked "Port:". */
(function () {
	var section = document.getElementById('work');
	if (!section || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
		return;
	}

	function track() {
		return section.querySelector('[data-work-track]');
	}

	/* ── inlined from lab/spring ──────────────────────── */
	/* Bencho: ── one spring, for everything that settles ───────────────
	   The maths was already on this bench twice, copied by hand:
	   Humidity's wheel and Brightness's column both accumulate
	   velocity toward a target, damp it, and snap when both the
	   delta and the velocity fall under 0.02. Two copies is a
	   coincidence; five would be a policy, so it comes out here
	   before the elastic blocks are written against it.

	   The two shipped copies are deliberately NOT refactored onto
	   this. They work, they are tuned, and rewriting the innards
	   of two live components to prove a point about duplication
	   is how a good afternoon becomes a bad one. This is the one
	   new code uses.

	   Frames, not milliseconds. `dt` is expressed in sixtieths of
	   a second and the damping is RAISED to it rather than
	   multiplied by it, so a dropped frame decays the same amount
	   of energy as the two frames it replaced. Multiplying is the
	   version that makes a spring behave differently on a busy
	   page, which is the hardest kind of bug to see.

	   The loop parks itself the moment the value has settled.
	   CLAUDE.md is not complimentary about the one permanent
	   requestAnimationFrame already on this bench and there is no
	   case for five more. */

	/* Bencho: Read once, the way the wheel and the pill nav do. A
	   preference, not a live input. */
	var still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

	/* Bencho: COW was Bencho's own pictures, which is not licensed
	   to travel. Point this at yours.
	   Port: there is no fixed picture here. The "photograph" is the page under the bubble — the
	   card backgrounds, the card thumbnails, the title and blurb text and the round button — drawn
	   fresh into the texture every frame the bubble or the cards move (see paint()). */

	/* Bencho: ══ Glass bubble, liquid ═════════════════════════════════
	   A ball of glass you drag over a photograph. It bends what is
	   under it — a little bigger in the middle, hard at the rim —
	   splits the colour a hair at the very edge, catches the light
	   along its top, and can be carried off the picture onto the
	   card, where there is nothing to bend and it is only light and
	   shadow.

	   ── A SHADER, NOT A FILTER ──────────────────────────────
	   The first Glass bubble was an SVG displacement map through a
	   backdrop filter, and it is still there for the Lens page.
	   What it could not do is know where its own edge was: a map
	   is a picture, drawn once, so the rim was a band of numbers
	   rather than a surface. Here the page is a texture and every
	   pixel asks a signed distance function how far it is from
	   the capsule's edge, which is what lets the bend, the rim
	   light and the shadow all follow the SAME edge exactly —
	   including while the capsule stretches under a fast drag.

	   ── THE RIM READS OUTWARD ───────────────────────────────
	   Near the edge each pixel samples from further out along the
	   edge's normal, so the band round the rim shows what is just
	   outside it, gathered in. That is what makes text curve at
	   the edge of real glass. The middle only magnifies. */

	/* Port: the bubble is a cursor, so the canvas is small and travels with it. SIZE is the ball's
	   diameter in CSS px: 80 (60 until 2026-11-09; Bencho's own range is 100–280). ROOM is the
	   clear margin round it for the stretch and the shadow it casts. */
	var SIZE = 80;
	var ROOM = 32;
	var C = SIZE + ROOM * 2;
	var BEND = 60;   // Bencho: how hard the rim bends, 0..100
	var FRINGE = 30; // Bencho: how far the colours part at the edge, 0..40

	var VERT = [
		'attribute vec2 pos;',
		'varying vec2 vUv;',
		'void main() {',
		'  vUv = vec2(pos.x * 0.5 + 0.5, 0.5 - pos.y * 0.5);',
		'  gl_Position = vec4(pos, 0.0, 1.0);',
		'}'
	].join('\n');

	/* Port: Bencho's fragment shader, with three changes, each marked in it:
	   1. outside the ball the canvas is transparent (only the shadow is drawn), because the real
	      page is right underneath; the texture is only ever seen through the glass;
	   2. the fixed pixel distances (rim band, shadow, bevel floor) are multiplied by `px` (the device
	      pixel ratio) and the shadow by `sc` (this ball's size against Bencho's 180px default), so a
	      80px ball still has a thin rim and a proportionate shadow;
	   3. the bevel floor is 14px instead of 22px: at 80px Bencho's own rule (0.36 × radius) gives 14.4px,
      so the rim bends and the middle still magnifies instead of being all rim. */
	var FRAG = [
		'precision highp float;',
		'uniform sampler2D tex;',
		'uniform vec2 res;',
		'uniform vec2 c;',
		'uniform vec2 b;',
		'uniform float r;',
		'uniform float bend;',
		'uniform float fringe;',
		'uniform float dark;',
		'uniform float px;',
		'uniform float sc;',
		'varying vec2 vUv;',
		'',
		'float sdf(vec2 p) {',
		'  vec2 q = abs(p - c) - b + vec2(r);',
		'  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;',
		'}',
		'',
		'vec4 read(vec2 p) {',
		'  return texture2D(tex, clamp(p / res, 0.0, 1.0));',
		'}',
		'',
		'void main() {',
		'  vec2 p = vUv * res;',
		'  float d = sdf(p);',
		'  /* Port (1): nothing of the texture outside the ball */',
		'  vec4 col = vec4(0.0);',
		'',
		'  /* Bencho: what it casts: soft, a little below. It darkens the picture',
		'     where there is one and is a shadow of its own where there',
		'     is not. */',
		'  float ds = sdf(p - vec2(0.0, 9.0 * px * sc));',
		'  float sh = (1.0 - smoothstep(-8.0 * px * sc, 26.0 * px * sc, ds)) * mix(0.14, 0.3, dark);',
		'  if (d > 0.0) col = vec4(col.rgb * (1.0 - sh), col.a) + vec4(0.0, 0.0, 0.0, sh * (1.0 - col.a));',
		'',
		'  if (d < 1.0 * px) {',
		'    float e = 1.5 * px;',
		'    vec2 n = normalize(vec2(',
		'      sdf(p + vec2(e, 0.0)) - sdf(p - vec2(e, 0.0)),',
		'      sdf(p + vec2(0.0, e)) - sdf(p - vec2(0.0, e))',
		'    ) + 1e-5);',
		'    /* Bencho: the bending band scales with the ball, so a big one is',
		'       still a lens and a small one is not all rim',
		'       Port (3): floor 14px, not 22px */',
		'    float bevel = min(b.y, max(14.0 * px, b.y * 0.36));',
		'    /* Bencho: 0 at the rim, 1 once past the bevel */',
		'    float t = clamp(-d / bevel, 0.0, 1.0);',
		'    float edge = pow(1.0 - t, 2.4);',
		'',
		'    vec2 mag = c + (p - c) / 1.1;',
		'    vec2 off = n * edge * bevel * 1.1 * bend;',
		'    vec2 q = mag + off;',
		'    vec4 mid = read(q);',
		'    vec4 g = vec4(read(q + off * fringe).r, mid.g, read(q - off * fringe).b, mid.a);',
		'',
		'    /* Bencho: the light: a thin lit band just inside the edge, bright',
		'       where it faces up-left, a weaker catch on the far side',
		'       where light has come through and out again */',
		'    vec2 L = normalize(vec2(-0.55, -0.85));',
		'    float rim = smoothstep(0.0, 1.6 * px, -d) * (1.0 - smoothstep(1.6 * px, 4.5 * px, -d));',
		'    float lit = max(dot(n, L), 0.0);',
		'    float far = max(dot(n, -L), 0.0);',
		'    g.rgb *= mix(1.03, 1.08, dark);',
		'    /* Bencho: light is added as light: colour and coverage together, so',
		'       it shows on the card as well as on the picture */',
		'    float light = rim * (0.18 + 0.75 * lit) + rim * far * 0.22 + edge * mix(0.05, 0.08, dark);',
		'    g += vec4(vec3(light), light);',
		'    g = clamp(g, 0.0, 1.0);',
		'',
		'    float a = 1.0 - smoothstep(-0.6 * px, 0.6 * px, d);',
		'    col = mix(col, g, a);',
		'  }',
		'  gl_FragColor = col;',
		'}'
	].join('\n');

	function clamp(v, a, b) {
		return Math.min(b, Math.max(a, v));
	}

	function compile(gl) {
		function sh(type, src) {
			var s = gl.createShader(type);
			gl.shaderSource(s, src);
			gl.compileShader(s);
			return s;
		}
		var prog = gl.createProgram();
		gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
		gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
		gl.linkProgram(prog);
		if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
			return null;
		}
		return prog;
	}

	/* ── set up once ───────────────────────────────────────── */
	var dpr = Math.min(2, window.devicePixelRatio || 1);
	var cv = document.createElement('canvas');
	cv.className = 'iw-glass';
	cv.setAttribute('aria-hidden', 'true');
	cv.width = Math.round(C * dpr);
	cv.height = Math.round(C * dpr);
	cv.style.width = C + 'px';
	cv.style.height = C + 'px';

	var G = null;
	var g = cv.getContext('webgl', { antialias: true, premultipliedAlpha: true, alpha: true });
	if (g) {
		var prog = compile(g);
		if (prog) {
			var buf = g.createBuffer();
			g.bindBuffer(g.ARRAY_BUFFER, buf);
			g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
			var loc = g.getAttribLocation(prog, 'pos');
			g.enableVertexAttribArray(loc);
			g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
			var tex = g.createTexture();
			g.bindTexture(g.TEXTURE_2D, tex);
			g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
			g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
			g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
			g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
			g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
			G = { g: g, prog: prog, tex: tex, u: {} };
			['res', 'c', 'b', 'r', 'bend', 'fringe', 'dark', 'px', 'sc'].forEach(function (n) {
				G.u[n] = g.getUniformLocation(prog, n);
			});
		}
	}

	// Port: no WebGL (rare) — fall back to the plain CSS glass ring from the stylesheet.
	var el = G ? cv : document.createElement('div');
	if (!G) {
		el.className = 'iw-drag-cursor';
		el.setAttribute('aria-hidden', 'true');
	}
	document.body.appendChild(el);

	/* ── the page under the glass ──────────────────────────── */
	var page = document.createElement('canvas');
	page.width = cv.width;
	page.height = cv.height;
	var px2d = page.getContext('2d');
	var badImg = typeof WeakSet === 'function' ? new WeakSet() : null;

	function hit(r, L, T) {
		return r.right > L && r.left < L + C && r.bottom > T && r.top < T + C;
	}

	function roundRect(x, l, t, w, h, rad) {
		rad = Math.min(rad, w / 2, h / 2);
		x.beginPath();
		x.moveTo(l + rad, t);
		x.arcTo(l + w, t, l + w, t + h, rad);
		x.arcTo(l + w, t + h, l, t + h, rad);
		x.arcTo(l, t + h, l, t, rad);
		x.arcTo(l, t, l + w, t, rad);
		x.closePath();
	}

	function drawImg(x, im) {
		if (!im.complete || !im.naturalWidth || (badImg && badImg.has(im))) {
			return;
		}
		var r = im.getBoundingClientRect();
		var fit = getComputedStyle(im).objectFit;
		var nw = im.naturalWidth, nh = im.naturalHeight;
		var s = fit === 'contain' ? Math.min(r.width / nw, r.height / nh) : Math.max(r.width / nw, r.height / nh);
		var iw = fit === 'fill' ? r.width : nw * s;
		var ih = fit === 'fill' ? r.height : nh * s;
		x.save();
		x.beginPath();
		x.rect(r.left, r.top, r.width, r.height);
		x.clip();
		x.drawImage(im, r.left + (r.width - iw) / 2, r.top + (r.height - ih) / 2, iw, ih);
		x.restore();
	}

	// Port: text is drawn word by word from the live layout, so it lines up with what is on screen.
	function drawText(x, root, L, T) {
		var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
		var range = document.createRange();
		var node;
		while ((node = walker.nextNode())) {
			var parent = node.parentElement;
			if (!parent || !node.nodeValue.trim()) {
				continue;
			}
			var cs = getComputedStyle(parent);
			var fs = parseFloat(cs.fontSize);
			if (!fs || cs.visibility === 'hidden') {
				continue;
			}
			x.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
			x.fillStyle = cs.color;
			var text = node.nodeValue;
			var re = /\S+/g, m;
			while ((m = re.exec(text))) {
				range.setStart(node, m.index);
				range.setEnd(node, m.index + m[0].length);
				var r = range.getBoundingClientRect();
				if (!r.width || !hit(r, L, T)) {
					continue;
				}
				x.fillText(m[0], r.left, r.top + r.height / 2);
			}
		}
	}

	// Port: the round "View Project" button is drawn from its box (its label and arrow are CSS pseudo-elements).
	function drawButton(x, btn, L, T) {
		var r = btn.getBoundingClientRect();
		if (!r.width || !hit(r, L, T)) {
			return;
		}
		roundRect(x, r.left, r.top, r.width, r.height, r.height / 2);
		x.fillStyle = '#ffffff';
		x.fill();
		var cs = getComputedStyle(btn);
		var padR = parseFloat(cs.paddingRight) || 13;
		var ax = r.right - padR - 18, ay = r.top + r.height / 2 - 9, k = 18 / 24;
		x.strokeStyle = '#111111';
		x.lineWidth = 2 * k;
		x.lineCap = 'round';
		x.lineJoin = 'round';
		x.beginPath();
		x.moveTo(ax + 5 * k, ay + 12 * k);
		x.lineTo(ax + 19 * k, ay + 12 * k);
		x.moveTo(ax + 13 * k, ay + 6 * k);
		x.lineTo(ax + 19 * k, ay + 12 * k);
		x.lineTo(ax + 13 * k, ay + 18 * k);
		x.stroke();
		if (r.width > 70) {
			x.fillStyle = '#111111';
			x.font = '600 14px ' + cs.fontFamily;
			x.fillText('View Project', r.left + (parseFloat(cs.paddingLeft) || 20), r.top + r.height / 2);
		}
	}

	function paint(L, T) {
		var x = px2d;
		x.setTransform(1, 0, 0, 1, 0, 0);
		x.clearRect(0, 0, page.width, page.height);
		x.setTransform(dpr, 0, 0, dpr, -L * dpr, -T * dpr);
		x.textBaseline = 'middle';
		// the section is white; the cards are painted over it
		x.fillStyle = getComputedStyle(document.body).backgroundColor || '#ffffff';
		if (x.fillStyle === 'rgba(0, 0, 0, 0)') {
			x.fillStyle = '#ffffff';
		}
		x.fillRect(L, T, C, C);
		var t = track();
		if (!t) {
			return;
		}
		var cards = t.querySelectorAll('.pf-card');
		for (var i = 0; i < cards.length; i++) {
			var card = cards[i];
			var r = card.getBoundingClientRect();
			if (!hit(r, L, T)) {
				continue;
			}
			var cs = getComputedStyle(card);
			x.save();
			roundRect(x, r.left, r.top, r.width, r.height, parseFloat(cs.borderTopLeftRadius) || 0);
			x.clip();
			x.globalAlpha = parseFloat(cs.opacity) || 1;
			x.fillStyle = cs.backgroundColor;
			x.fillRect(r.left, r.top, r.width, r.height);
			var imgs = card.querySelectorAll('img');
			for (var j = 0; j < imgs.length; j++) {
				if (hit(imgs[j].getBoundingClientRect(), L, T)) {
					drawImg(x, imgs[j]);
				}
			}
			drawText(x, card, L, T);
			var btn = card.querySelector('.pf-card-cta');
			if (btn) {
				drawButton(x, btn, L, T);
			}
			x.restore();
		}
	}

	function upload() {
		var gg = G.g;
		gg.bindTexture(gg.TEXTURE_2D, G.tex);
		try {
			gg.texImage2D(gg.TEXTURE_2D, 0, gg.RGBA, gg.RGBA, gg.UNSIGNED_BYTE, page);
		} catch (err) {
			// Port: a cross-origin picture would taint the texture; forget the pictures and carry on.
			if (badImg) {
				section.querySelectorAll('img').forEach(function (im) { badImg.add(im); });
			}
		}
	}

	/* ── one frame ─────────────────────────────────────────── */
	var s = { x: -500, y: -500, vx: 0, vy: 0, tx: -500, ty: -500 };
	function draw() {
		var L = s.x - C / 2, T = s.y - C / 2;
		el.style.transform = 'translate3d(' + L.toFixed(1) + 'px,' + T.toFixed(1) + 'px,0)';
		if (!G) {
			return;
		}
		paint(L, T);
		upload();
		var gg = G.g, u = G.u;
		/* Bencho: a fast drag stretches it along the way it is going and
		   thins it across — the same volume, moving */
		var sp = Math.hypot(s.vx, s.vy);
		var stretch = still ? 0 : Math.min(0.14, sp * 0.012);
		var ax = sp > 0.01 ? Math.abs(s.vx) / sp : 1;
		var rad = SIZE / 2;
		var bx = rad * (1 + stretch * ax - stretch * 0.5 * (1 - ax));
		var by = rad * (1 + stretch * (1 - ax) - stretch * 0.5 * ax);
		gg.viewport(0, 0, cv.width, cv.height);
		gg.useProgram(G.prog);
		gg.uniform2f(u.res, cv.width, cv.height);
		gg.uniform2f(u.c, cv.width / 2, cv.height / 2);
		gg.uniform2f(u.b, bx * dpr, by * dpr);
		gg.uniform1f(u.r, Math.min(bx, by) * dpr);
		gg.uniform1f(u.bend, clamp(BEND, 0, 100) / 100);
		gg.uniform1f(u.fringe, clamp(FRINGE, 0, 40) / 100);
		gg.uniform1f(u.dark, 0);
		gg.uniform1f(u.px, dpr);
		gg.uniform1f(u.sc, SIZE / 180);
		gg.clearColor(0, 0, 0, 0);
		gg.clear(gg.COLOR_BUFFER_BIT);
		gg.drawArrays(gg.TRIANGLE_STRIP, 0, 4);
	}

	/* ── the loop: a spring toward the hand, then stop ─────── */
	var raf = 0, prev = 0, dirty = 0, shown = false;
	function tick(t) {
		var dt = prev ? clamp((t - prev) / 16.67, 0, 2.5) : 1;
		prev = t;
		if (still) {
			s.x = s.tx; s.y = s.ty; s.vx = 0; s.vy = 0;
		} else {
			var k = 0.22;
			var d = Math.pow(0.66, dt);
			s.vx = (s.vx + (s.tx - s.x) * k * dt) * d;
			s.vy = (s.vy + (s.ty - s.y) * k * dt) * d;
			s.x += s.vx * dt;
			s.y += s.vy * dt;
		}
		draw();
		if (dirty > 0) {
			dirty--;
		}
		var moving = Math.abs(s.tx - s.x) > 0.05 || Math.abs(s.ty - s.y) > 0.05 ||
			Math.abs(s.vx) > 0.05 || Math.abs(s.vy) > 0.05 || dirty > 0;
		if (moving && shown) {
			raf = requestAnimationFrame(tick);
		} else {
			raf = 0;
			prev = 0;
		}
	}
	function run() {
		if (!raf) {
			raf = requestAnimationFrame(tick);
		}
	}
	// Port: repaint for a few frames when what is under the glass moves (scroll, snap, filter reload).
	function refresh() {
		if (shown) {
			dirty = Math.max(dirty, 12);
			run();
		}
	}

	var placed = false;
	function show(on) {
		if (on === shown) {
			return;
		}
		shown = on;
		el.classList.toggle('is-visible', on);
		if (!on) {
			placed = false;
		}
	}
	function follow(e) {
		s.tx = e.clientX;
		s.ty = e.clientY;
		if (!placed) {
			// Port: appear where the pointer is, not fly in from the corner
			s.x = s.tx; s.y = s.ty; s.vx = 0; s.vy = 0;
			placed = true;
		}
		dirty = Math.max(dirty, 2);
		run();
	}

	section.addEventListener('scroll', refresh, true);
	window.addEventListener('scroll', function () {
		if (shown) {
			show(false);
		}
	}, { passive: true });

	/* ── grab and swipe ──────────────────────────────────────── */
	var down = false, dragged = false, startX = 0, startScroll = 0, lastX = 0, lastT = 0, velocity = 0, active = null;

	section.addEventListener('pointermove', function (e) {
		if (e.pointerType !== 'mouse') {
			return;
		}
		var t = track();
		var over = !!(t && t.contains(e.target)) || down;
		show(over);
		if (over) {
			follow(e);
		}

		if (down && active) {
			var dx = e.clientX - startX;
			if (Math.abs(dx) > 5) {
				dragged = true;
			}
			active.scrollLeft = startScroll - dx;
			var now = performance.now();
			if (now > lastT) {
				velocity = (e.clientX - lastX) / (now - lastT);
			}
			lastX = e.clientX;
			lastT = now;
		}
	});

	section.addEventListener('pointerleave', function (e) {
		if (e.pointerType === 'mouse' && !down) {
			show(false);
		}
	});

	section.addEventListener('pointerdown', function (e) {
		var t = track();
		if (e.pointerType !== 'mouse' || e.button !== 0 || !t || !t.contains(e.target)) {
			return;
		}
		down = true;
		dragged = false;
		active = t;
		startX = lastX = e.clientX;
		lastT = performance.now();
		velocity = 0;
		startScroll = t.scrollLeft;
		t.classList.add('is-dragging');
		e.preventDefault();
	});

	function release(e) {
		if (!down) {
			return;
		}
		down = false;
		var t = active;
		active = null;
		if (!t) {
			return;
		}
		// Port: carry a little momentum, then let scroll-snap settle on the nearest card.
		var target = t.scrollLeft - velocity * 180;
		t.classList.remove('is-dragging');
		t.scrollTo({ left: target, behavior: still ? 'auto' : 'smooth' });
		if (e && e.target && !t.contains(e.target)) {
			show(false);
		}
	}
	window.addEventListener('pointerup', release);
	window.addEventListener('blur', release);

	// Port: a drag must not open the project link under the pointer.
	section.addEventListener('click', function (e) {
		if (dragged) {
			e.preventDefault();
			e.stopPropagation();
			dragged = false;
		}
	}, true);

	section.addEventListener('dragstart', function (e) {
		var t = track();
		if (t && t.contains(e.target)) {
			e.preventDefault();
		}
	});
})();
