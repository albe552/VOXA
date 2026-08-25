// ============================================
// BOOKING CONFIGURATION
// Update this URL with your Cal.com booking link
// Leave empty to use email fallback
// ============================================
const BOOKING_URL = 'https://cal.com/voxa/voxa-intro'; // Cal.com booking URL
const FALLBACK_EMAIL = 'albert@voxa.dk';
const FALLBACK_SUBJECT = 'Book opstarts-møde';

// First-party analytics events flow through the site's own API so Voxa can query
// traffic and conversions without paying for a separate dashboard tool.
const TRACKING_ENABLED = true;
const ANALYTICS_ENDPOINT = '/api/analytics-collect';

function sendAnalyticsEvent(eventName, extra = {}) {
    if (!TRACKING_ENABLED) return;

    const payload = JSON.stringify({
        eventName,
        path: window.location.pathname || '/',
        referrer: document.referrer || '',
        timestamp: new Date().toISOString(),
        ...extra
    });

    if (navigator.sendBeacon) {
        navigator.sendBeacon(ANALYTICS_ENDPOINT, new Blob([payload], { type: 'application/json' }));
        return;
    }

    fetch(ANALYTICS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
        credentials: 'omit',
        cache: 'no-store'
    }).catch(() => {});
}

function trackVisit() {
    sendAnalyticsEvent('pageview');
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

function initAnalyticsClickTracking() {
    document.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
            const href = link.getAttribute('href') || '';

            if (href.includes(BOOKING_URL)) {
                sendAnalyticsEvent('booking_click');
                return;
            }

            if (href.startsWith('tel:')) {
                sendAnalyticsEvent('phone_click');
                return;
            }

            if (href.startsWith('mailto:')) {
                sendAnalyticsEvent('email_click');
            }
        });
    });
}

function initErrorTracking() {
    let hasSentJsError = false;
    let hasSentResourceError = false;

    window.addEventListener('error', (event) => {
        const target = event.target;
        const isResourceError = target && target !== window && (target.src || target.href);

        if (isResourceError) {
            if (hasSentResourceError) return;
            hasSentResourceError = true;
            sendAnalyticsEvent('resource_error', {
                targetTag: target.tagName || '',
                targetUrl: target.src || target.href || ''
            });
            return;
        }

        if (hasSentJsError) return;
        hasSentJsError = true;
        sendAnalyticsEvent('js_error', {
            message: event.message || 'Unknown script error',
            sourceFile: event.filename || '',
            line: event.lineno || 0,
            column: event.colno || 0
        });
    }, true);

    window.addEventListener('unhandledrejection', (event) => {
        if (hasSentJsError) return;
        hasSentJsError = true;
        const reason = event.reason;
        const message = typeof reason === 'string'
            ? reason
            : reason && reason.message
                ? reason.message
                : 'Unhandled promise rejection';

        sendAnalyticsEvent('js_error', {
            message,
            sourceFile: 'unhandledrejection'
        });
    });
}

function initPerformanceTracking() {
    if (!('PerformanceObserver' in window)) {
        return;
    }

    const sent = new Set();

    const sendSlowPage = (metric, value) => {
        const key = `${metric}:${value}`;
        if (sent.has(key)) return;
        sent.add(key);
        sendAnalyticsEvent('slow_page', { metric, value: Math.round(value) });
    };

    window.addEventListener('load', () => {
        setTimeout(() => {
            const navigation = performance.getEntriesByType('navigation')[0];
            if (!navigation) return;

            const loadTime = navigation.loadEventEnd > 0 ? navigation.loadEventEnd : navigation.duration;
            if (loadTime > 2500) {
                sendSlowPage('page_load_ms', loadTime);
            }
        }, 0);
    });

    try {
        const observer = new PerformanceObserver((list) => {
            list.getEntries().forEach((entry) => {
                if (entry.entryType === 'largest-contentful-paint' && entry.startTime > 2500) {
                    sendSlowPage('lcp_ms', entry.startTime);
                }
            });
        });

        observer.observe({ type: 'largest-contentful-paint', buffered: true });
    } catch (_error) {
        // Ignore browsers without the needed entry type support.
    }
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
initAnalyticsClickTracking();
initErrorTracking();
initPerformanceTracking();
initPremiumMotion();
