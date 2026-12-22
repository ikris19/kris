/* Homepage interactions. No libraries, and no measuring or drawing on page scroll. */
(function () {
    'use strict';

    const $ = s => document.querySelector(s);
    const $$ = s => [...document.querySelectorAll(s)];
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ── Reveal each part once, as it comes into view ── */
    const reveal = new IntersectionObserver(entries => {
        entries.filter(e => e.isIntersecting).forEach((e, i) => {
            e.target.style.setProperty('--d', Math.min(i, 4) * 0.06 + 's');
            e.target.classList.add('in');
            reveal.unobserve(e.target);
        });
    }, { rootMargin: '0px 0px -6% 0px' });
    $$('[data-reveal], .timeline').forEach(el => reveal.observe(el));

    /* ── Totals: count the real items on the page, so they stay correct ── */
    $$('[data-count]').forEach(el => { el.textContent = $$(el.dataset.count).length; });

    /* ── Navigation ── */
    const top = $('#top'), menuBtn = $('#menuBtn'), nav = $('#nav'), links = $$('#nav a');
    new IntersectionObserver(e => top.classList.toggle('stuck', !e[0].isIntersecting)).observe($('#sentinel'));

    // a section is "current" while it crosses a line 40% down the screen
    const spy = new IntersectionObserver(entries => entries.forEach(e => {
        const a = links.find(l => l.hash === '#' + e.target.id);
        if (!a) return;
        a.classList.toggle('on', e.isIntersecting);
        if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    }), { rootMargin: '-40% 0px -59% 0px' });
    $$('main > section[id]').forEach(s => spy.observe(s));

    const setMenu = open => {
        top.classList.toggle('open', open);
        menuBtn.setAttribute('aria-expanded', open);
        menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        document.body.style.overflow = open ? 'hidden' : '';
    };
    menuBtn.addEventListener('click', () => setMenu(!top.classList.contains('open')));
    nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    addEventListener('keydown', e => {
        if (e.key === 'Escape' && top.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
    });
    matchMedia('(min-width: 861px)').addEventListener('change', () => setMenu(false));

    /* ── Hero glow and signals rest when off screen, and while the page is scrolling ── */
    const hero = $('#hero');
    let seen = true, timer = 0;
    const rest = on => hero.classList.toggle('rest', on);
    new IntersectionObserver(e => { seen = e[0].isIntersecting; rest(!seen); }).observe(hero);
    addEventListener('scroll', () => {
        if (!seen) return;
        if (!timer) rest(true);
        clearTimeout(timer);
        timer = setTimeout(() => { timer = 0; rest(!seen); }, 180);
    }, { passive: true });

    /* ── Project filter: cards slide to their new places ── */
    const cards = $$('.proj'), filters = $$('.filters button');
    filters.forEach(btn => btn.addEventListener('click', () => {
        filters.forEach(b => b.setAttribute('aria-pressed', b === btn));
        const box = c => c.getBoundingClientRect();
        const before = new Map(cards.filter(c => !c.hidden).map(c => [c, box(c)]));
        cards.forEach(c => { c.hidden = !c.dataset.tags.includes(btn.dataset.filter); });
        if (calm) return;
        // read every position first, then animate, so the browser lays the page out only once
        const moves = cards.filter(c => !c.hidden).map(c => [c, before.get(c), box(c)]);
        moves.forEach(([c, a, b]) => {
            if (b.top > innerHeight && (!a || a.top > innerHeight)) return;
            c.animate([a ? { transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` } : { opacity: 0 }, { opacity: 1, transform: 'none' }],
                { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
        });
    }));

    /* ── Certificates: arrows, and drag with the mouse ── */
    const rail = $('#rail'), prev = $('#railPrev'), next = $('#railNext'), certs = $$('.cert');
    const ends = new IntersectionObserver(entries => entries.forEach(e => {
        if (e.target === certs[0]) prev.disabled = e.isIntersecting;
        if (e.target === certs[certs.length - 1]) next.disabled = e.isIntersecting;
    }), { root: rail, threshold: 0.95 });
    ends.observe(certs[0]); ends.observe(certs[certs.length - 1]);
    const slide = dir => rail.scrollBy({ left: dir * Math.max(300, rail.clientWidth * 0.7), behavior: calm ? 'auto' : 'smooth' });
    prev.addEventListener('click', () => slide(-1));
    next.addEventListener('click', () => slide(1));

    let startX = 0, startLeft = 0, moved = false;
    const drag = e => {
        if (Math.abs(e.clientX - startX) > 6) { moved = true; rail.classList.add('drag'); }
        if (moved) rail.scrollLeft = startLeft - (e.clientX - startX);
    };
    rail.addEventListener('pointerdown', e => {
        moved = false;
        if (e.pointerType !== 'mouse' || e.button) return;
        startX = e.clientX; startLeft = rail.scrollLeft;
        addEventListener('pointermove', drag);
        addEventListener('pointerup', () => { removeEventListener('pointermove', drag); rail.classList.remove('drag'); }, { once: true });
    });
    rail.addEventListener('dragstart', e => e.preventDefault());

    /* ── Image viewer ── */
    const viewer = $('#viewer'), vImg = viewer.querySelector('img'), vTitle = viewer.querySelector('strong'), vText = viewer.querySelector('span');
    let set = [], at = 0;
    const show = i => {
        at = (i + set.length) % set.length;
        const a = set[at];
        vImg.src = a.querySelector('img').src;      // the small version shows at once
        const big = new Image();
        big.onload = () => { if (set[at] === a) vImg.src = big.src; };
        big.src = a.href;
        vImg.alt = vTitle.textContent = a.dataset.title;
        vText.textContent = a.dataset.description;
    };
    document.addEventListener('click', e => {
        const a = e.target.closest('[data-gallery]');
        if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        if (moved) { moved = false; return; }       // it was a drag, not a click
        set = $$(`[data-gallery="${a.dataset.gallery}"]`).filter(x => !x.closest('[hidden]'));
        show(set.indexOf(a));
        viewer.showModal();
        document.body.style.overflow = 'hidden';
    });
    viewer.addEventListener('click', e => {
        if (e.target.closest('.v-prev')) show(at - 1);
        else if (e.target.closest('.v-next')) show(at + 1);
        else if (e.target !== vImg || e.target.closest('.v-close')) viewer.close();
    });
    viewer.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') show(at - 1);
        if (e.key === 'ArrowRight') show(at + 1);
    });
    viewer.addEventListener('close', () => { document.body.style.overflow = ''; vImg.removeAttribute('src'); });

    /* ── Contact form: until a Formspree ID is set, hand over to the email app ── */
    const form = $('#contactForm');
    form.addEventListener('submit', e => {
        if (!form.action.includes('your-form-id')) return;
        e.preventDefault();
        const f = new FormData(form);
        const body = `${f.get('message')}\n\n${f.get('name')}\n${f.get('email')}`;
        location.href = 'mailto:kjbigang@universityofbohol.edu.ph?subject=' + encodeURIComponent(f.get('subject')) + '&body=' + encodeURIComponent(body);
        $('#formNote').textContent = 'Your email app should open with the message ready to send.';
    });
})();
