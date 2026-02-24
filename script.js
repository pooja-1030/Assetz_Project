// =============================================
//  ASSETZ ZEN & SATO — INTERACTIVE SCRIPT
// =============================================
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Supabase Configuration
const supabaseUrl = 'https://tolegqlcwgwcjntiparg.supabase.co';
const supabaseKey = 'sb_publishable_T28ZM8grWMKahrYI_szuEA_fzYMOQIj';
const supabase = createClient(supabaseUrl, supabaseKey);

/* ── STICKY HEADER ── */
const header = document.getElementById('header');
window.addEventListener('scroll', () => {
  if (window.scrollY > 60) {
    header.classList.add('scrolled');
  } else {
    header.classList.remove('scrolled');
  }
}, { passive: true });

// ── DYNAMIC CONTENT FETCHING ──

async function loadDynamicContent() {
  try {
    // 1. Fetch Site Text
    const { data: contentData } = await supabase.from('site_content').select('*');
    if (contentData) {
      applySiteContent(contentData);
    }

    // 2. Fetch Pricing Tables
    const { data: pricingData } = await supabase.from('pricing_configs').select('*').order('created_at', { ascending: true });
    if (pricingData && pricingData.length > 0) {
      renderDynamicPricing(pricingData);
    }
  } catch (err) {
    console.error('Failed to load dynamic content:', err);
  }
}

function applySiteContent(data) {
  const contentMap = data.reduce((acc, item) => ({ ...acc, [item.key]: item.value }), {});

  // Hero
  if (contentMap.main_title) {
    const heroTitle = document.querySelector('.hero__title');
    if (heroTitle) heroTitle.innerHTML = contentMap.main_title.replace('Yelahanka', '<em>Yelahanka</em>');
  }
  if (contentMap.subtitle) {
    const heroSub = document.querySelector('.hero__subtitle');
    if (heroSub) heroSub.textContent = contentMap.subtitle;
  }
  if (contentMap.price_starting) {
    const pricePill = document.querySelector('.hero__pills .pill:first-child');
    if (pricePill) pricePill.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" />
      </svg>
      ${contentMap.price_starting}
    `;
  }

  // Footer/Contact
  if (contentMap.phone) {
    document.querySelectorAll('a[href^="tel:"]').forEach(link => {
      link.href = `tel:${contentMap.phone.replace(/\s/g, '')}`;
      link.textContent = contentMap.phone;
    });
  }
}

function renderDynamicPricing(configs) {
  const pricingCardsContainer = document.querySelector('.pricing__cards');
  if (!pricingCardsContainer) return;

  pricingCardsContainer.innerHTML = configs.map(c => `
    <div class="pricing__card ${c.is_featured ? 'pricing__card--silver' : ''}">
      <div class="pricing__type">${c.type}</div>
      <div class="pricing__sqft">${c.sqft}</div>
      <div class="pricing__amount">${c.price}</div>
      <div class="pricing__note">Construction Linked Plan</div>
      <a href="#contact" class="btn ${c.is_featured ? 'btn--silver' : 'btn--outline'} btn--sm" style="width:100%">Enquire</a>
    </div>
  `).join('');
}

// Initialize dynamic content
loadDynamicContent();

/* ── MOBILE NAV ── */
const hamburger = document.getElementById('hamburger');
const mobileNav = document.getElementById('mobileNav');
let navOpen = false;

hamburger.addEventListener('click', () => {
  navOpen = !navOpen;
  mobileNav.classList.toggle('open', navOpen);
  document.body.style.overflow = navOpen ? 'hidden' : '';
  // Animate hamburger spans
  const spans = hamburger.querySelectorAll('span');
  if (navOpen) {
    spans[0].style.transform = 'translateY(6.5px) rotate(45deg)';
    spans[1].style.opacity = '0';
    spans[2].style.transform = 'translateY(-6.5px) rotate(-45deg)';
  } else {
    spans[0].style.transform = '';
    spans[1].style.opacity = '';
    spans[2].style.transform = '';
  }
});

// Close mobile nav on link click
document.querySelectorAll('.mobile-nav__link, .mobile-nav .btn').forEach(link => {
  link.addEventListener('click', () => {
    navOpen = false;
    mobileNav.classList.remove('open');
    document.body.style.overflow = '';
    const spans = hamburger.querySelectorAll('span');
    spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
  });
});

/* ── SCROLL REVEAL ── */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

// Attach reveal to section children
const revealTargets = [
  '.highlight__card',
  '.config__card',
  '.pricing__card',
  '.pricing__hero',
  '.payment__step',
  '.amenity__cat',
  '.landmark',
  '.sustain__card',
  '.spec__item',
  '.dev__stat',
  '.visual-card',
  '.overview__lead',
  '.overview__meta',
  '.developer__text',
  '.contact__info',
  '.contact__form-wrap',
  '.section__header',
  '.section__title',
  '.section__body'
];

document.querySelectorAll(revealTargets.join(',')).forEach((el, i) => {
  el.classList.add('reveal');
  el.style.transitionDelay = `${(i % 4) * 0.08}s`;
  revealObserver.observe(el);
});

/* ── TOAST ── */
function showToast(message) {
  const toast = document.getElementById('toast');
  if (message) {
    toast.childNodes[toast.childNodes.length - 1].textContent = ' ' + message;
  }
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 4000);
}

/* ── FORM HANDLING ── */
async function handleFormSubmit(form, source = 'General Enquiry') {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    btn.textContent = 'Sending...';
    btn.disabled = true;

    const formData = new FormData(form);
    const data = {
      name: formData.get('name'),
      phone: formData.get('phone'),
      email: formData.get('email') || '',
      interest: formData.get('type') || '',
      message: formData.get('message') || '',
      source: source,
      created_at: new Date().toISOString()
    };

    try {
      const { error } = await supabase
        .from('enquiries')
        .insert([data]);

      if (error) throw error;

      btn.textContent = '✓ Submitted!';
      btn.style.background = '#2a7a4c';
      btn.style.color = 'white';
      showToast('Thank you! We\'ll get back to you shortly.');

      setTimeout(() => {
        btn.textContent = originalText;
        btn.style.background = '';
        btn.style.color = '';
        btn.disabled = false;
        form.reset();
      }, 3000);
    } catch (err) {
      console.error('Supabase Error:', err);
      showToast('Something went wrong. Please try again.');
      btn.textContent = 'Error!';
      setTimeout(() => {
        btn.textContent = originalText;
        btn.disabled = false;
      }, 2000);
    }
  });
}

handleFormSubmit(document.getElementById('heroForm'), 'Hero Section');
handleFormSubmit(document.getElementById('mainForm'), 'Contact Page');

/* ── SMOOTH SCROLL FOR ALL ANCHOR LINKS ── */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      e.preventDefault();
      const headerHeight = header.offsetHeight;
      const top = target.getBoundingClientRect().top + window.scrollY - headerHeight - 12;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  });
});

/* ── ACTIVE NAV HIGHLIGHTING ── */
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.header__nav a');

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const id = entry.target.getAttribute('id');
      navLinks.forEach(link => {
        link.style.color = link.getAttribute('href') === `#${id}`
          ? 'var(--platinum)'
          : '';
      });
    }
  });
}, { threshold: 0.4 });

sections.forEach(s => sectionObserver.observe(s));

/* ── HERO SLIDER ── */
const slides = document.querySelectorAll('.hero__slide');
let currentSlide = 0;

function nextSlide() {
  if (!slides.length) return;
  slides[currentSlide].classList.remove('active');
  currentSlide = (currentSlide + 1) % slides.length;
  slides[currentSlide].classList.add('active');
}

if (slides.length > 1) {
  setInterval(nextSlide, 5000);
}

/* ── PARALLAX HERO EFFECT (subtle) ── */
const heroContent = document.querySelector('.hero__content');
const heroForm = document.querySelector('.hero__form-panel');

window.addEventListener('scroll', () => {
  const scrolled = window.scrollY;
  if (scrolled < window.innerHeight && heroContent) {
    heroContent.style.transform = `translateY(${scrolled * 0.08}px)`;
  }
}, { passive: true });

/* ── NUMBER COUNTER ANIMATION ── */
function animateCount(el, target, duration = 1600, prefix = '', suffix = '') {
  const start = 0;
  const startTime = performance.now();
  const isFloat = target % 1 !== 0;

  const update = (currentTime) => {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    const current = Math.floor(eased * target);
    el.textContent = prefix + (isFloat ? current.toFixed(0) : current.toLocaleString('en-IN')) + suffix;
    if (progress < 1) requestAnimationFrame(update);
    else el.textContent = prefix + target.toLocaleString('en-IN') + suffix;
  };
  requestAnimationFrame(update);
}

// Observe developer stats for counter animation
const devNums = document.querySelectorAll('.dev__num');
const devObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const el = entry.target;
      const text = el.textContent.trim();
      if (text === '41+') animateCount(el, 41, 1200, '', '+');
      else if (text === '43M+') { el.textContent = '43M+'; }
      else if (text === '21,000+') animateCount(el, 21000, 1600, '', '+');
      devObserver.unobserve(el);
    }
  });
}, { threshold: 0.5 });

devNums.forEach(el => devObserver.observe(el));

/* ── MASTER PLAN MODAL LOGIC ── */
const masterPlanModal = document.getElementById('masterPlanModal');
const unlockPlanBtn = document.getElementById('unlockPlanBtn');
const unlockOverlay = document.getElementById('unlockOverlay');
const closeModalBtn = document.getElementById('closeModal');
const masterPlanImage = document.getElementById('masterPlanImage');
const masterPlanForm = document.getElementById('masterPlanForm');

const openMPModal = () => {
  masterPlanModal.classList.add('is-open');
  document.body.style.overflow = 'hidden';
};

const closeMPModal = () => {
  masterPlanModal.classList.remove('is-open');
  // Only restore overflow if mobile nav is also closed
  if (!document.getElementById('mobileNav').classList.contains('open')) {
    document.body.style.overflow = '';
  }
};

if (unlockPlanBtn) unlockPlanBtn.addEventListener('click', openMPModal);
if (unlockOverlay) unlockOverlay.addEventListener('click', (e) => {
  if (e.target.closest('#unlockPlanBtn')) return;
  openMPModal();
});

// Hook "Get Floor Plan" buttons to lead modal
document.querySelectorAll('.config__cta--lead').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    openMPModal();
  });
});

if (closeModalBtn) closeModalBtn.addEventListener('click', closeMPModal);

// Close on outside click
window.addEventListener('click', (e) => {
  if (e.target === masterPlanModal) closeMPModal();
});

if (masterPlanForm) {
  masterPlanForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = masterPlanForm.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    btn.textContent = 'Unlocking...';
    btn.disabled = true;

    const formData = new FormData(masterPlanForm);
    const data = {
      name: formData.get('name'),
      phone: formData.get('phone'),
      email: formData.get('email'),
      interest: formData.get('type'),
      source: 'Master Plan Unlock',
      created_at: new Date().toISOString()
    };

    try {
      const { error } = await supabase
        .from('enquiries')
        .insert([data]);

      if (error) throw error;

      btn.textContent = '✓ Unlocked!';
      btn.style.background = '#2a7a4c';
      btn.style.color = 'white';

      showToast('Master Plan Unlocked! Scroll to view.');

      setTimeout(() => {
        closeMPModal();
        if (masterPlanImage) masterPlanImage.classList.remove('is-blurred');
        if (unlockOverlay) unlockOverlay.style.display = 'none';

        setTimeout(() => {
          btn.textContent = originalText;
          btn.style.background = '';
          btn.style.color = '';
          btn.disabled = false;
          masterPlanForm.reset();
        }, 1000);
      }, 800);
    } catch (err) {
      console.error('Supabase Error:', err);
      showToast('Submission failed. Please try again.');
      btn.textContent = originalText;
      btn.disabled = false;
    }
  });
}

/* ── AMENITIES GALLERY LIGHTBOX ── */
const lightboxModal = document.getElementById('lightboxModal');
const lightboxImage = document.getElementById('lightboxImage');
const lightboxTitle = document.getElementById('lightboxTitle');
const lightboxDesc = document.getElementById('lightboxDesc');
const closeLightboxBtn = document.getElementById('closeLightbox');
const galleryItems = document.querySelectorAll('.gallery__item');

const openLightbox = (item) => {
  const imgSrc = item.querySelector('img').src;
  const title = item.getAttribute('data-amenity');
  const desc = item.getAttribute('data-desc');

  lightboxImage.src = imgSrc;
  lightboxTitle.textContent = title;
  lightboxDesc.textContent = desc;

  lightboxModal.classList.add('is-open');
  document.body.style.overflow = 'hidden';
};

const closeLightbox = () => {
  lightboxModal.classList.remove('is-open');
  // Only restore overflow if other modals/nav are closed
  const isNavOpen = document.getElementById('mobileNav').classList.contains('open');
  const isMPModalOpen = document.getElementById('masterPlanModal').classList.contains('is-open');

  if (!isNavOpen && !isMPModalOpen) {
    document.body.style.overflow = '';
  }
};

galleryItems.forEach(item => {
  item.addEventListener('click', () => openLightbox(item));
});

if (closeLightboxBtn) closeLightboxBtn.addEventListener('click', closeLightbox);

/* ── MAP MODAL LOGIC ── */
const mapModal = document.getElementById('mapModal');
const mapUnlockBtn = document.getElementById('mapUnlockBtn');
const closeMapModalBtn = document.getElementById('closeMapModal');
const mapForm = document.getElementById('mapForm');

const openMapModal = () => {
  mapModal.classList.add('is-open');
  document.body.style.overflow = 'hidden';
};

const closeMapModal = () => {
  mapModal.classList.remove('is-open');
  if (!document.getElementById('mobileNav').classList.contains('open') &&
    !document.getElementById('masterPlanModal').classList.contains('is-open')) {
    document.body.style.overflow = '';
  }
};

if (mapUnlockBtn) mapUnlockBtn.addEventListener('click', openMapModal);
if (closeMapModalBtn) closeMapModalBtn.addEventListener('click', closeMapModal);

if (mapForm) {
  mapForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = mapForm.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    btn.textContent = 'Verifying...';
    btn.disabled = true;

    const formData = new FormData(mapForm);
    const data = {
      name: formData.get('name'),
      phone: formData.get('phone'),
      email: formData.get('email'),
      source: 'Map Unlock',
      created_at: new Date().toISOString()
    };

    try {
      const { error } = await supabase
        .from('enquiries')
        .insert([data]);

      if (error) throw error;

      btn.textContent = '✓ Verified!';
      btn.style.background = '#2a7a4c';

      showToast('Opening high-resolution map...');

      setTimeout(() => {
        closeMapModal();
        window.open('https://maps.google.com/?q=Bagalur+Main+Road+Yelahanka+Bangalore', '_blank');

        setTimeout(() => {
          btn.textContent = originalText;
          btn.style.background = '';
          btn.disabled = false;
          mapForm.reset();
        }, 1000);
      }, 800);
    } catch (err) {
      console.error('Supabase Error:', err);
      showToast('Verification failed. Please try again.');
      btn.textContent = originalText;
      btn.disabled = false;
    }
  });
}


// Global Modal Handlers (Extended)
window.addEventListener('click', (e) => {
  if (e.target === masterPlanModal) closeMPModal();
  if (e.target === mapModal) closeMapModal();
  if (e.target === lightboxModal) closeLightbox();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (typeof closeMPModal === 'function') closeMPModal();
    if (typeof closeMapModal === 'function') closeMapModal();
    if (typeof closeLightbox === 'function') closeLightbox();
  }
});

console.log('%cAssetz Zen & Sato — Luxury Living Awaits', 'color:#E5E4E2;font-size:14px;font-family:Georgia,serif;');
