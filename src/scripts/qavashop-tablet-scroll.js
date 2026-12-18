/* Qavashop.com case study: the tablet mockup stays pinned while its screen scrolls through the page design. */
(function () {
	var stage = document.querySelector('[data-id="2617203c"]');
	if (!stage) {
		return;
	}
	var sticky = stage.querySelector('[data-id="4d6376bc"]');
	var screen = stage.querySelector('[data-id="c4d2251"]');
	var page = stage.querySelector('[data-id="756e9258"]');
	if (page && page.tagName !== 'IMG') {
		page = page.querySelector('img');
	}
	if (!sticky || !screen || !page) {
		return;
	}

	// Page pixels scrolled per pixel of inner screen travel. Lower = inner page scrolls faster.
	var SPEED = 0.6;
	var travel = 0;
	var distance = 0;
	var pinTop = 0;
	var queued = false;

	function update() {
		queued = false;
		var progress = distance ? (pinTop - stage.getBoundingClientRect().top) / distance : 0;
		progress = Math.min(1, Math.max(0, progress));
		page.style.transform = 'translate3d(0,' + (-progress * travel).toFixed(1) + 'px,0)';
	}

	function measure() {
		travel = Math.max(0, page.offsetHeight - screen.clientHeight);
		distance = travel * SPEED;
		var stickyHeight = sticky.offsetHeight;
		pinTop = Math.max(0, (window.innerHeight - stickyHeight) / 2);
		sticky.style.top = pinTop + 'px';
		stage.style.height = (stickyHeight + distance) + 'px';
		update();
	}

	function onScroll() {
		if (!queued) {
			queued = true;
			window.requestAnimationFrame(update);
		}
	}

	page.loading = 'eager';
	if (page.complete) {
		measure();
	} else {
		page.addEventListener('load', measure);
	}
	window.addEventListener('scroll', onScroll, { passive: true });
	window.addEventListener('resize', measure);
	window.addEventListener('load', measure);
})();
