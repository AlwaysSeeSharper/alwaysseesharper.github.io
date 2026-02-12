/* ========================================================
   OBSIDIAN & AMBER — JavaScript
   Scroll reveals, navigation, cursor glow, interactions
   ======================================================== */

(function () {
  'use strict';

  // ── DOM Elements ──
  const nav = document.getElementById('nav');
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');
  const navLinkEls = document.querySelectorAll('.nav__link');
  const cursorGlow = document.querySelector('.cursor-glow');
  const sections = document.querySelectorAll('.section');

  // ── Cursor Glow ──
  let mouseX = 0, mouseY = 0;
  let glowX = 0, glowY = 0;

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  function animateCursor() {
    glowX += (mouseX - glowX) * 0.08;
    glowY += (mouseY - glowY) * 0.08;
    if (cursorGlow) {
      cursorGlow.style.transform = `translate(${glowX - 300}px, ${glowY - 300}px)`;
    }
    requestAnimationFrame(animateCursor);
  }
  animateCursor();

  // ── Nav Scroll Effect ──
  let lastScroll = 0;
  function onScroll() {
    const scrollY = window.scrollY;

    // Scrolled state
    if (scrollY > 50) {
      nav.classList.add('nav--scrolled');
    } else {
      nav.classList.remove('nav--scrolled');
    }

    lastScroll = scrollY;
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  // ── Active Nav Link on Scroll ──
  const sectionObserverOptions = {
    root: null,
    rootMargin: '-20% 0px -60% 0px',
    threshold: 0,
  };

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        navLinkEls.forEach((link) => {
          link.classList.toggle('active', link.dataset.section === id);
        });
      }
    });
  }, sectionObserverOptions);

  sections.forEach((section) => sectionObserver.observe(section));

  // ── Reveal on Scroll ──
  const revealElements = document.querySelectorAll('.reveal');

  const revealObserverOptions = {
    root: null,
    rootMargin: '0px 0px -60px 0px',
    threshold: 0.1,
  };

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, revealObserverOptions);

  revealElements.forEach((el) => revealObserver.observe(el));

  // ── Mobile Nav Toggle ──
  if (navToggle) {
    navToggle.addEventListener('click', () => {
      navToggle.classList.toggle('active');
      navLinks.classList.toggle('open');
    });
  }

  // Close mobile nav on link click
  navLinkEls.forEach((link) => {
    link.addEventListener('click', () => {
      navToggle.classList.remove('active');
      navLinks.classList.remove('open');
    });
  });

  // ── Smooth Scroll for Nav Links ──
  navLinkEls.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = link.getAttribute('href').slice(1);
      const target = document.getElementById(targetId);
      if (target) {
        const offsetTop = target.offsetTop - parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-height'));
        window.scrollTo({
          top: offsetTop,
          behavior: 'smooth',
        });
      }
    });
  });

  // ── Skill Pill Stagger Animation ──
  const skillGroups = document.querySelectorAll('.skill-group');
  const skillObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const pills = entry.target.querySelectorAll('.skill-pill');
          pills.forEach((pill, i) => {
            pill.style.transitionDelay = `${i * 0.05}s`;
            pill.classList.add('visible');
          });
          skillObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.2 }
  );
  skillGroups.forEach((group) => skillObserver.observe(group));

  // ── Parallax effect on hero shapes ──
  const heroShapes = document.querySelector('.hero__bg-shapes');
  if (heroShapes) {
    window.addEventListener('scroll', () => {
      const scrollY = window.scrollY;
      if (scrollY < window.innerHeight) {
        heroShapes.style.transform = `translateY(${scrollY * 0.3}px)`;
      }
    }, { passive: true });
  }

  // ── Tilt effect on project cards ──
  const projectCards = document.querySelectorAll('.project-card');
  projectCards.forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -4;
      const rotateY = ((x - centerX) / centerX) * 4;
      card.style.transform = `translateY(-6px) perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });

  // ── Page Load ──
  document.body.classList.add('loading');
  window.addEventListener('load', () => {
    // Small delay for dramatic effect
    setTimeout(() => {
      document.body.classList.remove('loading');
      // Trigger hero reveals
      const heroReveals = document.querySelectorAll('.hero .reveal');
      heroReveals.forEach((el) => {
        el.classList.add('visible');
      });
    }, 200);
  });

  // ── Typing effect for greeting ──
  const greeting = document.querySelector('.hero__greeting');
  if (greeting) {
    const text = greeting.textContent;
    greeting.textContent = '';
    greeting.style.opacity = '1';
    greeting.style.transform = 'translateY(0)';

    function typeWriter(el, txt, i) {
      if (i < txt.length) {
        el.textContent += txt.charAt(i);
        setTimeout(() => typeWriter(el, txt, i + 1), 80);
      }
    }

    // Start typing after hero reveals
    setTimeout(() => {
      typeWriter(greeting, text, 0);
    }, 800);
  }

  // ── Add visible class to skill pills initially hidden ──
  const style = document.createElement('style');
  style.textContent = `
    .skill-pill {
      opacity: 0;
      transform: translateY(15px);
      transition: opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1),
                  transform 0.5s cubic-bezier(0.16, 1, 0.3, 1),
                  color 0.35s cubic-bezier(0.16, 1, 0.3, 1),
                  border-color 0.35s cubic-bezier(0.16, 1, 0.3, 1),
                  box-shadow 0.35s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .skill-pill.visible {
      opacity: 1;
      transform: translateY(0);
    }
  `;
  document.head.appendChild(style);

  // ════════════════════════════════════════════════════════════════
  //  BLOG — Load posts from /posts/index.json & render markdown
  // ════════════════════════════════════════════════════════════════

  const blogGrid = document.getElementById('blogGrid');
  const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];

  // ── Fetch & Render Blog Posts ──
  async function loadBlogPosts() {
    try {
      const response = await fetch('posts/index.json');
      if (!response.ok) throw new Error('Could not load posts index');
      const posts = await response.json();

      if (!Array.isArray(posts) || posts.length === 0) {
        blogGrid.innerHTML = '<p class="blog__empty">No posts yet. Check back soon.</p>';
        return;
      }

      // Sort by date descending
      posts.sort((a, b) => new Date(b.date) - new Date(a.date));

      blogGrid.innerHTML = '';
      posts.forEach((post, index) => {
        const d = new Date(post.date + 'T00:00:00');
        const day = d.getDate();
        const month = MONTHS[d.getMonth()];
        const delay = index > 0 ? ' reveal--delay-' + Math.min(index, 3) : '';

        const card = document.createElement('article');
        card.className = 'blog-card reveal' + delay;
        card.setAttribute('data-slug', post.slug);
        card.innerHTML = `
          <div class="blog-card__date">
            <span class="blog-card__day">${day}</span>
            <span class="blog-card__month">${month}</span>
          </div>
          <div class="blog-card__content">
            <span class="blog-card__category">${escapeHtml(post.category)}</span>
            <h3 class="blog-card__title">${escapeHtml(post.title)}</h3>
            <p class="blog-card__excerpt">${escapeHtml(post.excerpt)}</p>
            <span class="blog-card__read-more">Read More &rarr;</span>
          </div>
        `;

        card.addEventListener('click', () => {
          window.open('post.html?slug=' + encodeURIComponent(post.slug), '_blank');
        });
        blogGrid.appendChild(card);

        // Observe for reveal animation
        revealObserver.observe(card);
      });
    } catch (err) {
      blogGrid.innerHTML = '<p class="blog__empty">Unable to load posts.</p>';
    }
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ── Initialize Blog ──
  loadBlogPosts();

})();
