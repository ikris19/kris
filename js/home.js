/* Homepage interactions. No framework; GLightbox is only used for the image viewer. */
(function () {
    'use strict';

    const $ = s => document.querySelector(s);
    const $$ = s => [...document.querySelectorAll(s)];
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

    /* ── Reveal on scroll ── */
    const reveal = new IntersectionObserver(entries => {
        entries.filter(e => e.isIntersecting).forEach((e, i) => {
            e.target.style.setProperty('--d', i * 0.08 + 's');
            e.target.classList.add('in');
            reveal.unobserve(e.target);
        });
    }, { threshold: 0.12 });
    $$('[data-reveal], .org-petals').forEach(el => reveal.observe(el));

    /* ── Counters: count the real items on the page, so they stay correct ── */
    const counter = new IntersectionObserver(entries => entries.forEach(e => {
        if (!e.isIntersecting) return;
        counter.unobserve(e.target);
        const total = $$(e.target.dataset.count).length;
        if (calm) { e.target.textContent = total; return; }
        const start = performance.now();
        (function tick(now) {
            const t = clamp((now - start) / 1400, 0, 1);
            e.target.textContent = Math.round(total * (1 - Math.pow(1 - t, 3)));
            if (t < 1) requestAnimationFrame(tick);
        })(start);
    }), { threshold: 0.5 });
    $$('[data-count]').forEach(el => counter.observe(el));

    /* ── Navigation: menu, progress line, current section ── */
    const top = $('#top'), menuBtn = $('#menuBtn'), nav = $('#nav');
    const links = $$('#nav a'), navLine = $('.nav-line'), timeline = $('#timeline');
    const sections = links.map(a => $(a.getAttribute('href')));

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

    let queued = false;
    const onScroll = () => {
        queued = false;
        const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
        top.classList.toggle('stuck', y > 40);
        top.style.setProperty('--p', max > 0 ? y / max : 0);

        let current = -1;
        sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) current = i; });
        if (max - y < 4) current = links.length - 1;
        links.forEach((a, i) => {
            a.classList.toggle('on', i === current);
            if (i === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
        const on = links[current];
        if (on) navLine.style.setProperty('--x', on.offsetLeft + 'px');
        navLine.style.setProperty('--w', on ? on.offsetWidth / 100 : 0);

        if (!calm) {
            const r = timeline.getBoundingClientRect();
            timeline.style.setProperty('--grow', clamp((innerHeight * 0.75 - r.top) / r.height, 0, 1));
        }
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    addEventListener('load', queue);
    onScroll();

    /* ── Rotating role text ── */
    const typed = $('#typed');
    const words = typed.dataset.words.split(',').map(w => w.trim());
    if (!calm && words.length > 1) {
        let w = 0, n = words[0].length, dir = -1;
        const step = () => {
            n += dir;
            // a zero-width space keeps the line height when the word is empty
            typed.textContent = words[w].slice(0, n) || '\u200b';
            let wait = dir < 0 ? 28 : 60;
            if (n <= 0) { dir = 1; w = (w + 1) % words.length; wait = 250; }
            else if (dir > 0 && n >= words[w].length) { dir = -1; wait = 2400; }
            setTimeout(step, wait);
        };
        setTimeout(step, 3200);
    }

    /* ── Hero: pollen rising from the flower, petals drifting down ── */
    const hero = $('#hero'), lotus = $('.lotus'), canvas = $('#pollen'), ctx = canvas.getContext('2d');
    if (!calm && ctx) {
        let W, H, heart, bits = [], running = false, visible = true;
        const mousePos = { x: -999, y: -999 };
        const rand = (a, b) => a + Math.random() * (b - a);

        const size = () => {
            const dpr = Math.min(devicePixelRatio || 1, 2), r = lotus.getBoundingClientRect(), h = hero.getBoundingClientRect();
            W = h.width; H = h.height;
            canvas.width = W * dpr; canvas.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            heart = { x: r.left - h.left + r.width * 0.498, y: r.top - h.top + r.height * 0.5, s: r.width * 0.16 };
        };
        const spawn = (b, first) => {
            if (b.petal) {
                b.x = rand(0, W); b.y = first ? rand(-H * 0.6, H) : -30;
                b.vx = rand(-0.35, 0.1); b.vy = rand(0.35, 0.8);
                b.r = rand(7, 14); b.a = rand(0, 6); b.va = rand(-0.012, 0.012);
                b.life = Infinity; b.age = 0;
            } else {
                b.x = heart.x + rand(-1, 1) * heart.s; b.y = heart.y + rand(-0.3, 0.6) * heart.s;
                b.vx = rand(-0.25, 0.25); b.vy = rand(-0.75, -0.2);
                b.r = rand(0.8, 2.4); b.life = rand(200, 480); b.age = first ? rand(0, b.life) : 0;
            }
            b.seed = rand(0, 99);
            return b;
        };
        const frame = () => {
            if (!running) return;
            ctx.clearRect(0, 0, W, H);
            for (const b of bits) {
                b.age++;
                const dx = b.x - mousePos.x, dy = b.y - mousePos.y, d = Math.hypot(dx, dy);
                if (d < 110 && d > 0) { const f = (110 - d) / 110 * 1.6; b.x += dx / d * f; b.y += dy / d * f; }
                b.x += b.vx + Math.sin(b.age * 0.02 + b.seed) * 0.35;
                b.y += b.vy;
                if (b.age > b.life || b.y > H + 30 || b.y < -40) spawn(b);
                if (b.petal) {
                    b.a += b.va;
                    ctx.save();
                    ctx.translate(b.x, b.y); ctx.rotate(b.a);
                    ctx.scale(1, 0.45 + 0.4 * Math.abs(Math.sin(b.age * 0.012 + b.seed)));
                    ctx.globalAlpha = 0.55;
                    ctx.fillStyle = '#e85fb0';
                    ctx.beginPath();
                    ctx.moveTo(-b.r, 0);
                    ctx.quadraticCurveTo(0, -b.r, b.r * 1.2, 0);
                    ctx.quadraticCurveTo(0, b.r, -b.r, 0);
                    ctx.fill();
                    ctx.restore();
                } else {
                    ctx.globalAlpha = Math.sin(Math.PI * clamp(b.age / b.life, 0, 1)) * 0.9;
                    ctx.fillStyle = '#ffd873';
                    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
                }
            }
            ctx.globalAlpha = 1;
            requestAnimationFrame(frame);
        };
        const sync = () => {
            const go = visible && !document.hidden;
            if (go && !running) { running = true; requestAnimationFrame(frame); }
            running = go;
        };

        size();
        const small = innerWidth < 860;
        for (let i = 0; i < (small ? 34 : 70); i++) bits.push(spawn({}, true));
        for (let i = 0; i < (small ? 5 : 10); i++) bits.push(spawn({ petal: true }, true));
        new ResizeObserver(size).observe(hero);
        new IntersectionObserver(e => { visible = e[0].isIntersecting; sync(); }).observe(hero);
        document.addEventListener('visibilitychange', sync);

        if (mouse) {
            let tx = 0, ty = 0, x = 0, y = 0, easing = false;
            const ease = () => {
                x += (tx - x) * 0.07; y += (ty - y) * 0.07;
                lotus.style.setProperty('--mx', x.toFixed(2) + 'px');
                lotus.style.setProperty('--my', y.toFixed(2) + 'px');
                easing = Math.abs(tx - x) + Math.abs(ty - y) > 0.1;
                if (easing) requestAnimationFrame(ease);
            };
            hero.addEventListener('pointermove', e => {
                const r = hero.getBoundingClientRect();
                mousePos.x = e.clientX - r.left; mousePos.y = e.clientY - r.top;
                tx = (e.clientX / innerWidth - 0.5) * -26; ty = (e.clientY / innerHeight - 0.5) * -16;
                if (!easing) { easing = true; requestAnimationFrame(ease); }
            });
            hero.addEventListener('pointerleave', () => { mousePos.x = mousePos.y = -999; });
        }
    }

    /* ── Project filter: cards glide to their new places ── */
    const cards = $$('.proj');
    $$('.filters button').forEach(btn => btn.addEventListener('click', () => {
        $$('.filters button').forEach(b => b.setAttribute('aria-pressed', b === btn));
        const before = new Map(cards.filter(c => !c.hidden).map(c => [c, c.getBoundingClientRect()]));
        cards.forEach(c => { c.hidden = !c.dataset.tags.includes(btn.dataset.filter); });
        queue();
        if (calm) return;
        cards.filter(c => !c.hidden).forEach(c => {
            const a = before.get(c), b = c.getBoundingClientRect();
            const from = a
                ? { transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }
                : { opacity: 0, transform: 'scale(.85)' };
            c.animate([from, { opacity: 1, transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.16,1,.3,1)' });
        });
    }));

    /* ── Project images tilt towards the pointer ── */
    if (mouse && !calm) $$('.proj-img').forEach(el => {
        el.addEventListener('pointermove', e => {
            const r = el.getBoundingClientRect();
            el.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 9 + 'deg');
            el.style.setProperty('--rx', ((e.clientY - r.top) / r.height - 0.5) * -9 + 'deg');
        });
        el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });

    /* ── Certificates: arrows, progress, drag with the mouse ── */
    const rail = $('#rail'), prev = $('#railPrev'), next = $('#railNext');
    const railState = () => {
        const max = rail.scrollWidth - rail.clientWidth, seen = rail.clientWidth / rail.scrollWidth;
        $('#railBar').style.setProperty('--p', seen + (1 - seen) * (max > 0 ? rail.scrollLeft / max : 1));
        prev.disabled = rail.scrollLeft < 4;
        next.disabled = rail.scrollLeft > max - 4;
    };
    const slide = dir => rail.scrollBy({ left: dir * Math.max(300, rail.clientWidth * 0.7), behavior: calm ? 'auto' : 'smooth' });
    prev.addEventListener('click', () => slide(-1));
    next.addEventListener('click', () => slide(1));
    rail.addEventListener('scroll', railState, { passive: true });
    new ResizeObserver(railState).observe(rail);

    let startX = null, startLeft = 0, moved = false;
    rail.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'mouse' || e.button) return;
        startX = e.clientX; startLeft = rail.scrollLeft; moved = false;
    });
    addEventListener('pointermove', e => {
        if (startX === null) return;
        if (Math.abs(e.clientX - startX) > 6) { moved = true; rail.classList.add('drag'); }
        if (moved) rail.scrollLeft = startLeft - (e.clientX - startX);
    });
    addEventListener('pointerup', () => { startX = null; rail.classList.remove('drag'); });
    rail.addEventListener('dragstart', e => e.preventDefault());
    // a drag must not open the certificate under the pointer
    rail.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);

    /* ── Image viewer ── */
    if (typeof GLightbox !== 'undefined') {
        GLightbox({ selector: '.lightbox-project' });
        GLightbox({ selector: '.lightbox-cert' });
    }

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
