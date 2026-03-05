/**
 * Portfolio — Michiko Darlo Style
 * Embedded hero nav · Smooth scroll · Skill bars · Isotope · GLightbox · Typed
 */
(function () {
    "use strict";

    const $ = el => document.querySelector(el);
    const $$ = el => [...document.querySelectorAll(el)];

    /* ── Smooth scroll for ALL anchor links ──────────────────── */
    const smoothScrollTo = (targetId) => {
        const target = $(targetId);
        if (!target) return;
        target.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    $$("a[href^='#']").forEach(link => {
        link.addEventListener("click", function (e) {
            const hash = this.getAttribute("href");
            if (hash === "#" || !hash.startsWith("#")) return;
            const target = $(hash);
            if (target) {
                e.preventDefault();
                smoothScrollTo(hash);
            }
        });
    });

    /* ── Active nav link on scroll ───────────────────────────── */
    const heroNavLinks = $$(".hn-link");

    const updateActiveNav = () => {
        const sections = $$("section[id]");
        let current = "";

        sections.forEach(sec => {
            const top = sec.offsetTop - 120;
            if (window.scrollY >= top) {
                current = sec.getAttribute("id");
            }
        });

        heroNavLinks.forEach(link => {
            link.classList.remove("active");
            if (link.getAttribute("href") === `#${current}`) {
                link.classList.add("active");
            }
        });
    };

    window.addEventListener("scroll", updateActiveNav, { passive: true });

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
    const mobileToggle = $("#mobileToggle");
    const mobileNav = $("#mobileNav");
    const mobileClose = $("#mobileNavClose");

    if (mobileToggle && mobileNav) {
        mobileToggle.addEventListener("click", () => {
            mobileNav.classList.add("open");
        });
    }

    if (mobileClose && mobileNav) {
        mobileClose.addEventListener("click", () => {
            mobileNav.classList.remove("open");
        });
    }

    // Close overlay when link is clicked
    $$(".mno-link").forEach(link => {
        link.addEventListener("click", () => {
            if (mobileNav) mobileNav.classList.remove("open");
        });
    });

    /* ── Typed.js ─────────────────────────────────────────────── */
    window.addEventListener("load", () => {
        const typedEl = $(".typed");
        if (typedEl && typeof Typed !== "undefined") {
            const items = typedEl
                .getAttribute("data-typed-items")
                .split(",")
                .map(s => s.trim());
            new Typed(".typed", {
                strings: items,
                loop: true,
                typeSpeed: 55,
                backSpeed: 30,
                backDelay: 2000,
                startDelay: 400,
            });
        }
    });

    /* ── GLightbox ────────────────────────────────────────────── */
    window.addEventListener("load", () => {
        if (typeof GLightbox !== "undefined") {
            GLightbox({ selector: ".portfolio-lightbox" });
            GLightbox({ selector: ".cert-lightbox" });
        }
    });

    /* ── Isotope Portfolio Filter ────────────────────────────── */
    window.addEventListener("load", () => {
        if (typeof Isotope === "undefined") return;
        const container = $(".portfolio-container");
        if (!container) return;

        const iso = new Isotope(container, {
            itemSelector: ".portfolio-item",
            layoutMode: "fitRows",
        });

        $$(".pf-btn").forEach(btn => {
            btn.addEventListener("click", function () {
                $$(".pf-btn").forEach(b => b.classList.remove("active"));
                this.classList.add("active");
                iso.arrange({ filter: this.getAttribute("data-filter") });
            });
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
        // Tag cards for reveal
        const revealTargets = $$(
            ".int-card, .org-card, .proj-card, .cert-item, " +
            ".res-item, .con-info-item, .skill-row"
        );

        revealTargets.forEach((el, i) => {
            el.classList.add("reveal");
            el.style.transitionDelay = `${(i % 5) * 0.08}s`;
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

    /* ── Dynamic Counters ────────────────────────────────────── */
    window.addEventListener("load", () => {
        const softwareCount = $$(".portfolio-item.f-software").length;
        const hardwareCount = $$(".portfolio-item.f-hardware").length;
        const certificatesCount = $$(".cert-card").length;

        const softwareEl = $("#count-software");
        if (softwareEl) softwareEl.innerText = softwareCount;

        const hardwareEl = $("#count-hardware");
        if (hardwareEl) hardwareEl.innerText = hardwareCount;

        const certEl = $("#count-certificates");
        if (certEl) certEl.innerText = certificatesCount;
    });

})();
