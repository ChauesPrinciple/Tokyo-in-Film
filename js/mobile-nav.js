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

// Reduced motion: looping banner and hero videos hold their first frame
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function holdVideos() {
    if (!reduceMotion.matches) return;
    document.querySelectorAll('video[autoplay]').forEach((v) => {
        v.autoplay = false;
        v.pause();
        try { v.currentTime = 0; } catch (e) { /* not loaded yet */ }
    });
}
holdVideos();
if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', holdVideos);
