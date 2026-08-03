// ============================================
// BOOKING CONFIGURATION
// Update this URL with your Cal.com booking link
// Leave empty to use email fallback
// ============================================
const BOOKING_URL = 'https://cal.com/voxa/voxa-intro'; // Cal.com booking URL
const FALLBACK_EMAIL = 'albert@voxa.dk';
const FALLBACK_SUBJECT = 'Book opstarts-møde';

// Lightweight traffic tracking (CountAPI)
const TRACKING_ENABLED = true;
const TRACKING_NAMESPACE = 'voxa_dk';

function trackVisit() {
    if (!TRACKING_ENABLED) return;

    const endpoint = `https://api.countapi.xyz/hit/${TRACKING_NAMESPACE}/visits_total`;
    fetch(endpoint, { method: 'GET', mode: 'cors', cache: 'no-store' }).catch(() => {});
}

function initPremiumMotion() {
    document.body.classList.add('is-ready');

    const nav = document.querySelector('.nav');
    const hero = document.querySelector('.hero');
    const heroPanel = document.querySelector('.hero-panel');

    const updateScrollState = () => {
        const scrollY = window.scrollY || window.pageYOffset;

        if (nav) {
            nav.classList.toggle('is-scrolled', scrollY > 16);
        }

        document.documentElement.style.setProperty('--page-shift', `${Math.min(scrollY, 240)}px`);

        if (hero && heroPanel) {
            const rect = hero.getBoundingClientRect();
            const offset = Math.max(Math.min(rect.top * -0.08, 18), -6);
            document.documentElement.style.setProperty('--hero-panel-shift', `${offset.toFixed(2)}px`);
        }
    };

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });

    if (!window.matchMedia('(pointer: fine)').matches) {
        return;
    }

    const updatePointerGlow = (event) => {
        const x = (event.clientX / window.innerWidth) * 100;
        const y = (event.clientY / window.innerHeight) * 100;
        document.documentElement.style.setProperty('--pointer-x', `${x.toFixed(2)}%`);
        document.documentElement.style.setProperty('--pointer-y', `${y.toFixed(2)}%`);
    };

    window.addEventListener('mousemove', updatePointerGlow, { passive: true });
}

// Initialize booking links
function initBookingLinks() {
    const bookingButtons = document.querySelectorAll('[data-booking]');

    bookingButtons.forEach(btn => {
        if (BOOKING_URL) {
            btn.href = BOOKING_URL;
            btn.target = '_blank';
            btn.rel = 'noopener noreferrer';
        } else {
            // Fallback to email
            btn.href = `mailto:${FALLBACK_EMAIL}?subject=${encodeURIComponent(FALLBACK_SUBJECT)}`;
        }
    });
}

// FAQ Accordion
document.querySelectorAll('.faq-question').forEach(button => {
    button.addEventListener('click', () => {
        const faqItem = button.parentElement;
        const isActive = faqItem.classList.contains('active');
        
        // Close all items and reset aria-expanded
        document.querySelectorAll('.faq-item').forEach(item => {
            item.classList.remove('active');
            item.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
        });
        
        // Open clicked item if it wasn't active
        if (!isActive) {
            faqItem.classList.add('active');
            button.setAttribute('aria-expanded', 'true');
        }
    });
});

// Smooth scroll for in-page anchor links, but ignore placeholder "#"
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        if (!href || href === '#') {
            return;
        }

        const target = document.querySelector(href);
        if (!target) {
            return;
        }

        e.preventDefault();
        target.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    });
});

// Add animation on scroll (respect reduced motion preference)
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!prefersReducedMotion) {
    const observerOptions = {
        root: null,
        rootMargin: '0px 0px -8% 0px',
        threshold: 0.1
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
            }
        });
    }, observerOptions);

    // Observe elements for animation
    document.querySelectorAll('.bullet, .use-case, .step, .who-card, .trust-item, .credibility-item, .comparison-box, .kpi-item').forEach((el, index) => {
        const stagger = `${(index % 3) * 70}ms`;
        el.style.setProperty('--reveal-delay', stagger);
        el.classList.add('reveal-item');
        observer.observe(el);
    });
}

// Initialize tracking + booking links on page load
trackVisit();
initBookingLinks();
initPremiumMotion();
