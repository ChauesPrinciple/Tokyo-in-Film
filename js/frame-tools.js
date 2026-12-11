/* Read the frame: a "Show the grid" overlay and numbered notes on film stills.
 *
 * Markup (works without JavaScript: the notes are a plain numbered list):
 *
 *   <figure class="frame-read" data-grid="thirds">        data-grid: thirds | center
 *     <div class="frame-read-stage"><img src="..." alt="..."></div>
 *     <figcaption>...</figcaption>
 *     <ol class="frame-read-notes">                         optional
 *       <li data-x="60" data-y="25"><strong>Scale.</strong> ...</li>   x, y: percent of the frame
 *     </ol>
 *   </figure>
 */
(function () {
    'use strict';

    var SVG = 'http://www.w3.org/2000/svg';
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    var GRIDS = {
        thirds: [[33.333, 0, 33.333, 100], [66.667, 0, 66.667, 100], [0, 33.333, 100, 33.333], [0, 66.667, 100, 66.667]],
        center: [[50, 0, 50, 100], [0, 50, 100, 50]]
    };

    function makeGrid(kind) {
        var svg = document.createElementNS(SVG, 'svg');
        svg.setAttribute('class', 'frame-read-grid');
        svg.setAttribute('viewBox', '0 0 100 100');
        svg.setAttribute('preserveAspectRatio', 'none');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        ['under', 'over'].forEach(function (layer) {
            (GRIDS[kind] || GRIDS.thirds).forEach(function (l) {
                var line = document.createElementNS(SVG, 'line');
                line.setAttribute('class', layer);
                line.setAttribute('x1', l[0]); line.setAttribute('y1', l[1]);
                line.setAttribute('x2', l[2]); line.setAttribute('y2', l[3]);
                svg.appendChild(line);
            });
        });
        svg.style.display = 'none';
        return svg;
    }

    function toggleButton(label, pressed) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
        return b;
    }

    function noteTitle(li) {
        var s = li.querySelector('strong');
        return (s ? s.textContent : li.textContent).replace(/[.:]\s*$/, '').trim();
    }

    document.querySelectorAll('figure.frame-read').forEach(function (fig) {
        var stage = fig.querySelector('.frame-read-stage');
        if (!stage) return;

        var tools = document.createElement('div');
        tools.className = 'frame-read-tools';
        stage.insertAdjacentElement('afterend', tools);

        // 1. Grid overlay
        if (fig.dataset.grid) {
            var grid = makeGrid(fig.dataset.grid);
            stage.appendChild(grid);
            var gridBtn = toggleButton('Show the grid', false);
            gridBtn.addEventListener('click', function () {
                var on = gridBtn.getAttribute('aria-pressed') !== 'true';
                gridBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
                grid.style.display = on ? '' : 'none';
            });
            tools.appendChild(gridBtn);
        }

        // 2. Numbered notes
        var notes = fig.querySelectorAll('.frame-read-notes > li[data-x][data-y]');
        if (!notes.length) return;

        var markers = [];
        function setActive(index) {
            markers.forEach(function (m, i) {
                var on = i === index;
                m.setAttribute('aria-pressed', on ? 'true' : 'false');
                notes[i].classList.toggle('is-active', on);
            });
        }

        Array.prototype.forEach.call(notes, function (li, i) {
            var n = i + 1;
            li.id = li.id || (fig.id || 'frame') + '-note-' + n;
            var m = document.createElement('button');
            m.type = 'button';
            m.className = 'frame-read-marker';
            m.textContent = String(n);
            m.style.left = li.dataset.x + '%';
            m.style.top = li.dataset.y + '%';
            m.setAttribute('aria-label', 'Note ' + n + ': ' + noteTitle(li));
            m.setAttribute('aria-controls', li.id);
            m.setAttribute('aria-pressed', 'false');
            m.addEventListener('click', function () {
                var already = m.getAttribute('aria-pressed') === 'true';
                setActive(already ? -1 : i);
                if (!already) {
                    li.scrollIntoView({ block: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' });
                }
            });
            stage.appendChild(m);
            markers.push(m);

            li.addEventListener('mouseenter', function () { setActive(i); });
            li.addEventListener('mouseleave', function () { setActive(-1); });
        });

        fig.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') setActive(-1);
        });

        var numBtn = toggleButton('Show the numbers', true);
        numBtn.addEventListener('click', function () {
            var on = numBtn.getAttribute('aria-pressed') !== 'true';
            numBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
            fig.classList.toggle('markers-off', !on);
            if (!on) setActive(-1);
        });
        tools.appendChild(numBtn);
    });
})();
