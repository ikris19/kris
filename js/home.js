/* Homepage and Projects page interactions. No libraries, and no measuring or drawing on page scroll. */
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
    const countUp = new IntersectionObserver(entries => entries.filter(e => e.isIntersecting).forEach(({ target: el }) => {
        countUp.unobserve(el);
        const end = +el.textContent, t0 = performance.now();
        const step = now => {
            const p = Math.min(1, (now - t0) / 900), n = Math.round(end * (1 - (1 - p) ** 3));
            if (+el.textContent !== n) el.textContent = n;
            if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }));
    $$('[data-count]').forEach(el => {
        el.textContent = $$(el.dataset.count).length;
        if (!calm) countUp.observe(el);
    });

    /* ── Name: letters rise in one by one, and lift under the pointer ── */
    if (!calm) {
        const h1 = $('h1'), name = h1.textContent.trim();
        let l = 0;
        h1.querySelectorAll('span').forEach(line => {
            const words = line.textContent.trim().split(' ');
            line.textContent = '';
            line.setAttribute('aria-hidden', 'true');
            words.forEach((w, i) => {
                const word = document.createElement('span');
                word.className = 'word';
                word.style.display = 'inline-block';
                for (const c of w) {
                    const b = document.createElement('b');
                    b.textContent = c;
                    b.style.setProperty('--l', l++);
                    word.append(b);
                }
                line.append(i ? ' ' : '', word);
            });
        });
        const full = document.createElement('span');    // what screen readers and search engines read
        full.className = 'sr';
        full.textContent = name;
        h1.prepend(full);
        h1.classList.add('split');
    }

    /* ── Navigation ── */
    const top = $('#top'), menuBtn = $('#menuBtn'), nav = $('#nav'), links = $$('#nav a');
    new IntersectionObserver(e => top.classList.toggle('stuck', !e[0].isIntersecting)).observe($('#sentinel'));

    // one underline slides to the link being pointed at, then back to the current one
    const bar = document.createElement('span');
    bar.className = 'nav-bar';
    nav.append(bar);
    const slideBar = a => {
        const show = a && !a.classList.contains('nav-cta');
        bar.style.opacity = show ? 1 : 0;
        if (show) bar.style.transform = `translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth / 100})`;
    };
    const settle = () => slideBar(links.find(l => l.classList.contains('on')));
    links.forEach(a => {
        a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') slideBar(a); });
        a.addEventListener('focus', () => { if (a.matches(':focus-visible')) slideBar(a); });
        a.addEventListener('blur', settle);
    });
    nav.addEventListener('pointerleave', settle);
    addEventListener('resize', settle);
    document.fonts?.ready.then(settle);     // link widths change when the font arrives

    // a section is "current" while it crosses a line 40% down the screen
    const spy = new IntersectionObserver(entries => { entries.forEach(e => {
        const a = links.find(l => l.hash === '#' + e.target.id);
        if (!a) return;
        a.classList.toggle('on', e.isIntersecting);
        if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    }); settle(); }, { rootMargin: '-40% 0px -59% 0px' });
    $$('main > section[id]').forEach(s => spy.observe(s));

    links.forEach((a, i) => a.style.setProperty('--m', i));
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

    if ($('#hero')) {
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

        /* ── Lotus: leans toward the pointer, glows and lets go of sparks when touched ── */
        const lotus = $('.lotus');
        if (!calm) {
            let box = null, tx = 0, ty = 0, x = 0, y = 0, raf = 0, last = 0;
            const measure = () => {
                const r = lotus.getBoundingClientRect();
                box = { x: r.left + scrollX - x + r.width * 0.498, y: r.top + scrollY - y + r.height * 0.42, r: r.width * 0.19 };
            };
            const over = e => Math.hypot(e.pageX - box.x, e.pageY - box.y) < box.r;
            const lean = () => {
                x += (tx - x) * 0.08; y += (ty - y) * 0.08;
                const done = Math.abs(tx - x) + Math.abs(ty - y) < 0.1;
                lotus.style.translate = x.toFixed(2) + 'px ' + y.toFixed(2) + 'px';
                raf = done ? 0 : requestAnimationFrame(lean);   // stops by itself once it has settled
            };
            const go = () => { if (!raf) raf = requestAnimationFrame(lean); };
            const sparks = () => {
                const now = performance.now();
                if (now - last < 700) return;
                last = now;
                for (let i = 0; i < 16; i++) {
                    const s = document.createElement('span');
                    s.className = 'spark';
                    const a = Math.PI * (1 + (i + Math.random()) / 16), d = box.r * (0.7 + Math.random() * 0.7);
                    lotus.append(s);
                    s.animate([
                        { transform: 'scale(.4)', opacity: 0 },
                        { opacity: 1, offset: 0.15 },
                        { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) scale(${0.5 + Math.random()})`, opacity: 0 }
                    ], { duration: 1100 + Math.random() * 900, easing: 'cubic-bezier(.15,.7,.3,1)' }).onfinish = () => s.remove();
                }
            };
            hero.addEventListener('pointermove', e => {
                if (e.pointerType !== 'mouse') return;
                if (!box) measure();
                tx = (e.clientX / innerWidth - 0.5) * 22; ty = (e.clientY / innerHeight - 0.5) * 14;
                go();
                const near = over(e);
                if (near !== hero.classList.contains('near')) { hero.classList.toggle('near', near); if (near) sparks(); }
            }, { passive: true });
            hero.addEventListener('pointerleave', () => { tx = ty = 0; if (box) go(); hero.classList.remove('near'); });
            hero.addEventListener('pointerdown', e => { if (!e.target.closest('a')) { measure(); if (over(e)) sparks(); } });
            addEventListener('resize', () => { box = null; });
        }
    }

    /* ── Project and certificate pictures tilt toward the pointer ── */
    if (!calm && matchMedia('(hover: hover) and (pointer: fine)').matches) {
        let pic = null, r = null, px = 0, py = 0, raf = 0;
        const level = () => { if (pic) pic.style.transform = ''; pic = null; };
        const tilt = () => {
            raf = 0;
            if (!pic) return;
            const nx = Math.max(-1, Math.min(1, (px - r.x) / r.w * 2 - 1)), ny = Math.max(-1, Math.min(1, (py - r.y) / r.h * 2 - 1));
            pic.style.transform = `perspective(900px) translateY(-6px) rotateX(${(-ny * 5).toFixed(2)}deg) rotateY(${(nx * 5).toFixed(2)}deg)`;
        };
        [$('#projGrid'), $('#rail')].filter(Boolean).forEach(area => {
            area.addEventListener('pointermove', e => {
                const a = e.target.closest('.proj-img, .cert'), el = a && (a.matches('.cert') ? a.querySelector('img') : a);
                if (el !== pic) {
                    level();
                    if (!el) return;
                    const b = el.getBoundingClientRect();   // measured once per picture, not on every move
                    pic = el; r = { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height };
                }
                px = e.pageX; py = e.pageY;
                if (pic && !raf) raf = requestAnimationFrame(tilt);
            }, { passive: true });
            area.addEventListener('pointerleave', level);
        });
    }

    /* ── Project filter: cards slide to their new places ── */
    const cards = $$('.proj'), filters = $$('.filters button'), count = $('#projCount');
    let tag = '';
    const arrange = () => {
        cards.forEach(c => { c.hidden = !c.dataset.tags.includes(tag); });
        if (count) count.textContent = cards.filter(c => !c.hidden).length + ' projects';
    };
    const rearrange = () => {
        const box = c => c.getBoundingClientRect();
        const before = new Map(cards.filter(c => !c.hidden).map(c => [c, box(c)]));
        arrange();
        if (calm) return;
        // read every position first, then animate, so the browser lays the page out only once
        const moves = cards.filter(c => !c.hidden).map(c => [c, before.get(c), box(c)]);
        moves.forEach(([c, a, b]) => {
            if (b.top > innerHeight && (!a || a.top > innerHeight)) return;
            c.animate([a ? { transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` } : { opacity: 0 }, { opacity: 1, transform: 'none' }],
                { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
        });
    };
    filters.forEach(btn => btn.addEventListener('click', () => {
        filters.forEach(b => b.setAttribute('aria-pressed', b === btn));
        tag = btn.dataset.filter;
        rearrange();
    }));

    let moved = false;      // true while the certificate row is being dragged
    if ($('#rail')) {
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

        let startX = 0, startLeft = 0;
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
    }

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
        if (!a || !viewer.showModal || e.ctrlKey || e.metaKey || e.shiftKey) return;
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
    if (form) form.addEventListener('submit', e => {
        if (!form.action.includes('your-form-id')) return;
        e.preventDefault();
        const f = new FormData(form);
        const body = `${f.get('message')}\n\n${f.get('name')}\n${f.get('email')}`;
        location.href = 'mailto:kjbigang@universityofbohol.edu.ph?subject=' + encodeURIComponent(f.get('subject')) + '&body=' + encodeURIComponent(body);
        $('#formNote').textContent = 'Your email app should open with the message ready to send.';
    });
})();
