(function () {
	// Makes the before/after slider (.qv-cmp, built in an HTML widget) follow the mouse without clicking.
	// The slider only moves while it thinks the pointer is held, so we hold it for the whole hover.
	function send(el, type, e) {
		el.dispatchEvent(new PointerEvent(type, {
			bubbles: true,
			clientX: e.clientX,
			clientY: e.clientY,
			pointerId: 1,
			pointerType: 'mouse'
		}));
	}

	function setup(el) {
		if (el.dataset.hoverFollow) {
			return;
		}
		el.dataset.hoverFollow = '1';

		el.addEventListener('pointermove', function (e) {
			if (!e.isTrusted || e.pointerType !== 'mouse') {
				return;
			}
			if (!el.classList.contains('is-held')) {
				send(el, 'pointerdown', e);
			}
			el.classList.add('is-hover-follow');
		});

		el.addEventListener('pointerleave', function (e) {
			if (!e.isTrusted || e.pointerType !== 'mouse') {
				return;
			}
			// Repeat the last position so the slider sees zero speed and doesn't fling to an edge.
			for (var i = 0; i < 6; i++) {
				send(el, 'pointermove', e);
			}
			send(el, 'pointerup', e);
			el.classList.remove('is-hover-follow');
		});
	}

	function init() {
		if (!window.PointerEvent) {
			return;
		}
		document.querySelectorAll('.qv-cmp').forEach(setup);
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})();
