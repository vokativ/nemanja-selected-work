(() => {
    "use strict";

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const caseCards = Array.from(document.querySelectorAll(".case-card"));

    /* ----------------------------------------------------------------------
       Resolve deep links (supports legacy alias IDs like #phone-based-agent)
       ---------------------------------------------------------------------- */
    const findCaseByHash = () => {
        if (!window.location.hash || window.location.hash.length <= 1) {
            return null;
        }
        try {
            const raw = decodeURIComponent(window.location.hash.slice(1));
            const target = document.getElementById(raw);
            if (target) {
                return target.classList.contains("case-card")
                    ? target
                    : target.closest(".case-card");
            }
            const aliasEl = document.querySelector(`[data-alias="${CSS.escape(raw)}"]`);
            return aliasEl ? (aliasEl.classList.contains("case-card") ? aliasEl : aliasEl.closest(".case-card")) : null;
        } catch {
            return null;
        }
    };

    const setCardOpen = (card, open) => {
        if (!card) return;
        card.classList.toggle("is-open", open);
        const toggle = card.querySelector(".case-toggle");
        if (toggle) {
            toggle.setAttribute("aria-expanded", String(open));
            toggle.textContent = open ? "Hide details" : "Read full case";
        }
    };

    /* Mobile disclosure buttons */
    document.querySelectorAll(".case-toggle").forEach((toggle) => {
        toggle.addEventListener("click", () => {
            const card = toggle.closest(".case-card");
            if (!card) return;
            const willOpen = !card.classList.contains("is-open");
            setCardOpen(card, willOpen);
            if (!willOpen) {
                const header = card.querySelector(".case-card__header");
                if (header) {
                    header.scrollIntoView({
                        behavior: prefersReducedMotion ? "auto" : "smooth",
                        block: "nearest"
                    });
                }
            }
        });
    });

    /* Auto-open targeted case card on load & hashchange */
    const handleHashTarget = (scrollIfAlias = false) => {
        caseCards.forEach((c) => c.classList.remove("is-targeted"));
        const card = findCaseByHash();
        if (!card) return;
        setCardOpen(card, true);
        card.classList.add("is-targeted");
        if (scrollIfAlias) {
            card.scrollIntoView({
                behavior: prefersReducedMotion ? "auto" : "smooth",
                block: "start"
            });
        }
    };

    handleHashTarget(false);
    window.addEventListener("hashchange", () => handleHashTarget(false));

    /* ----------------------------------------------------------------------
       Sticky Category Jump-Bar Scrollspy (artifacts.html)
       ---------------------------------------------------------------------- */
    const groups = Array.from(document.querySelectorAll(".case-group"));
    const jumpPills = Array.from(document.querySelectorAll(".jump-pill"));

    if ("IntersectionObserver" in window && groups.length > 0 && jumpPills.length > 0) {
        const setActivePill = (id) => {
            jumpPills.forEach((pill) => {
                const active = pill.getAttribute("href") === `#${id}`;
                pill.classList.toggle("is-active", active);
                if (active) {
                    pill.setAttribute("aria-current", "location");
                } else {
                    pill.removeAttribute("aria-current");
                }
            });
        };

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
                if (visible.length > 0) {
                    setActivePill(visible[0].target.id);
                }
            },
            { rootMargin: "-120px 0px -65% 0px", threshold: 0 }
        );

        groups.forEach((group) => observer.observe(group));
    }

    /* ----------------------------------------------------------------------
       Copy Direct Link
       ---------------------------------------------------------------------- */
    const copyText = async (text) => {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return;
        }
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
    };

    document.querySelectorAll("[data-copy-link]").forEach((el) => {
        el.addEventListener("click", async (event) => {
            event.preventDefault();
            const href = el.getAttribute("href");
            const url = new URL(href, window.location.href).toString();
            const original = el.textContent;
            try {
                await copyText(url);
                el.textContent = "Copied";
                window.setTimeout(() => {
                    el.textContent = original;
                }, 1600);
            } catch {
                window.location.hash = href;
            }
        });
    });

    /* ----------------------------------------------------------------------
       Native <dialog> Lightbox for Screenshots
       ---------------------------------------------------------------------- */
    const lightbox = document.getElementById("image-lightbox");
    if (lightbox && typeof lightbox.showModal === "function") {
        const lbImg = lightbox.querySelector(".lightbox__img");
        const lbTitle = lightbox.querySelector(".lightbox__title");
        const lbCaption = lightbox.querySelector(".lightbox__caption");
        const lbClose = lightbox.querySelector(".lightbox__close");
        let lastTrigger = null;

        document.querySelectorAll("[data-lightbox]").forEach((trigger) => {
            trigger.addEventListener("click", () => {
                const img = trigger.querySelector("img");
                const src = trigger.getAttribute("data-full") || (img ? img.currentSrc || img.src : "");
                if (!src) return;
                lastTrigger = trigger;
                lbImg.src = src;
                lbImg.alt = img ? img.alt : "";
                lbTitle.textContent = trigger.getAttribute("data-title") || "Screenshot";
                lbCaption.textContent = trigger.getAttribute("data-caption") || (img ? img.alt : "");
                lightbox.showModal();
            });
        });

        const closeLightbox = () => {
            if (lightbox.open) lightbox.close();
        };

        if (lbClose) {
            lbClose.addEventListener("click", closeLightbox);
        }

        lightbox.addEventListener("click", (event) => {
            if (event.target === lightbox) closeLightbox();
        });

        lightbox.addEventListener("close", () => {
            if (lastTrigger && typeof lastTrigger.focus === "function") {
                lastTrigger.focus();
                lastTrigger = null;
            }
        });
    }

    /* ----------------------------------------------------------------------
       Print Trigger (print-friendly-cv.html)
       ---------------------------------------------------------------------- */
    document.querySelectorAll("[data-print-cv]").forEach((btn) => {
        btn.addEventListener("click", () => window.print());
    });
})();
