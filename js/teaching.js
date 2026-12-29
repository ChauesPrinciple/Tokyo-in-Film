/* Keep ordinary copy and drag gestures off the instructor's text.
   This is a reading-interface preference. The HTML is still accessible.
   Loaded on every templated page by tools/partials/head.html. */
(() => {
    'use strict';

    const roots = [...document.querySelectorAll('#main-content, .film-modal')];
    if (!roots.length) return;

    // Keep these selectors in step with "Teaching text selection" in style.css.
    const permitted = [
        'textarea', 'input', 'select', '[contenteditable]:not([contenteditable="false"])',
        'button', 'nav', 'footer', 'script', 'style', 'svg',
        // Quoted passages, student quotations, captions and sources
        'blockquote', 'figcaption', '.source-credit', '[data-excerpt]',
        // File names, field-sheet locations and Japanese phrases that students paste elsewhere
        'code', '.loc', '.jp'
    ].join(',');
    const editable = el => el && (el.isContentEditable || el.matches?.('input,textarea,select'));
    const guarded = el => el && !el.closest(permitted) && roots.some(root => root.contains(el));
    const selectedTeachingText = () => {
        const selection = window.getSelection();
        if (!selection || selection.isCollapsed) return false;
        for (let n = 0; n < selection.rangeCount; n++) {
            const range = selection.getRangeAt(n);
            if (!roots.some(root => range.intersectsNode(root))) continue;
            const start = range.commonAncestorContainer;
            const parent = start.nodeType === Node.TEXT_NODE ? start.parentElement : start;
            if (parent.closest?.(permitted)) continue;
            // Select All can begin in the menu and extend past the lesson.
            const walker = document.createTreeWalker(parent, NodeFilter.SHOW_TEXT);
            let node;
            while ((node = walker.nextNode())) {
                if (!range.intersectsNode(node) || !guarded(node.parentElement)) continue;
                const a = node === range.startContainer ? range.startOffset : 0;
                const b = node === range.endContainer ? range.endOffset : node.length;
                if (node.data.slice(a, b).trim()) return true;
            }
        }
        return false;
    };

    document.addEventListener('copy', event => {
        if (editable(event.target) || editable(document.activeElement)) return;
        if (selectedTeachingText()) event.preventDefault();
    }, true);
    document.addEventListener('dragstart', event => {
        if (editable(event.target) || event.target.closest?.('a,img')) return;
        if (selectedTeachingText()) event.preventDefault();
    }, true);
})();
