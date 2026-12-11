/* Phase landing pages (pre-production, production and post-production
 * index.html), adapted from the Figma Make version: marks the card under the
 * pointer or keyboard focus (or, on phones, the one in view) as active, and
 * moves the production "monitor" frame onto it. */
(() => {
    const phase = document.querySelector('.phase-index');

    if (!phase) return;

    const sequence = phase.querySelector('.phase-sequence');
    const cards = [...phase.querySelectorAll('.toc-item')];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileLayout = window.matchMedia('(max-width: 800px)');

    const positionFocusFrame = (card) => {
        const usesFocusFrame = phase.classList.contains('phase-production')
            || (phase.classList.contains('phase-post') && mobileLayout.matches);

        if (!sequence || !usesFocusFrame) return;

        const sequenceBounds = sequence.getBoundingClientRect();
        const cardBounds = card.getBoundingClientRect();

        sequence.style.setProperty('--focus-x', `${cardBounds.left - sequenceBounds.left}px`);
        sequence.style.setProperty('--focus-y', `${cardBounds.top - sequenceBounds.top}px`);
        sequence.style.setProperty('--focus-width', `${cardBounds.width}px`);
        sequence.style.setProperty('--focus-height', `${cardBounds.height}px`);
    };

    const selectCard = (card) => {
        const index = cards.indexOf(card);

        if (index < 0) return;

        phase.style.setProperty('--active-card', index);
        cards.forEach((item) => {
            item.classList.toggle('is-active', item === card);
        });
        positionFocusFrame(card);
    };

    cards.forEach((card) => {
        card.addEventListener('pointerenter', () => selectCard(card));
        card.addEventListener('focus', () => selectCard(card));

        if (!reduceMotion.matches && phase.classList.contains('phase-production')) {
            card.addEventListener('pointermove', (event) => {
                const bounds = card.getBoundingClientRect();
                const x = ((event.clientX - bounds.left) / bounds.width) - 0.5;
                const y = ((event.clientY - bounds.top) / bounds.height) - 0.5;

                card.style.setProperty('--camera-x', x.toFixed(3));
                card.style.setProperty('--camera-y', y.toFixed(3));
            });

            card.addEventListener('pointerleave', () => {
                card.style.setProperty('--camera-x', 0);
                card.style.setProperty('--camera-y', 0);
            });
        }
    });

    selectCard(cards[0]);

    if (mobileLayout.matches && 'IntersectionObserver' in window) {
        const visibility = new Map(cards.map((card) => [card, 0]));
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                visibility.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0);
            });

            const activeCard = [...visibility.entries()]
                .sort((a, b) => b[1] - a[1])[0];

            if (activeCard && activeCard[1] > 0.35) {
                selectCard(activeCard[0]);
            }
        }, {
            rootMargin: '-12% 0px -28%',
            threshold: [0.35, 0.55, 0.75]
        });

        cards.forEach((card) => observer.observe(card));
    }

    window.addEventListener('resize', () => {
        positionFocusFrame(phase.querySelector('.toc-item.is-active') || cards[0]);
    });
    window.addEventListener('load', () => {
        positionFocusFrame(phase.querySelector('.toc-item.is-active') || cards[0]);
    }, { once: true });
    requestAnimationFrame(() => {
        phase.classList.add('is-ready');
        positionFocusFrame(phase.querySelector('.toc-item.is-active') || cards[0]);
    });
})();
