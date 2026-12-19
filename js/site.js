/* Shared by every page: the header, the phone menu, drawings that ink in, the form, the year. No dependencies. */
(() => {
  const head = document.querySelector('[data-head]');
  const menu = document.querySelector('[data-menu]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The header turns solid once the page has scrolled past the top.
  if (head) {
    const solid = () => head.classList.toggle('is-solid', scrollY > 24);
    solid();
    addEventListener('scroll', solid, { passive: true });
  }

  // Phone menu.
  if (head && menu) {
    const set = (open) => {
      head.classList.toggle('is-open', open);
      menu.setAttribute('aria-expanded', String(open));
      menu.textContent = open ? 'Close' : 'Menu';
      document.documentElement.style.overflow = open ? 'hidden' : '';
    };
    menu.addEventListener('click', () => set(!head.classList.contains('is-open')));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && head.classList.contains('is-open')) { set(false); menu.focus(); } });
    matchMedia('(min-width: 1021px)').addEventListener('change', (e) => { if (e.matches) set(false); });
  }

  // Mark the current page in the menu.
  const here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav a').forEach((a) => { if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page'); });

  // Drawings ink in from the bottom, as if drawn upward, when they come into view.
  const inks = document.querySelectorAll('.ink');
  if (reduce || !('IntersectionObserver' in window)) inks.forEach((el) => el.classList.add('is-in'));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    inks.forEach((el) => io.observe(el));
  }

  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  // Contact form: checks the fields and says plainly that nothing is sent yet.
  const form = document.querySelector('[data-form]');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let first = null;
      form.querySelectorAll('[required]').forEach((f) => {
        const err = f.closest('.field').querySelector('.err');
        const bad = !f.checkValidity();
        f.setAttribute('aria-invalid', String(bad));
        err.textContent = bad ? (f.validity.valueMissing ? 'Please fill this in.' : 'Please check this.') : '';
        if (bad && !first) first = f;
      });
      if (first) { first.focus(); return; }
      const done = form.querySelector('[data-done]');
      done.hidden = false;
      done.focus();
    });
  }
})();
