(() => {
  const nav = document.querySelector('nav');
  const menu = document.getElementById('toggle');
  const links = Array.from(document.querySelectorAll('#mainmenu a'));
  const sections = links.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  const topLink = document.querySelector('.top');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const closeMenu = () => menu.setAttribute('aria-expanded', 'false');
  menu.hidden = false;
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) closeMenu();
  });
  nav.addEventListener('focusout', event => {
    if (event.relatedTarget && !nav.contains(event.relatedTarget)) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });

  function highlight() {
    nav.classList.toggle('compact', scrollY > 200);
    topLink.hidden = scrollY < 320;
    let current = 0;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= 110) current = index;
    });
    if (!links[current].hasAttribute('aria-current')) {
      links.forEach(a => a.removeAttribute('aria-current'));
      links[current].setAttribute('aria-current', 'location');
    }
  }
  window.addEventListener('scroll', highlight, { passive: true });
  highlight();

  if ('IntersectionObserver' in window && !motion.matches) {
    const entrance = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('enter');
        entrance.unobserve(entry.target);
      }
    });
    document.querySelectorAll('.card, .sleep > div, .invitation').forEach(el => entrance.observe(el));
  }

  // Native scrolling keeps the gallery usable without JavaScript.
  const gallery = document.querySelector('.gallery');
  const slides = gallery.querySelector('.slides');
  const controls = gallery.querySelector('.controls');
  const dots = gallery.querySelector('.dots');
  const play = document.getElementById('play');
  let paused = motion.matches;
  let timer;
  let visible = !('IntersectionObserver' in window);
  let last = 0;
  const step = () => Math.max(1, slides.clientWidth) / (slides.children.length - last);
  let index = 0;

  function go(i) {
    slides.scrollTo({ left: (i < 0 ? last : i > last ? 0 : i) * step() });
  }
  function update() {
    index = Math.min(last, Math.max(0, Math.round(slides.scrollLeft / step())));
    Array.from(dots.children).forEach((dot, i) => {
      if (i === index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }
  function measure() {
    // During the first WebKit layout, reported pixel widths can still be zero.
    const count = parseInt(getComputedStyle(slides).getPropertyValue('--count'), 10) || 1;
    last = Math.max(0, slides.children.length - count);
    if (dots.childElementCount !== last + 1) {
      dots.replaceChildren();
      for (let i = 0; i <= last; i++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('aria-label', 'Mostra da ' + slides.children[i].querySelector('img').alt);
        dot.addEventListener('click', () => go(i));
        dots.append(dot);
      }
    }
    update();
  }
  function schedule() {
    clearInterval(timer);
    play.textContent = paused ? '▶' : 'Ⅱ';
    play.setAttribute('aria-label', paused ? 'Avvia scorrimento automatico' : 'Pausa scorrimento automatico');
    if (visible && !paused && !document.hidden) timer = setInterval(() => go(index + 1), 4000);
  }
  function pause() {
    paused = true;
    schedule();
  }
  play.addEventListener('click', () => {
    paused = !paused;
    schedule();
  });
  document.getElementById('prev').addEventListener('click', () => go(index - 1));
  document.getElementById('next').addEventListener('click', () => go(index + 1));
  slides.addEventListener('scroll', update, { passive: true });
  gallery.addEventListener('focusin', event => { if (event.target !== play) pause(); });
  gallery.addEventListener('pointerdown', event => { if (event.target !== play) pause(); });
  gallery.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    pause();
    go(index + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }).observe(gallery);
  }
  motion.addEventListener('change', pause);
  document.addEventListener('visibilitychange', schedule);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(slides);
  else window.addEventListener('resize', measure);
  measure();
  schedule();
  controls.hidden = false;
})();

(() => {
  const url = 'https://imeditazione.com/';
  const title = 'iMeditazione – Meditazioni guidate in italiano';
  const text = 'Meditazioni guidate in italiano, per iPhone e Android. Gratis, offline e senza registrazione.';
  let busy = false;
  document.querySelectorAll('.page-share').forEach(share => {
    const button = share.querySelector('[data-page-share]');
    const status = share.querySelector('[role="status"]');
    const link = share.querySelector('input');
    let clearStatus;
    share.hidden = false;
    link.value = url;
    link.addEventListener('blur', () => { link.hidden = true; });
    link.addEventListener('keydown', event => {
      if (event.key === 'Escape') button.focus();
    });
    button.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      clearTimeout(clearStatus);
      status.textContent = '';
      link.hidden = true;
      try {
        if (navigator.share) {
          try {
            await navigator.share({ title, text, url });
            return;
          } catch (error) {
            if (error?.name === 'AbortError') return;
          }
        }
        try {
          await navigator.clipboard.writeText(url);
          status.textContent = 'Copiato';
          clearStatus = setTimeout(() => { status.textContent = ''; }, 2000);
        } catch {
          link.hidden = false;
          link.focus();
          link.select();
        }
      } finally {
        setTimeout(() => { busy = false; }, 500);
      }
    });
  });
})();
