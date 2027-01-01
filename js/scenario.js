/* Tokyo in Film — Branching Scenario Engine v1.0 */
(function () {
  const CSS = `
.tif-scenario{background:#16162a;border:1px solid #2a2a4a;border-radius:12px;padding:2rem;margin:2rem 0;color:#e0e0ff;font-family:'Inter',sans-serif;line-height:1.7;display:flex;flex-direction:column;justify-content:flex-start;box-sizing:border-box}
.tif-label{font-size:.8rem;text-transform:uppercase;letter-spacing:.12em;color:#ff2d78;font-weight:700;margin-bottom:.75rem}
.tif-content h3,.tif-content h2{color:#00f5ff;font-family:'Inter',sans-serif;font-weight:600;margin:1.2rem 0 .5rem}
.tif-content strong{color:#fff}
.tif-content a{color:#00f5ff}
.tif-content ul,.tif-content ol{padding-left:1.4rem;margin:.5rem 0}
.tif-content li{margin-bottom:.3rem}
.tif-content hr{border:none;border-top:1px solid #2a2a4a;margin:1.2rem 0}
.tif-video-wrap{position:relative;padding-bottom:56.25%;height:0;border-radius:8px;overflow:hidden;margin-bottom:1.5rem;background:#000}
.tif-video-wrap iframe{position:absolute;top:0;left:0;width:100%;height:100%;border:0}
.tif-qs{background:rgba(0,0,0,.3);border-radius:8px;padding:1.2rem;margin-bottom:1.5rem}
.tif-qs h4{color:#00f5ff;margin:0 0 1rem;font-size:.95rem;font-family:'Inter',sans-serif;font-weight:600}
.tif-q-item{margin-bottom:1.4rem;padding-bottom:1.4rem;border-bottom:1px solid rgba(255,255,255,.07)}
.tif-q-item:last-child{border-bottom:none;margin-bottom:0;padding-bottom:0}
.tif-q-text{margin-bottom:.7rem;font-size:.93rem}
.tif-opts,.tif-tf{display:flex;flex-wrap:wrap;gap:.5rem}
.tif-opt{padding:.35rem .9rem;border-radius:20px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.04);color:#ccd;cursor:pointer;font-size:.88rem;transition:all .15s}
.tif-opt:hover:not(:disabled){background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.35)}
.tif-opt.correct{border-color:#00f5ff!important;background:rgba(0,245,255,.14)!important;color:#00f5ff!important}
.tif-opt.wrong{border-color:#ff2d78!important;background:rgba(255,45,120,.14)!important;color:#ff9ab8!important}
.tif-check-row{display:flex;align-items:flex-start;gap:.6rem;margin-bottom:.6rem;font-size:.9rem;cursor:pointer;color:#e0e0ff}
.tif-check-row input[type="checkbox"]{appearance:auto!important;-webkit-appearance:checkbox!important;display:inline-block!important;width:16px!important;height:16px!important;min-width:16px!important;accent-color:#00f5ff;margin-top:2px;flex-shrink:0;cursor:pointer}
.tif-info{background:rgba(0,245,255,.07);border-left:3px solid #00f5ff;border-radius:0 4px 4px 0;padding:.7rem 1rem;font-size:.9rem;color:#b0e0e6}
.tif-reflection-q{font-size:.93rem;margin-bottom:.5rem;color:#e0e0ff}.tif-reflection textarea{width:100%;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.18);border-radius:6px;color:#e0e0ff;font-family:'Inter',sans-serif;font-size:.88rem;line-height:1.6;padding:.6rem .8rem;resize:vertical;min-height:70px;box-sizing:border-box}.tif-reflection textarea:focus{outline:none;border-color:#00f5ff}
.tif-branch-q{font-size:1rem;font-weight:600;color:#fff;margin-bottom:1.1rem}
.tif-inner{flex:1;display:flex;flex-direction:column;justify-content:center}
.tif-choices{display:flex;flex-direction:column;gap:.7rem}
.tif-choice{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:.75rem 1.1rem;color:#ccd;text-align:left;cursor:pointer;font-size:.93rem;transition:all .15s;width:100%}
.tif-choice:hover:not(:disabled){border-color:#00f5ff;background:rgba(0,245,255,.07);color:#fff}
.tif-choice:disabled{opacity:.5;cursor:not-allowed}
.tif-choice.picked:disabled{opacity:1;border-color:#00f5ff;color:#fff}
.tif-lead{font-size:.8rem;text-transform:uppercase;letter-spacing:.1em;color:#00f5ff;margin:0 0 .6rem}
.tif-lead strong{color:#fff}
.tif-feedback{background:rgba(255,45,120,.1);border-left:3px solid #ff2d78;border-radius:0 4px 4px 0;padding:.7rem 1rem;font-size:.9rem;color:#ffb3cc;margin-top:.8rem}
.tif-proceed{display:inline-block;margin-top:1.5rem;padding:.55rem 2rem;background:#00f5ff;color:#000;border:none;border-radius:30px;font-weight:700;font-size:.9rem;cursor:pointer;letter-spacing:.05em;text-transform:uppercase;transition:background .15s}
.tif-proceed:hover:not(:disabled){background:#fff}
.tif-proceed:disabled{opacity:.35;cursor:not-allowed}
.tif-start,.tif-end{text-align:center;padding:1.5rem 0 2rem;width:100%;max-width:600px;margin:0 auto}
.tif-start h2,.tif-end h2{color:#00f5ff;font-family:'Inter',sans-serif;font-weight:600;font-size:clamp(1.75rem,5vw,2.5rem);margin-bottom:.75rem}
.tif-start p,.tif-end p{color:#aaa;margin-bottom:1.8rem;max-width:540px;margin-left:auto;margin-right:auto}
.tif-start-btn{padding:.75rem 2.2rem;background:#d6125a;color:#fff;border:none;border-radius:30px;font-weight:700;font-size:.95rem;cursor:pointer;letter-spacing:.05em;text-transform:uppercase;transition:background .15s}
.tif-start-btn:hover{background:#b80f4d}
.tif-restart{padding:.5rem 1.6rem;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.18);border-radius:30px;color:#ccd;font-size:.9rem;cursor:pointer;transition:all .15s}
.tif-restart:hover{background:rgba(255,255,255,.1)}
@media(max-width:600px){.tif-start-btn,.tif-proceed,.tif-choice,.tif-restart{min-height:44px}.tif-scenario{padding:1.1rem}.tif-opts,.tif-tf{flex-direction:column}}
`;

  function injectCSS() {
    if (document.getElementById('tif-scenario-css')) return;
    const s = document.createElement('style');
    s.id = 'tif-scenario-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function el(tag, cls) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    return e;
  }

  window.initScenario = function (scenario, containerId) {
    injectCSS();
    const container = document.getElementById(containerId);
    if (!container) return;

    const nodeMap = {};
    scenario.nodes.forEach(n => { nodeMap[n.id] = n; });
    let maxH = 0;
    let currentWrap = null;
    let currentIsNode = false;
    // What the reader has chosen so far. A choice records it with
    // set:{key:value}, and a next can be a function of it.
    let state = {};

    // Tells the page which screen is showing (the phase guides list the
    // screens a reader has visited). Bubbles from the guide's container.
    function nodeLabel(node) {
      if (node.title) return node.title;
      const probe = document.createElement('div');
      probe.innerHTML = node.question || node.content || '';
      return probe.textContent.trim().replace(/\s+/g, ' ');
    }

    function announceStage(id, type, label) {
      container.dispatchEvent(new CustomEvent('stage:scenario', {
        bubbles: true,
        detail: { id: id, type: type, label: label }
      }));
    }

    function applyHeight(wrap) {
      if (maxH > 0) wrap.style.minHeight = maxH + 'px';
    }

    function premeasure() {
      const w = container.offsetWidth || 760;
      const probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;top:-9999px;left:0;width:' + w + 'px;z-index:-1;';
      document.body.appendChild(probe);
      scenario.nodes.forEach(function (n) {
        probe.innerHTML = '';
        const wrap = el('div', 'tif-scenario');
        if (n.type === 'video') {
          renderVideo(wrap, n);
        } else {
          const inner = el('div', 'tif-inner');
          if (n.type === 'text') renderText(inner, n);
          else if (n.type === 'branch') renderBranch(inner, n);
          wrap.appendChild(inner);
        }
        probe.appendChild(wrap);
        const h = wrap.offsetHeight;
        if (h > maxH) maxH = h;
      });
      document.body.removeChild(probe);
      // The start and end screens keep their own height.
      if (currentWrap && currentIsNode) applyHeight(currentWrap);
    }

    function go(next) {
      const id = typeof next === 'function' ? next(state) : next;
      if (id === -1 || id == null) { showEnd(); return; }
      const node = nodeMap[id];
      if (!node) { showEnd(); return; }
      container.innerHTML = '';
      const wrap = el('div', 'tif-scenario');
      if (node.type === 'video') {
        renderVideo(wrap, node);
      } else {
        const inner = el('div', 'tif-inner');
        if (node.type === 'text') renderText(inner, node);
        else if (node.type === 'branch') renderBranch(inner, node);
        wrap.appendChild(inner);
      }
      applyHeight(wrap);
      container.appendChild(wrap);
      currentWrap = wrap;
      currentIsNode = true;
      announceStage(node.id, node.type, nodeLabel(node));
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      container.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }

    function renderText(wrap, node) {
      if (node.title) { const lbl = el('div', 'tif-label'); lbl.textContent = node.title; wrap.appendChild(lbl); }
      const c = el('div', 'tif-content'); c.innerHTML = node.content; wrap.appendChild(c);
      const btn = el('button', 'tif-proceed'); btn.textContent = 'Proceed';
      btn.onclick = () => node.next === -1 ? showEnd() : go(node.next);
      wrap.appendChild(btn);
    }

    function renderBranch(wrap, node) {
      const q = el('div', 'tif-branch-q tif-content'); q.innerHTML = node.question; wrap.appendChild(q);
      const choices = el('div', 'tif-choices');
      node.choices.forEach(ch => {
        const btn = el('button', 'tif-choice'); btn.textContent = ch.text;
        btn.onclick = () => {
          if (ch.set) Object.assign(state, ch.set);
          Array.from(choices.querySelectorAll('.tif-choice')).forEach(b => b.disabled = true);
          if (ch.feedback) {
            // Feedback explains what the choice costs or gains, so the
            // reader moves on when ready instead of on a timer.
            btn.classList.add('picked');
            const fb = el('div', 'tif-feedback'); fb.innerHTML = ch.feedback; choices.appendChild(fb);
            const cont = el('button', 'tif-proceed'); cont.textContent = 'Continue';
            cont.onclick = () => {
              if (ch.endMessage !== undefined) showEnd(ch.endMessage);
              else if (ch.next === -1) showEnd();
              else go(ch.next);
            };
            choices.appendChild(cont);
            cont.focus();
          } else if (ch.endMessage !== undefined) {
            showEnd(ch.endMessage);
          } else if (ch.next === -1) {
            showEnd();
          } else {
            go(ch.next);
          }
        };
        choices.appendChild(btn);
      });
      wrap.appendChild(choices);
    }

    function renderVideo(wrap, node) {
      if (node.title) { const lbl = el('div', 'tif-label'); lbl.textContent = node.title; wrap.appendChild(lbl); }
      const vw = el('div', 'tif-video-wrap');
      const vSrc = 'https://www.youtube.com/embed/' + node.videoId + '?rel=0' + (node.videoStart ? '&start=' + node.videoStart : '');
      vw.innerHTML = '<iframe src="' + vSrc + '" allowfullscreen loading="lazy" title="' + (node.title || 'Video') + '"></iframe>';
      wrap.appendChild(vw);

      let needed = 0, done = 0;
      const pb = el('button', 'tif-proceed'); pb.textContent = 'Proceed';
      pb.onclick = () => node.next === -1 ? showEnd() : go(node.next);

      if (node.questions && node.questions.length) {
        const qs = el('div', 'tif-qs');
        const h = el('h4'); h.textContent = 'Reflection Questions'; qs.appendChild(h);
        node.questions.forEach(q => {
          const item = el('div', 'tif-q-item');
          if (q.type === 'info') {
            const box = el('div', 'tif-info'); box.innerHTML = q.text; item.appendChild(box);
          } else if (q.type === 'mc') {
            needed++;
            const p = el('p', 'tif-q-text'); p.innerHTML = q.question; item.appendChild(p);
            const opts = el('div', 'tif-opts'); let ans = false;
            q.options.forEach((opt, i) => {
              const b = el('button', 'tif-opt'); b.innerHTML = opt;
              b.onclick = () => {
                if (ans) return; ans = true; done++;
                b.classList.add(i === q.correct ? 'correct' : 'wrong');
                if (i !== q.correct) opts.children[q.correct].classList.add('correct');
                if (done >= needed) pb.disabled = false;
              };
              opts.appendChild(b);
            });
            item.appendChild(opts);
          } else if (q.type === 'tf') {
            needed++;
            const p = el('p', 'tif-q-text'); p.innerHTML = q.question; item.appendChild(p);
            const btns = el('div', 'tif-tf'); let ans = false;
            ['True', 'False'].forEach((lbl, i) => {
              const right = (q.correct === true && i === 0) || (q.correct === false && i === 1);
              const b = el('button', 'tif-opt'); b.textContent = lbl;
              b.onclick = () => {
                if (ans) return; ans = true; done++;
                b.classList.add(right ? 'correct' : 'wrong');
                if (!right) btns.children[q.correct ? 0 : 1].classList.add('correct');
                if (done >= needed) pb.disabled = false;
              };
              btns.appendChild(b);
            });
            item.appendChild(btns);
          } else if (q.type === 'reflection') {
            const wrap2 = el('div', 'tif-reflection');
            const p = el('p', 'tif-reflection-q'); p.innerHTML = q.text; wrap2.appendChild(p);
            const ta = document.createElement('textarea'); ta.placeholder = 'Your thoughts…'; wrap2.appendChild(ta);
            item.appendChild(wrap2);
          } else if (q.type === 'check') {
            const p = el('p', 'tif-q-text'); p.innerHTML = q.question; item.appendChild(p);
            q.options.forEach(opt => {
              const lbl = el('label', 'tif-check-row');
              const cb = document.createElement('input'); cb.type = 'checkbox';
              lbl.appendChild(cb); lbl.append(' ' + opt); item.appendChild(lbl);
            });
          }
          qs.appendChild(item);
        });
        wrap.appendChild(qs);
      }

      if (needed > 0) pb.disabled = true;
      wrap.appendChild(pb);
    }

    function showEnd(msg) {
      container.innerHTML = '';
      const wrap = el('div', 'tif-scenario');
      const e = el('div', 'tif-end');
      e.innerHTML = `<h2>&#10003; Guide Complete</h2><p>${msg || 'You have completed this decision-making guide. Continue to In-Class Assignments and Choose Your Add On below.'}</p>`;
      const rb = el('button', 'tif-restart'); rb.textContent = '\u21ba Restart Guide';
      rb.onclick = () => showStart();
      e.appendChild(rb);
      const endInner = el('div', 'tif-inner'); endInner.appendChild(e);
      wrap.appendChild(endInner); container.appendChild(wrap); currentWrap = wrap; currentIsNode = false;
      announceStage(scenario.nodes.length, 'end', 'Guide Complete');
    }

    function showStart() {
      state = {};
      container.innerHTML = '';
      const wrap = el('div', 'tif-scenario');
      const s = el('div', 'tif-start');
      s.innerHTML = `<h2>${scenario.title}</h2><p>${scenario.subtitle || 'Work through this guide before completing the worksheets below.'}</p>`;
      const btn = el('button', 'tif-start-btn'); btn.textContent = 'Start the Guide';
      btn.onclick = () => go(0);
      s.appendChild(btn);
      const startInner = el('div', 'tif-inner'); startInner.appendChild(s);
      wrap.appendChild(startInner); container.appendChild(wrap); currentWrap = wrap; currentIsNode = false;
      announceStage(-1, 'start', scenario.title);
    }

    showStart();
    requestAnimationFrame(premeasure);
  };
})();
