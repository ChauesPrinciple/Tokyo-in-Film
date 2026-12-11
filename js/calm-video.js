/* Calm background video: hero and chapter-banner loops.
 *
 * The markup carries a poster and no autoplay, so without JavaScript (or
 * with reduced motion) the reader sees a still frame. This script:
 *   - plays a loop only while it is on screen,
 *   - leaves it on the poster when the OS asks for reduced motion,
 *   - adds a "Pause video" / "Play video" text button (WCAG 2.2.2),
 *   - remembers a pause for the rest of the visit, on every page.
 */
(function () {
    'use strict';

    var videos = document.querySelectorAll('video.hero-bg, video.chapter-banner');
    if (!videos.length) return;

    var KEY = 'tif-video-paused';
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    function storedPause() {
        try { return sessionStorage.getItem(KEY); } catch (e) { return null; }
    }
    function storePause(value) {
        try { sessionStorage.setItem(KEY, value); } catch (e) { /* private mode */ }
    }

    // Reader's own choice wins; otherwise follow the OS motion setting.
    function wantsMotion() {
        var s = storedPause();
        if (s === 'yes') return false;
        if (s === 'no') return true;
        return !reduce.matches;
    }

    var items = [];

    Array.prototype.forEach.call(videos, function (video) {
        video.muted = true;               // required for scripted play()
        video.removeAttribute('autoplay');

        // The button needs a positioned box that is exactly the video's size.
        // The homepage hero already is one; chapter banners get a wrapper.
        var box = video.parentElement;
        if (!video.classList.contains('hero-bg') || window.getComputedStyle(box).position === 'static') {
            box = document.createElement('div');
            box.className = 'calm-video';
            video.parentNode.insertBefore(box, video);
            box.appendChild(video);
        }

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'calm-video-toggle';
        box.appendChild(btn);

        var item = { video: video, btn: btn, visible: false };
        items.push(item);

        btn.addEventListener('click', function () {
            storePause(wantsMotion() ? 'yes' : 'no');
            items.forEach(sync);
        });
    });

    function sync(item) {
        var play = wantsMotion() && item.visible;
        item.btn.textContent = wantsMotion() ? 'Pause video' : 'Play video';
        if (play && item.video.paused) {
            var p = item.video.play();
            if (p && p.catch) p.catch(function () { /* autoplay refused: poster stays */ });
        } else if (!play && !item.video.paused) {
            item.video.pause();
        }
    }

    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                items.forEach(function (item) {
                    if (item.video === entry.target) {
                        item.visible = entry.isIntersecting;
                        sync(item);
                    }
                });
            });
        }, { threshold: 0.1 });
        items.forEach(function (item) { io.observe(item.video); });
    } else {
        items.forEach(function (item) { item.visible = true; sync(item); });
    }

    var onChange = function () { items.forEach(sync); };
    if (reduce.addEventListener) reduce.addEventListener('change', onChange);
    else if (reduce.addListener) reduce.addListener(onChange);
})();
