/* Phase guides (pre-production, production and post-production guide.html).
 *
 * Adapted from the Figma Make version of the site. It rearranges what is
 * already on the page; the only words it adds are the section rail labels,
 * which repeat the page's own headings.
 *   - The chapter number, title and banner video become a film-frame hero.
 *   - A rail links the Decision Guide, In-Class Assignments and Add On.
 *   - The Decision Guide's visited screens are listed (js/scenario.js sends
 *     a "stage:scenario" event for each one).
 *   - The role tabs show the panel's role and step count, sit beside the
 *     panels, and are the page's one tab handler (arrows, Home, End).
 */
(() => {
    const guide = document.querySelector('.stage-guide');

    if (!guide) return;

    const content = guide.querySelector('.textbook-content');
    const chapterNumber = guide.querySelector(':scope > .toc-number');
    const chapterTitle = guide.querySelector(':scope > h1');
    const chapterVideo = content?.querySelector('.chapter-banner');
    const scenario = guide.querySelector('.stage-scenario');
    const assignmentsHeading = guide.querySelector('#stage-assignments');
    const roleHeading = guide.querySelector('.stage-role-heading');
    const tabs = [...guide.querySelectorAll('.assign-tab')];
    const panels = [...guide.querySelectorAll('.assign-panel')];
    const tablist = guide.querySelector('.assign-tabs');
    const panelsWrap = guide.querySelector('.assign-panels');
    const addonsHeading = guide.querySelector('#stage-addons');

    if (!content || !chapterNumber || !chapterTitle || !chapterVideo || !scenario || !assignmentsHeading || !tablist || !panelsWrap || !addonsHeading) return;

    const filmHero = document.createElement('section');
    filmHero.className = 'stage-film-hero';
    const filmCopy = document.createElement('div');
    filmCopy.className = 'stage-film-copy';
    const filmFrame = document.createElement('div');
    filmFrame.className = 'stage-film-frame';
    filmFrame.setAttribute('aria-hidden', 'true');

    guide.insertBefore(filmHero, content);
    filmHero.append(filmCopy, filmFrame);
    filmCopy.append(chapterNumber, chapterTitle);
    filmFrame.appendChild(chapterVideo);

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    if (!reduceMotion.matches) {
        filmHero.addEventListener('pointermove', (event) => {
            const bounds = filmHero.getBoundingClientRect();
            const x = ((event.clientX - bounds.left) / bounds.width) - 0.5;
            const y = ((event.clientY - bounds.top) / bounds.height) - 0.5;

            filmHero.style.setProperty('--film-x', x.toFixed(3));
            filmHero.style.setProperty('--film-y', y.toFixed(3));
        });

        filmHero.addEventListener('pointerleave', () => {
            filmHero.style.setProperty('--film-x', 0);
            filmHero.style.setProperty('--film-y', 0);
        });
    }

    scenario.dataset.stageSection = 'guide';
    assignmentsHeading.dataset.stageSection = 'assignments';
    addonsHeading.dataset.stageSection = 'addons';

    const rail = document.createElement('div');
    rail.setAttribute('role', 'navigation');
    rail.className = 'stage-workspace-nav';
    rail.setAttribute('aria-label', 'Stage page sections');
    rail.innerHTML = `
        <a href="#${scenario.id}" data-section="guide">Decision Guide</a>
        <a href="#stage-assignments" data-section="assignments">In-Class Assignments</a>
        <a href="#stage-addons" data-section="addons">Choose Your Add On</a>
    `;
    scenario.before(rail);

    const scenarioHistory = document.createElement('ol');
    scenarioHistory.className = 'stage-scenario-history';
    scenarioHistory.setAttribute('aria-label', 'Decision guide progress');
    rail.after(scenarioHistory);

    const addScenarioMarker = ({ id, type, label }) => {
        if (type === 'start') scenarioHistory.innerHTML = '';
        scenarioHistory.querySelectorAll('li').forEach((item) => item.classList.remove('active'));

        let marker = scenarioHistory.querySelector(`[data-node="${id}"]`);
        if (!marker) {
            marker = document.createElement('li');
            marker.dataset.node = id;
            marker.textContent = label;
            scenarioHistory.appendChild(marker);
        }
        marker.classList.add('active');
    };

    const initialScenarioTitle = scenario.querySelector('.tif-start h2')?.textContent;
    if (initialScenarioTitle) {
        addScenarioMarker({ id: -1, type: 'start', label: initialScenarioTitle });
    }

    guide.addEventListener('stage:scenario', (event) => {
        addScenarioMarker(event.detail);
    });

    const workspace = document.createElement('div');
    workspace.className = 'assignment-workspace';
    const sidebar = document.createElement('aside');
    sidebar.className = 'assignment-sidebar';
    const outline = document.createElement('div');
    outline.setAttribute('role', 'navigation');
    outline.className = 'assignment-outline';
    outline.setAttribute('aria-label', 'Assignment sections');

    roleHeading.after(workspace);
    workspace.append(sidebar, panelsWrap);
    sidebar.append(tablist, outline);

    tabs.forEach((tab) => {
        const panel = guide.querySelector(`#assign-${tab.dataset.assign}`);
        const role = panel?.querySelector('.role-tag');

        if (role) {
            const roleText = document.createElement('small');
            roleText.textContent = role.textContent;
            tab.appendChild(roleText);
        }

        if (panel) {
            const steps = panel.querySelectorAll(':scope > .step-row').length;
            if (steps > 0) {
                const stepCount = document.createElement('span');
                stepCount.className = 'assign-step-count';
                stepCount.textContent = `${steps} steps`;
                tab.appendChild(stepCount);
            }
        }
    });

    let outlineObserver;

    const buildOutline = (panel) => {
        outline.innerHTML = '';
        outlineObserver?.disconnect();

        const sections = [
            ...panel.querySelectorAll(':scope > h3, :scope > .step-row, :scope > .assign-del')
        ];

        sections.forEach((section, index) => {
            const heading = section.matches('.step-row')
                ? section.querySelector('h4')
                : section.matches('.assign-del')
                    ? section.querySelector('h4')
                    : section;

            if (!heading) return;

            section.id = `${panel.id}-section-${index + 1}`;
            const link = document.createElement('a');
            link.href = `#${section.id}`;
            link.textContent = heading.textContent.trim();
            outline.appendChild(link);
        });

        const sectionsById = new Map(
            [...outline.querySelectorAll('a')].map((link) => [link.hash.slice(1), link])
        );

        outlineObserver = new IntersectionObserver((entries) => {
            const visible = entries
                .filter((entry) => entry.isIntersecting)
                .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

            if (!visible) return;
            sectionsById.forEach((link, id) => {
                link.classList.toggle('active', id === visible.target.id);
            });
        }, {
            rootMargin: '-20% 0px -65%',
            threshold: [0, 0.25, 0.6]
        });

        sections.forEach((section) => outlineObserver.observe(section));
    };

    const selectAssignment = (id, { focus = false, updateHash = true } = {}) => {
        const tab = tabs.find((item) => item.dataset.assign === id);
        const panel = guide.querySelector(`#assign-${id}`);

        if (!tab || !panel) return;

        tabs.forEach((item) => {
            const selected = item === tab;
            item.classList.toggle('active', selected);
            item.setAttribute('aria-selected', String(selected));
            item.tabIndex = selected ? 0 : -1;
        });

        panels.forEach((item) => {
            const selected = item === panel;
            item.classList.toggle('active', selected);
            item.hidden = !selected;
        });

        workspace.dataset.activeAssignment = id;
        workspace.style.setProperty('--active-role', tabs.indexOf(tab));
        workspace.style.setProperty('--active-position', `${12.5 + tabs.indexOf(tab) * 25}%`);
        guide.dispatchEvent(new CustomEvent('stage:assignment', {
            detail: { id, index: tabs.indexOf(tab) }
        }));
        buildOutline(panel);

        if (updateHash) history.replaceState(null, '', `#assign-${id}`);
        if (focus) panel.focus({ preventScroll: true });
    };

    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => {
            selectAssignment(tab.dataset.assign, { focus: true });
        });

        tab.addEventListener('keydown', (event) => {
            if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();

            let nextIndex = index;
            if (event.key === 'Home') nextIndex = 0;
            else if (event.key === 'End') nextIndex = tabs.length - 1;
            else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
            else nextIndex = (index - 1 + tabs.length) % tabs.length;

            tabs[nextIndex].focus();
            selectAssignment(tabs[nextIndex].dataset.assign);
        });
    });

    panels.forEach((panel) => {
        panel.tabIndex = -1;
    });

    const hashed = location.hash.startsWith('#assign-') ? location.hash.replace('#assign-', '') : '';
    const requestedAssignment = tabs.some((tab) => tab.dataset.assign === hashed)
        ? hashed
        : tabs[0]?.dataset.assign;
    selectAssignment(requestedAssignment, { updateHash: false });

    const stageSections = [scenario, assignmentsHeading, addonsHeading];
    const railLinks = [...rail.querySelectorAll('a')];
    const railObserver = new IntersectionObserver((entries) => {
        const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (!visible) return;
        railLinks.forEach((link) => {
            link.classList.toggle('active', link.dataset.section === visible.target.dataset.stageSection);
        });
    }, {
        rootMargin: '-18% 0px -70%',
        threshold: [0, 0.25]
    });

    stageSections.forEach((section) => railObserver.observe(section));
})();
