/* Journal assignment pages (kuleshov-effect, composition, audiovisual-juxtaposition, and the retired catharsis, visual-foreshadowing, rhythm-of-process)
 * the Documentary Project page and the homepage.
 *   - The section rail marks the section being read.
 *   - The film-frame hero leans toward the pointer, as on the phase guides.
 * It adds no words to the page. */
(() => {
    const page = document.querySelector('.journal-page, .doc-page, .home-page');
    if (!page) return;

    const rail = page.querySelector('.journal-rail, .doc-rail');
    if (rail) {
        const links = [...rail.querySelectorAll('a[href^="#"]')];
        const targets = links
            .map((link) => document.getElementById(link.hash.slice(1)))
            .filter(Boolean);

        const setActive = (id) => {
            links.forEach((link) => {
                const on = link.hash.slice(1) === id;
                link.classList.toggle('active', on);
                if (on) link.setAttribute('aria-current', 'true');
                else link.removeAttribute('aria-current');
            });
            const current = links.find((link) => link.classList.contains('active'));
            if (rail.scrollWidth > rail.clientWidth) {
                rail.scrollTo({ left: current ? current.offsetLeft - 16 : 0, behavior: 'smooth' });
            }
        };

        const update = () => {
            const line = window.innerHeight * 0.35;
            let id = '';
            targets.forEach((target) => {
                if (target.getBoundingClientRect().top <= line) id = target.id;
            });
            if (id !== rail.dataset.current) {
                rail.dataset.current = id;
                setActive(id);
            }
        };

        let ticking = false;
        window.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                ticking = false;
                update();
            });
        }, { passive: true });
        update();
    }

    const hero = page.querySelector('.stage-film-hero');
    if (hero && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        hero.addEventListener('pointermove', (event) => {
            const bounds = hero.getBoundingClientRect();
            hero.style.setProperty('--film-x', (((event.clientX - bounds.left) / bounds.width) - 0.5).toFixed(3));
            hero.style.setProperty('--film-y', (((event.clientY - bounds.top) / bounds.height) - 0.5).toFixed(3));
        });
        hero.addEventListener('pointerleave', () => {
            hero.style.setProperty('--film-x', 0);
            hero.style.setProperty('--film-y', 0);
        });
    }
})();
