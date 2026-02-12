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
  const postViewer = document.getElementById('postViewer');
  const postViewerBackdrop = document.getElementById('postViewerBackdrop');
  const postViewerClose = document.getElementById('postViewerClose');
  const postViewerContent = document.getElementById('postViewerContent');

  const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];

  // ── Lightweight Markdown → HTML parser ──
  function markdownToHtml(md) {
    let html = md;

    // Fenced code blocks (```lang ... ```)
    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, function (_, lang, code) {
      const escaped = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return '<pre><code class="lang-' + (lang || 'text') + '">' + escaped.trimEnd() + '</code></pre>';
    });

    // Split into lines for block-level processing
    const lines = html.split('\n');
    const out = [];
    let inList = false;
    let listType = '';
    let i = 0;

    while (i < lines.length) {
      let line = lines[i];

      // Skip lines inside <pre> blocks (already processed)
      if (line.includes('<pre>')) {
        // Collect until </pre>
        let block = line;
        while (!block.includes('</pre>') && i < lines.length - 1) {
          i++;
          block += '\n' + lines[i];
        }
        if (inList) { out.push(listType === 'ul' ? '</ul>' : '</ol>'); inList = false; }
        out.push(block);
        i++;
        continue;
      }

      // Headings
      const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
      if (headingMatch) {
        if (inList) { out.push(listType === 'ul' ? '</ul>' : '</ol>'); inList = false; }
        const level = headingMatch[1].length;
        out.push('<h' + level + '>' + inlineFormat(headingMatch[2]) + '</h' + level + '>');
        i++;
        continue;
      }

      // Horizontal rule
      if (/^(---|\.\.\.\.|\*\*\*)\s*$/.test(line.trim())) {
        if (inList) { out.push(listType === 'ul' ? '</ul>' : '</ol>'); inList = false; }
        out.push('<hr>');
        i++;
        continue;
      }

      // Blockquote
      if (line.match(/^>\s?/)) {
        if (inList) { out.push(listType === 'ul' ? '</ul>' : '</ol>'); inList = false; }
        const quoteLines = [];
        while (i < lines.length && lines[i].match(/^>\s?/)) {
          quoteLines.push(lines[i].replace(/^>\s?/, ''));
          i++;
        }
        out.push('<blockquote><p>' + inlineFormat(quoteLines.join(' ')) + '</p></blockquote>');
        continue;
      }

      // Unordered list
      const ulMatch = line.match(/^(\s*)[-*+]\s+(.*)$/);
      if (ulMatch) {
        if (!inList || listType !== 'ul') {
          if (inList) out.push(listType === 'ul' ? '</ul>' : '</ol>');
          out.push('<ul>');
          inList = true;
          listType = 'ul';
        }
        out.push('<li>' + inlineFormat(ulMatch[2]) + '</li>');
        i++;
        continue;
      }

      // Ordered list
      const olMatch = line.match(/^(\s*)\d+\.\s+(.*)$/);
      if (olMatch) {
        if (!inList || listType !== 'ol') {
          if (inList) out.push(listType === 'ul' ? '</ul>' : '</ol>');
          out.push('<ol>');
          inList = true;
          listType = 'ol';
        }
        out.push('<li>' + inlineFormat(olMatch[2]) + '</li>');
        i++;
        continue;
      }

      // Close list if we hit a non-list line
      if (inList && line.trim() === '') {
        out.push(listType === 'ul' ? '</ul>' : '</ol>');
        inList = false;
      }

      // Paragraph (non-empty, non-block line)
      if (line.trim() !== '') {
        if (inList) { out.push(listType === 'ul' ? '</ul>' : '</ol>'); inList = false; }
        // Collect consecutive paragraph lines
        const pLines = [];
        while (i < lines.length && lines[i].trim() !== '' && !lines[i].match(/^#{1,6}\s/) && !lines[i].match(/^[-*+]\s/) && !lines[i].match(/^\d+\.\s/) && !lines[i].match(/^>/) && !lines[i].includes('<pre>') && !lines[i].match(/^(---|\*\*\*)\s*$/)) {
          pLines.push(lines[i]);
          i++;
        }
        out.push('<p>' + inlineFormat(pLines.join(' ')) + '</p>');
        continue;
      }

      i++;
    }

    if (inList) out.push(listType === 'ul' ? '</ul>' : '</ol>');
    return out.join('\n');
  }

  function inlineFormat(text) {
    // Inline code (must come before bold/italic to avoid conflicts)
    text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
    // Bold + italic
    text = text.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
    // Bold
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    // Italic
    text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');
    // Links
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    // Line breaks (two trailing spaces)
    text = text.replace(/  $/, '<br>');
    return text;
  }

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

        card.addEventListener('click', () => openPost(post.slug));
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

  // ── Open / Close Post Viewer ──
  async function openPost(slug) {
    try {
      const response = await fetch('posts/' + encodeURIComponent(slug) + '.md');
      if (!response.ok) throw new Error('Post not found');
      const md = await response.text();
      postViewerContent.innerHTML = markdownToHtml(md);
      postViewer.classList.add('open');
      document.body.classList.add('post-open');
    } catch (_) {
      postViewerContent.innerHTML = '<p class="blog__empty">Could not load this post.</p>';
      postViewer.classList.add('open');
      document.body.classList.add('post-open');
    }
  }

  function closePost() {
    postViewer.classList.remove('open');
    document.body.classList.remove('post-open');
    setTimeout(() => { postViewerContent.innerHTML = ''; }, 500);
  }

  if (postViewerClose) postViewerClose.addEventListener('click', closePost);
  if (postViewerBackdrop) postViewerBackdrop.addEventListener('click', closePost);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && postViewer.classList.contains('open')) closePost();
  });

  // ── Initialize Blog ──
  loadBlogPosts();

})();
