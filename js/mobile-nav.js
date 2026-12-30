const mobileMenu = document.getElementById('mobile-menu');
const navList = document.querySelector('.nav-list');

// Filmmaking Tools: a dropdown on wide screens, expands in place in the mobile menu
const tools = document.querySelector('.nav-tools');
const toolsToggle = tools && tools.querySelector('button');

function setTools(open) {
    if (!toolsToggle) return;
    tools.classList.toggle('open', open);
    toolsToggle.setAttribute('aria-expanded', String(open));
}

function setMenu(open) {
    if (!open) setTools(false);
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

if (toolsToggle) {
    toolsToggle.addEventListener('click', () => setTools(!tools.classList.contains('open')));

    const closeOutside = (e) => { if (!tools.contains(e.target)) setTools(false); };
    document.addEventListener('click', closeOutside);
    // iOS sends no click for a tap on plain page content, so listen for the tap
    // itself there. Inside the menu, wait for the click so nothing moves under it.
    document.addEventListener('pointerup', (e) => { if (!navList.contains(e.target)) closeOutside(e); });
    // Tabbing out closes the dropdown on wide screens
    tools.addEventListener('focusout', (e) => {
        if (e.relatedTarget && !tools.contains(e.relatedTarget) && window.matchMedia('(min-width: 1101px)').matches) setTools(false);
    });
    // Coming back from a tool with the Back button: start closed
    window.addEventListener('pageshow', (e) => { if (e.persisted) setMenu(false); });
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
    } else if (tools && tools.classList.contains('open')) {
        setTools(false);
        toolsToggle.focus();
    } else if (navList && navList.classList.contains('active')) {
        setMenu(false);
        mobileMenu.focus();
    }
});

// Top menu marker (2026-12-14, click burst and section hue 2026-12-18): a
// viewfinder frame sits on the current page's link and slides to any link you
// point at. Clicking a link sends that link's colour out through the background
// wave pattern as one ring; the page you land on plays it from its own menu
// link (or from the menu button below 1101px, where the menu is a dropdown).
// The ring plays even under reduced motion, by the author's choice. Every page
// in a section also tints the background wave pattern with the section colour.
(() => {
    const list = document.querySelector('.nav-list');
    if (!list) return;
    // The seven top-level items; the tool links inside the dropdown are not among them
    const links = [...list.querySelectorAll(':scope > li > a, :scope > li > button')];
    if (!links.length) return;
    const colours = ['#A78BFA', '#FBBF24', '#38BDF8', '#FB7185', '#34D399', '#F472B6', '#2DD4BF'];
    links.forEach((a, i) => a.style.setProperty('--nav-colour', colours[i % colours.length]));

    const wide = window.matchMedia('(min-width: 1101px)');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    const home = links.find((a) => a.classList.contains('active')) || null;
    const colourOf = (a) => a.style.getPropertyValue('--nav-colour');

    // Section hue: the background wave pattern takes the current section's colour
    if (home) {
        document.documentElement.style.setProperty('--page-hue', colourOf(home));
        document.body.classList.add('has-page-hue');
    }

    const frame = document.createElement('span');
    frame.className = 'nav-marker';
    frame.setAttribute('aria-hidden', 'true');
    frame.innerHTML = '<i></i><i></i><i></i><i></i>';
    list.appendChild(frame);

    const wave = document.createElement('div');
    wave.className = 'nav-wave';
    wave.setAttribute('aria-hidden', 'true');
    document.body.appendChild(wave);

    let at = null;
    let settle = 0;
    let rippling = 0;

    const ripple = (from, colour) => {
        const r = from.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 120;
        wave.style.setProperty('--wave-x', `${x}px`);
        wave.style.setProperty('--wave-y', `${y}px`);
        wave.style.backgroundColor = colour;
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

    const moveTo = (a) => {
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
        frame.style.setProperty('--mc', colourOf(a));
        frame.classList.add('on');
        links.forEach((l) => l.classList.toggle('nav-lit', l === a));
        at = a;
        clearTimeout(settle);
        settle = setTimeout(() => frame.classList.remove('travel'), travel ? 320 : 0);
    };

    // A click starts the burst at once; the page it opens plays it in full.
    const KEY = 'tif-nav-burst';
    links.forEach((a) => {
        a.addEventListener('pointerenter', () => moveTo(a));
        a.addEventListener('focus', () => moveTo(a));
        a.addEventListener('click', (e) => {
            if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            // The tools button opens a dropdown, not a page: its ring plays here only
            if (a === toolsToggle) {
                if (wide.matches && tools.classList.contains('open')) ripple(a, colourOf(a));
                return;
            }
            try { sessionStorage.setItem(KEY, colourOf(a)); } catch (err) { /* storage off */ }
            ripple(wide.matches ? a : (document.getElementById('mobile-menu') || a), colourOf(a));
        });
    });
    list.addEventListener('pointerleave', () => moveTo(home));
    list.addEventListener('focusout', (e) => { if (!list.contains(e.relatedTarget)) moveTo(home); });
    wide.addEventListener('change', () => { at = null; moveTo(home); });
    window.addEventListener('resize', () => { if (at) { const a = at; at = null; moveTo(a); } });

    // Land on the current page once the fonts have set the link widths, and
    // play the burst if this page was opened from a menu click.
    const start = () => {
        moveTo(home);
        let colour = null;
        try { colour = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch (err) { /* storage off */ }
        if (!colour) return;
        const from = wide.matches ? (home || list) : (document.getElementById('mobile-menu') || list);
        ripple(from, colour);
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
    else window.addEventListener('load', start);
})();
