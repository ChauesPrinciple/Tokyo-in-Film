const mobileMenu = document.getElementById('mobile-menu');
const navList = document.querySelector('.nav-list');

function setMenu(open) {
    navList.classList.toggle('active', open);
    mobileMenu.classList.toggle('is-active', open);
    mobileMenu.setAttribute('aria-expanded', String(open));
}

if (mobileMenu && navList) {
    mobileMenu.addEventListener('click', () => {
        setMenu(!navList.classList.contains('active'));
    });
    // Tapping a link closes the menu (matters for same-page anchors)
    navList.addEventListener('click', (e) => {
        if (e.target.closest('a') && navList.classList.contains('active')) setMenu(false);
    });
}

// Site switcher (Tokyo in Film / Ancient Literature)
const logo = document.querySelector('.logo');
const logoToggle = document.querySelector('.logo-toggle');

function setSwitcher(open) {
    logo.classList.toggle('active', open);
    if (logoToggle) logoToggle.setAttribute('aria-expanded', String(open));
}

if (logo) {
    logo.addEventListener('click', (e) => {
        // Toggle on the wordmark, not on a link inside the dropdown
        if (!e.target.closest('.dropdown-item')) {
            setSwitcher(!logo.classList.contains('active'));
        }
    });

    // Close when clicking outside
    document.addEventListener('click', (e) => {
        if (!logo.contains(e.target)) setSwitcher(false);
    });
}

// Escape closes whichever is open and returns focus to its button
document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (logo && logo.classList.contains('active')) {
        setSwitcher(false);
        if (logoToggle) logoToggle.focus();
    } else if (navList && navList.classList.contains('active')) {
        setMenu(false);
        mobileMenu.focus();
    }
});

// Top menu marker (2026-12-14): a viewfinder frame sits on the current page's
// link and slides to any link you point at. When it lands, the link lights in
// its own colour and that colour runs out through the background wave pattern
// as one ring. Wide screens only (the menu is a dropdown below 1101px).
// Under reduced motion the frame moves without sliding and no ring is sent.
(() => {
    const list = document.querySelector('.nav-list');
    if (!list) return;
    const links = [...list.querySelectorAll('a')];
    if (!links.length) return;
    const colours = ['#A78BFA', '#FBBF24', '#38BDF8', '#FB7185', '#34D399', '#F472B6', '#2DD4BF'];
    links.forEach((a, i) => a.style.setProperty('--nav-colour', colours[i % colours.length]));

    const wide = window.matchMedia('(min-width: 1101px)');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');

    const frame = document.createElement('span');
    frame.className = 'nav-marker';
    frame.setAttribute('aria-hidden', 'true');
    frame.innerHTML = '<i></i><i></i><i></i><i></i>';
    list.appendChild(frame);

    const wave = document.createElement('div');
    wave.className = 'nav-wave';
    wave.setAttribute('aria-hidden', 'true');
    document.body.appendChild(wave);

    const home = links.find((a) => a.classList.contains('active')) || null;
    let at = null;
    let settle = 0;
    let rippling = 0;

    const ripple = (a) => {
        if (still.matches) return;
        const r = a.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 120;
        wave.style.setProperty('--wave-x', `${x}px`);
        wave.style.setProperty('--wave-y', `${y}px`);
        wave.style.backgroundColor = a.style.getPropertyValue('--nav-colour');
        const start = performance.now();
        const duration = 1900;
        const id = ++rippling;
        wave.classList.add('on');
        const step = (now) => {
            if (id !== rippling) return;
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 2.2);
            wave.style.setProperty('--wave-r', `${eased * far}px`);
            wave.style.opacity = String(0.6 * (1 - t * t));
            if (t < 1) requestAnimationFrame(step);
            else wave.classList.remove('on');
        };
        requestAnimationFrame(step);
    };

    const moveTo = (a, send) => {
        if (!wide.matches || !a) {
            frame.classList.remove('on');
            links.forEach((l) => l.classList.remove('nav-lit'));
            at = null;
            return;
        }
        const listBox = list.getBoundingClientRect();
        const box = a.getBoundingClientRect();
        const travel = at && at !== a && !still.matches;
        frame.classList.toggle('travel', !!travel);
        frame.style.setProperty('--mx', `${box.left - listBox.left - 10}px`);
        frame.style.setProperty('--my', `${box.top - listBox.top - 7}px`);
        frame.style.setProperty('--mw', `${box.width + 20}px`);
        frame.style.setProperty('--mh', `${box.height + 14}px`);
        frame.style.setProperty('--mc', a.style.getPropertyValue('--nav-colour'));
        frame.classList.add('on');
        links.forEach((l) => l.classList.toggle('nav-lit', l === a));
        const changed = at !== a;
        at = a;
        clearTimeout(settle);
        settle = setTimeout(() => {
            frame.classList.remove('travel');
            if (send && changed) ripple(a);
        }, travel ? 320 : 0);
    };

    links.forEach((a) => {
        a.addEventListener('pointerenter', () => moveTo(a, true));
        a.addEventListener('focus', () => moveTo(a, true));
    });
    list.addEventListener('pointerleave', () => moveTo(home, false));
    list.addEventListener('focusout', (e) => { if (!list.contains(e.relatedTarget)) moveTo(home, false); });
    wide.addEventListener('change', () => { at = null; moveTo(home, false); });
    window.addEventListener('resize', () => { if (at) { const a = at; at = null; moveTo(a, false); } });

    // Land on the current page once the fonts have set the link widths.
    const start = () => moveTo(home, true);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
    else window.addEventListener('load', start);
})();
