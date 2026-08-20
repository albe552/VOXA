const BOOKING_URL = "https://cal.com/voxa/voxa-intro";
const FALLBACK_EMAIL = "albert@voxa.dk";
const FALLBACK_SUBJECT = "Book opstarts-møde";

const TRACKING_ENABLED = true;
const TRACKING_NAMESPACE = "voxa_dk";

function trackVisit() {
    if (!TRACKING_ENABLED) {
        return;
    }

    const endpoint = `https://api.countapi.xyz/hit/${TRACKING_NAMESPACE}/visits_total`;
    fetch(endpoint, { method: "GET", mode: "cors", cache: "no-store" }).catch(() => {});
}

function initBookingLinks() {
    document.querySelectorAll("[data-booking]").forEach((link) => {
        if (BOOKING_URL) {
            link.href = BOOKING_URL;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            return;
        }

        link.href = `mailto:${FALLBACK_EMAIL}?subject=${encodeURIComponent(FALLBACK_SUBJECT)}`;
    });
}

function initMotion() {
    document.body.classList.add("is-ready");

    const nav = document.querySelector(".nav");
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const updateScrollState = () => {
        const scrollY = window.scrollY || window.pageYOffset;

        if (nav) {
            nav.classList.toggle("is-scrolled", scrollY > 12);
        }
    };

    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });

    if (prefersReducedMotion || !window.matchMedia("(pointer: fine)").matches) {
        return;
    }

    window.addEventListener("mousemove", (event) => {
        const x = (event.clientX / window.innerWidth) * 100;
        const y = (event.clientY / window.innerHeight) * 100;
        document.documentElement.style.setProperty("--pointer-x", `${x.toFixed(2)}%`);
        document.documentElement.style.setProperty("--pointer-y", `${y.toFixed(2)}%`);
    }, { passive: true });
}

function initFaq() {
    document.querySelectorAll(".faq-question").forEach((button) => {
        button.addEventListener("click", () => {
            const item = button.closest(".faq-item");
            const isActive = item?.classList.contains("active");

            document.querySelectorAll(".faq-item").forEach((faqItem) => {
                faqItem.classList.remove("active");
                const trigger = faqItem.querySelector(".faq-question");
                if (trigger) {
                    trigger.setAttribute("aria-expanded", "false");
                }
            });

            if (item && !isActive) {
                item.classList.add("active");
                button.setAttribute("aria-expanded", "true");
            }
        });
    });
}

function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener("click", (event) => {
            const href = anchor.getAttribute("href");
            if (!href || href === "#") {
                return;
            }

            const target = document.querySelector(href);
            if (!target) {
                return;
            }

            event.preventDefault();
            target.scrollIntoView({ behavior: "smooth", block: "start" });
        });
    });
}

function initReveals() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }

    const revealTargets = document.querySelectorAll(
        ".signal-point, .platform-card, .ribbon-step, .proof-card, .timeline-card, .fit-card, .faq-item"
    );

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
            }
        });
    }, {
        root: null,
        rootMargin: "0px 0px -10% 0px",
        threshold: 0.12,
    });

    revealTargets.forEach((element, index) => {
        element.style.setProperty("--reveal-delay", `${(index % 3) * 80}ms`);
        element.classList.add("reveal-item");
        observer.observe(element);
    });
}

trackVisit();
initBookingLinks();
initMotion();
initFaq();
initSmoothScroll();
initReveals();
