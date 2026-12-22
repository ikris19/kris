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
            if (!el.dataset.count) return;      // a filter has set the number meanwhile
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

    // iPhones only show press effects on pages that listen for touches
    document.addEventListener('touchstart', () => {}, { passive: true });

    /* ── Phones and tablets: there is no pointer to hover with, so the same movements play
       on what passes the middle of the screen (.lit) and on what a finger touches (.tap) ── */
    const touch = matchMedia('(hover: none), (pointer: coarse)').matches;
    if (touch && !calm) {
        const middle = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('lit', e.isIntersecting)), { rootMargin: '-45% 0px -45% 0px' });
        $$('.proj, .cert, .portrait, .stats > div, .facts > div, .timeline li, .skills li, .org-roles li, main .btn').forEach(el => middle.observe(el));

        const timers = new WeakMap();
        const off = (el, ms) => { clearTimeout(timers.get(el)); timers.set(el, setTimeout(() => el.classList.remove('tap'), ms)); };
        document.addEventListener('pointerdown', e => {
            if (e.pointerType === 'mouse') return;
            const el = e.target.closest('.btn, .socials a, .foot-nav a, .brand, .foot-brand, .to-top, .gh, .viewer button');
            if (el) { el.classList.add('tap'); off(el, 700); }

            // pictures tilt toward the finger while it is down
            const card = e.target.closest('.proj-img, .cert'), pic = card && (card.matches('.cert') ? card.querySelector('img') : card);
            if (pic) {
                const r = pic.getBoundingClientRect(), nx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1)), ny = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1));
                pic.style.transform = `perspective(900px) translateY(-6px) rotateX(${(-ny * 7).toFixed(2)}deg) rotateY(${(nx * 7).toFixed(2)}deg)`;
                const level = () => { ['pointerup', 'pointercancel'].forEach(t => removeEventListener(t, level)); setTimeout(() => { pic.style.transform = ''; }, 160); };
                ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, level));
            }

            // a wave runs through the name, starting at the letter touched
            const b = e.target.closest('h1.split b');
            if (b) {
                const all = $$('h1.split b'), from = all.indexOf(b);
                all.forEach((x, i) => x.animate([{ translate: '0 0' }, { translate: '0 -.12em', color: '#f27bbd', offset: 0.35 }, { translate: '0 0' }], { duration: 620, delay: Math.abs(i - from) * 38, easing: 'ease-out' }));
            }
        }, { passive: true });
    }

    /* ── Navigation ── */
    const top = $('#top'), menuBtn = $('#menuBtn'), nav = $('#nav'), links = $$('#nav a');
    new IntersectionObserver(e => top.classList.toggle('stuck', !e[0].isIntersecting)).observe($('#sentinel'));

    // one link is current at a time; one underline slides to it, or to the link being pointed at
    const bar = document.createElement('span');
    bar.className = 'nav-bar';
    nav.append(bar);
    let current = links.find(l => l.classList.contains('on')) || null, aimed = null, shown = false;
    const settle = () => {
        const a = aimed || current, show = !!a && !a.classList.contains('nav-cta');
        if (show) {
            bar.style.transition = shown ? '' : 'opacity .25s';     // from nothing it fades in on the spot, without sliding there
            bar.style.transform = `translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth / 100})`;
        }
        bar.style.opacity = show ? 1 : 0;
        shown = show;
    };
    const aim = a => { aimed = a && !a.classList.contains('nav-cta') ? a : null; settle(); };
    links.forEach(a => {
        a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') aim(a); });
        a.addEventListener('focus', () => { if (a.matches(':focus-visible')) aim(a); });
        a.addEventListener('blur', () => aim(null));
    });
    nav.addEventListener('pointerleave', () => aim(null));
    addEventListener('resize', settle);
    document.fonts?.ready.then(settle);     // link widths change when the font arrives

    const setCurrent = a => {
        if (a === current) return;
        if (current) { current.classList.remove('on'); current.removeAttribute('aria-current'); }
        current = a;
        if (a) { a.classList.add('on'); a.setAttribute('aria-current', 'true'); }
        settle();
    };

    // a section is "current" while it crosses a line 40% down the screen
    const linkOf = s => links.find(l => l.hash === '#' + s.id);
    const spied = $$('main > section[id]').filter(linkOf), crossing = new Set();
    const pick = () => { const s = spied.filter(x => crossing.has(x)).pop(); setCurrent(s ? linkOf(s) : null); };
    let trip = null, still = 0;     // the section the page is gliding to after a click
    const spy = new IntersectionObserver(entries => {
        entries.forEach(e => crossing[e.isIntersecting ? 'add' : 'delete'](e.target));
        if (!trip) pick();
    }, { rootMargin: '-40% 0px -59% 0px' });
    spied.forEach(s => spy.observe(s));

    // after a click the menu goes straight to that link, and ignores the sections the page passes on the way
    const arrive = () => {
        const r = trip.getBoundingClientRect();
        trip = null;
        if (r.bottom < 0 || r.top > innerHeight) pick();
    };
    const wait = ms => { clearTimeout(still); still = setTimeout(arrive, ms); };
    if (spied.length) {
        document.addEventListener('click', e => {
            const a = e.target.closest('a[href^="#"]'), to = a && a.hash.length > 1 && document.getElementById(a.hash.slice(1));
            if (!to || e.ctrlKey || e.metaKey || e.shiftKey) return;
            trip = to;
            aimed = null;
            setCurrent(linkOf(to) || null);
            settle();
            wait(600);
        });
        addEventListener('scroll', () => { if (trip) wait(200); }, { passive: true });
        // scrolling by hand takes over at once
        ['wheel', 'touchmove'].forEach(t => addEventListener(t, () => { if (trip) { clearTimeout(still); trip = null; pick(); } }, { passive: true }));
    }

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

    /* ── The 3D lotus blooms on load, then moves gently while it is on screen ── */
    const bed = $('.lotus, .page-lotus');
    let flower = null;
    if (bed) {
        const canvas = $('canvas.bloom');
        const picture = () => {      // for devices that can't draw it
            flower = null;
            canvas.replaceWith(Object.assign(new Image(), { src: 'assets/lotus-3d.webp', alt: '', className: 'bloom' }));
        };
        const plant = async () => {
            flower = window.Lotus ? await Lotus(canvas, { still: calm }).catch(() => null) : null;
            if (!flower) return picture();
            canvas.addEventListener('lotuslost', picture);
            new IntersectionObserver(e => { if (flower) flower.run(e[e.length - 1].isIntersecting); }).observe(canvas);
            if (!calm) bed.parentElement.addEventListener('pointermove', e => {
                if (flower) flower.point(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
            }, { passive: true });
        };
        // the name and buttons are painted first, then the flower is prepared
        const code = $('script[src*="js/lotus"]');
        const start = () => requestAnimationFrame(() => setTimeout(plant));
        if (window.Lotus) start();
        else if (code.dataset.failed) picture();
        else { code.addEventListener('load', start); code.addEventListener('error', picture); }
    }

    if ($('#hero')) {
        /* ── Hero glow and signals rest when off screen, and while the page is scrolling ── */
        const hero = $('#hero');
        let seen = true, timer = 0;
        const lights = [];
        const rest = on => { hero.classList.toggle('rest', on); lights.forEach(l => on ? l.pause() : l.play()); };
        new IntersectionObserver(e => { seen = e[0].isIntersecting; rest(!seen); }).observe(hero);
        addEventListener('scroll', () => {
            if (!seen) return;
            if (!timer) rest(true);
            clearTimeout(timer);
            timer = setTimeout(() => { timer = 0; rest(!seen); }, 180);
        }, { passive: true });

        /* ── Points of light run along the circuit into the chip ── */
        const lines = document.querySelectorAll('.trace');
        if (!calm) [0, 5, 8, 3, 6, 1, 4, 9].forEach((n, turn) => {
            const at = lines[n].getAttribute('d').match(/[\d.]+ [\d.]+/g).map(p => p.split(' ').map(Number)).reverse();
            const far = [0];
            for (let i = 1; i < at.length; i++) far.push(far[i - 1] + Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1]));
            const all = far[far.length - 1], trip = all / 110 / 9.6;     // share of each 9.6 s round spent moving
            const steps = at.map(([x, y], i) => ({ offset: far[i] / all * trip, opacity: 1, transform: `translate(${x / 13.76}%, ${y / 6.83}%)` }));
            const end = steps[steps.length - 1].transform;
            const dot = document.createElement('span');
            dot.className = 'signal';
            $('.lotus').append(dot);
            lights.push(dot.animate([...steps, { offset: trip + 0.03, opacity: 0, transform: end }, { offset: 1, opacity: 0, transform: end }],
                { duration: 9600, delay: 2200 + turn * 1200, iterations: Infinity }));
        });

        /* ── Lotus: leans toward the pointer, glows and lets go of sparks when touched ── */
        const lotus = $('.lotus');
        if (!calm) {
            let box = null, tx = 0, ty = 0, x = 0, y = 0, raf = 0, last = 0;
            const measure = () => {
                const r = lotus.getBoundingClientRect();
                box = { x: r.left + scrollX - x + r.width * 0.498, y: r.top + scrollY - y + r.height * 0.54, r: r.width * 0.18 };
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
                if (flower) flower.pulse();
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
                if (!box) measure();
                tx = (e.clientX / innerWidth - 0.5) * 22; ty = (e.clientY / innerHeight - 0.5) * 14;
                go();
                const near = over(e);
                if (near !== hero.classList.contains('near')) { hero.classList.toggle('near', near); if (flower) flower.near(near); if (near) sparks(); }
            }, { passive: true });
            hero.addEventListener('pointerleave', () => { tx = ty = 0; if (box) go(); hero.classList.remove('near'); if (flower) { flower.near(false); flower.point(0, 0); } });
            hero.addEventListener('pointerdown', e => { if (!e.target.closest('a')) { measure(); if (over(e)) sparks(); } });
            addEventListener('resize', () => { box = null; });

            // without a mouse to follow, the flower looks around by itself and lets go of sparks now and then
            if (touch) {
                const spots = [[-.8, -.3], [.5, .3], [.9, -.4], [-.3, .4], [0, 0]];
                let turn = 0;
                setInterval(() => {
                    if (!seen || timer || document.hidden || !flower || hero.classList.contains('near')) return;
                    const [a, b] = spots[turn % spots.length];
                    tx = a * 11; ty = b * 7;
                    go();
                    flower.point(a, b);
                    if (turn++ % 3 === 1) { measure(); sparks(); }
                }, 2600);
            }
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
        [$('#projGrid'), $('#certGrid')].filter(Boolean).forEach(area => {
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

    /* ── Filters for projects and certificates: the highlight slides, old cards fade out, the rest glide into place ── */
    // measuring the buttons waits until the page has been painted once
    requestAnimationFrame(() => setTimeout(() => $$('.filters').forEach(bar => {
        const certs = !!bar.closest('#certificates');
        const cards = $$(certs ? '.cert' : '.proj'), filters = [...bar.children], total = $(certs ? '#certTotal' : '#projTotal'), count = certs ? null : $('#projCount');
        const grid = cards[0].parentElement, ease = 'cubic-bezier(.2,.8,.2,1)';
        const thumb = document.createElement('span');
        thumb.className = 'thumb';
        bar.prepend(thumb);
        let row = -1;
        const place = () => {
            const on = filters.find(b => b.getAttribute('aria-pressed') === 'true');
            // to a button in the other row it fades over, instead of sliding across the buttons between them
            const jump = row >= 0 && row !== on.offsetTop;
            row = on.offsetTop;
            thumb.style.transition = jump ? 'none' : '';
            if (jump && !calm) thumb.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
            thumb.style.width = on.offsetWidth + 'px';
            thumb.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
        };
        place();
        requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.add('slides')));   // no slide on page load
        new ResizeObserver(place).observe(bar);
        document.fonts.ready.then(place);

        // once the buttons come near the screen, load every picture, so no filter shows an empty frame
        new IntersectionObserver((e, me) => {
            if (!e[0].isIntersecting) return;
            me.disconnect();
            cards.forEach(c => c.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }));
        }, { rootMargin: '300px' }).observe(bar);

        let tag = '', turn = 0, running = [];
        const play = (el, frames, opts) => { const a = el.animate(frames, { easing: ease, ...opts }); running.push(a); return a; };
        const box = c => c.getBoundingClientRect();
        const shown = () => cards.filter(c => !c.hidden);
        const near = r => r.top < innerHeight + 80 && r.bottom > -80;
        const wanted = c => c.dataset.tags.includes(tag);
        const arrange = () => {
            const n = cards.filter(wanted).length;
            cards.forEach(c => { c.hidden = !wanted(c); });
            if (count) count.textContent = n + ' projects';
            if (total) { total.removeAttribute('data-count'); total.textContent = n; }
        };
        const change = async () => {
            const mine = ++turn;
            // these cards count as seen, so scrolling to them later doesn't fade them in a second time
            grid.classList.add('filtered');
            cards.forEach(c => { reveal.unobserve(c); c.classList.add('in'); });
            if (calm) { arrange(); return; }

            // phones and tablets: old cards fade out, new ones fade in, and none ever slides over another
            if (innerWidth <= 860 || matchMedia('(hover: none), (pointer: coarse)').matches) {
                shown().filter(c => near(box(c))).forEach(c => play(c, [{ opacity: 0 }], { duration: 110, easing: 'ease-out', fill: 'forwards' }));
                await new Promise(done => setTimeout(done, 110));
                if (mine !== turn) return;
                running.forEach(a => a.cancel());
                running = [];
                arrange();
                shown().filter(c => near(box(c))).forEach((c, i) => play(c, [{ opacity: 0, transform: 'translateY(22px) scale(.95)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: Math.min(i, 6) * 45, fill: 'backwards' }));
                return;
            }

            const leaving = shown().filter(c => !wanted(c) && near(box(c)));
            if (leaving.length) {
                leaving.forEach(c => play(c, [{ opacity: 0, transform: 'scale(.96)' }], { duration: 150, easing: 'ease-out', fill: 'forwards' }));
                await new Promise(done => setTimeout(done, 150));       // a timer, so the filter works even where animations are paused
                if (mine !== turn) return;      // another button was pressed meanwhile
            }
            // where everything is now, mid-movement included
            const before = new Map(shown().map(c => [c, box(c)])), tall = grid.offsetHeight;
            running.forEach(a => a.cancel());
            running = [];
            arrange();
            // read all new positions first, then animate, so the page is laid out only once
            const after = shown().map(c => [c, before.get(c), box(c)]), full = grid.offsetHeight;
            const room = Math.max(0, innerHeight - box(grid).top) + 60;       // only the visible part needs to move
            let late = 0;
            after.forEach(([c, a, b]) => {
                if (a) {
                    if (near(a) || near(b)) play(c, [{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], { duration: 460 });
                } else if (near(b)) {
                    play(c, [{ opacity: 0, transform: 'translateY(16px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 60 + 35 * late++, fill: 'backwards' });
                }
            });
            // what follows the projects glides too, instead of snapping
            const from = Math.min(tall, room), to = Math.min(full, room);
            if (Math.abs(from - to) > 4) play(grid, [{ height: from + 'px', overflow: 'clip' }, { height: to + 'px', overflow: 'clip' }], { duration: 460 });
            if (total) play(total, [{ opacity: 0, transform: 'translateY(.35em)' }, { opacity: 1, transform: 'none' }], { duration: 320 });
        };
        filters.forEach(btn => btn.addEventListener('click', () => {
            if (btn.dataset.filter === tag) return;
            filters.forEach(b => b.setAttribute('aria-pressed', b === btn));
            tag = btn.dataset.filter;
            place();
            change();
        }));
    })));

    /* ── Pop-up for projects and certificates ── */
    const viewer = $('#viewer'), v = s => viewer.querySelector(s), stage = v('.v-stage'), vImg = v('img');
    let set = [], at = 0;
    const fact = (name, value) => {
        const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = name; dd.textContent = value;
        row.append(dt, dd);
        return row;
    };
    // each picture is fetched once, before it is needed: when its card is on screen or pointed at
    const pics = new Map(), galleryLinks = $$('[data-gallery]');
    const fetchPic = (a, priority = 'high') => {
        if (!pics.has(a)) {
            const p = new Image();
            p.fetchPriority = priority;
            p.decoding = 'async';
            p.src = a.href.replace('/full/', '/view/');
            pics.set(a, p);
        }
        return pics.get(a);
    };
    // pictures loaded ahead go one at a time, so they never slow down the one that was clicked
    const queue = [];
    let busy = false;
    const loadNext = () => {
        if (busy || !queue.length || (document.readyState !== 'complete' && !viewer.open)) return;
        busy = true;
        fetchPic(queue.shift(), 'low').decode().catch(() => {}).then(() => { busy = false; loadNext(); });
    };
    galleryLinks.forEach(a => ['pointerenter', 'touchstart', 'focus'].forEach(t => a.addEventListener(t, () => fetchPic(a), { passive: true, once: true })));
    if (!navigator.connection?.saveData) {
        const ahead = new IntersectionObserver(entries => entries.filter(e => e.isIntersecting).forEach(e => { ahead.unobserve(e.target); queue.push(e.target); loadNext(); }));
        galleryLinks.forEach(a => ahead.observe(a));
        addEventListener('load', loadNext);
    }
    const show = (i, dir = 0) => {
        at = (i + set.length) % set.length;
        const a = set[at], card = a.closest('.proj'), code = card && card.querySelector('.gh');
        v('h2').textContent = a.dataset.title.replace(/-/g, '-\u2060');       // keep "16-Segment" on one line
        v('.v-about').textContent = a.dataset.description;
        v('.v-count').textContent = `${at + 1} of ${set.length}`;
        v('.v-full').href = a.href;
        v('.v-code').hidden = !code;
        if (code) v('.v-code').href = code.href;
        if (card) v('.v-facts').replaceChildren(fact('Technology', card.querySelector('.tech').textContent));
        else {
            const [from, date] = a.querySelector('p').textContent.split(', ');
            v('.v-facts').replaceChildren(fact('Event or organizer', from), fact('Date', date));
        }
        v('.v-text').scrollTop = 0;

        // a soft preview stored in the page fills the frame at once; the sharp picture replaces it when ready
        const pic = fetchPic(a), use = () => { if (set[at] === a && viewer.open) vImg.src = pic.src; };
        vImg.alt = a.dataset.title;
        if (pic.complete && pic.naturalWidth) use();
        else {
            const [w, h] = a.dataset.size.split(' ');
            vImg.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><filter id="b"><feGaussianBlur stdDeviation="16"/></filter><image x="-40" y="-40" width="${+w + 80}" height="${+h + 80}" preserveAspectRatio="none" filter="url(#b)" href="data:image/webp;base64,${a.dataset.blur}"/></svg>`);
            pic.decode().then(use, () => {});
        }
        if (!calm) vImg.animate([{ opacity: 0.3, transform: dir ? `translateX(${dir * 36}px)` : 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
        queue.unshift(set[(at + 1) % set.length], set[(at - 1 + set.length) % set.length]);     // both neighbours come next
        pic.decode().catch(() => {}).then(loadNext);
        if (dir && !calm) v('.v-text').animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'ease-out' });
    };
    document.addEventListener('click', e => {
        const a = e.target.closest('[data-gallery]');
        if (!a || !viewer.showModal || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        set = $$(`[data-gallery="${a.dataset.gallery}"]`).filter(x => !x.closest('[hidden]'));
        viewer.showModal();
        document.body.style.overflow = 'hidden';
        show(set.indexOf(a));
    });
    viewer.addEventListener('click', e => {
        if (e.target.closest('.v-prev')) show(at - 1, -1);
        else if (e.target.closest('.v-next')) show(at + 1, 1);
        else if (e.target === viewer || e.target.closest('.v-close')) viewer.close();
    });
    viewer.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') show(at - 1, -1);
        if (e.key === 'ArrowRight') show(at + 1, 1);
    });
    // swipe the picture on phones and tablets
    let sx = 0, sy = 0;
    stage.addEventListener('touchstart', e => { sx = e.touches.length === 1 ? e.touches[0].clientX : NaN; sy = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) show(at + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    }, { passive: true });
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
