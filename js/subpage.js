/**
 * Portfolio Sub-pages — Michiko Style
 * Handles: sticky topnav · mobile overlay · back-to-top · skill bars · scroll reveal
 */
(function () {
    "use strict";

    const $ = el => document.querySelector(el);
    const $$ = el => [...document.querySelectorAll(el)];

    /* ── Sticky top nav on scroll ────────────────────────────── */
    const topnav = $("#subpageNav");
    window.addEventListener("scroll", () => {
        if (!topnav) return;
        topnav.classList.toggle("scrolled", window.scrollY > 40);
    }, { passive: true });

    /* ── Back to Top ─────────────────────────────────────────── */
    const btt = $(".back-to-top");
    window.addEventListener("scroll", () => {
        if (!btt) return;
        btt.classList.toggle("active", window.scrollY > 250);
    }, { passive: true });

    if (btt) {
        btt.addEventListener("click", e => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    }

    /* ── Mobile Nav Overlay ──────────────────────────────────── */
    const mobileBtn = $("#stnMobileBtn");
    const mobileNav = $("#mobileNav");
    const mobileClose = $("#mobileNavClose");

    if (mobileBtn && mobileNav) {
        mobileBtn.addEventListener("click", () => mobileNav.classList.add("open"));
    }
    if (mobileClose && mobileNav) {
        mobileClose.addEventListener("click", () => mobileNav.classList.remove("open"));
    }
    $$(".mno-link").forEach(link => {
        link.addEventListener("click", () => {
            if (mobileNav) mobileNav.classList.remove("open");
        });
    });

    /* ── Skill Bar Animation via IntersectionObserver ────────── */
    const skillFills = $$(".skill-bar-fill");
    if (skillFills.length && typeof IntersectionObserver !== "undefined") {
        const obs = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const bar = entry.target;
                    bar.style.width = bar.getAttribute("data-width") || "0%";
                    obs.unobserve(bar);
                }
            });
        }, { threshold: 0.3 });

        skillFills.forEach(bar => {
            bar.style.width = "0";
            obs.observe(bar);
        });
    }

    /* ── Scroll Reveal ───────────────────────────────────────── */
    window.addEventListener("load", () => {
        const revealTargets = $$(
            ".res-item, .skill-row, .skills-tags, .proj-card-detail, " +
            ".con-info-item, .cert-item, .int-card, .org-card"
        );

        revealTargets.forEach((el, i) => {
            el.classList.add("reveal");
            el.style.transitionDelay = `${(i % 6) * 0.07}s`;
        });

        if (typeof IntersectionObserver !== "undefined") {
            const revObs = new IntersectionObserver(entries => {
                entries.forEach(e => {
                    if (e.isIntersecting) {
                        e.target.classList.add("visible");
                        revObs.unobserve(e.target);
                    }
                });
            }, { threshold: 0.1 });

            $$(".reveal").forEach(el => revObs.observe(el));
        }
    });

    /* ── Contact form: until a Formspree ID is set, hand over to the email app ── */
    const form = $(".con-form");
    if (form) form.addEventListener("submit", e => {
        if (!form.action.includes("your-form-id")) return;
        e.preventDefault();
        const f = new FormData(form);
        const body = `${f.get("message")}\n\n${f.get("name")}\n${f.get("email")}`;
        location.href = "mailto:kjbigang@universityofbohol.edu.ph?subject=" + encodeURIComponent(f.get("subject")) + "&body=" + encodeURIComponent(body);
    });

})();
