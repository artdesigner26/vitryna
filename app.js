/* Вітрина · концепт-лендинг. Чистий JavaScript, без бібліотек. */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasIO = 'IntersectionObserver' in window;

  /* Один раз викликає fn, коли елемент з'являється на екрані */
  const onView = (els, fn, opts) => {
    if (!hasIO) { els.forEach(fn); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        fn(entry.target);
      });
    }, opts);
    els.forEach((el) => io.observe(el));
  };

  /* ---------- Шапка: фон після прокрутки та мобільне меню ---------- */
  const nav = $('#nav');
  const burger = $('#burger');
  const menu = $('#menu');

  const onScroll = () => nav.classList.toggle('is-stuck', window.scrollY > 8);
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
  };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); burger.focus(); }
  });
  matchMedia('(min-width: 961px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* ---------- Поява блоків під час прокрутки ---------- */
  const reveals = $$('.reveal');
  if (reduce) {
    reveals.forEach((el) => el.classList.add('is-in'));
  } else {
    const seen = new Map();
    reveals.forEach((el) => {
      const n = seen.get(el.parentElement) || 0;
      el.style.setProperty('--d', `${(n % 3) * 90}ms`);
      seen.set(el.parentElement, n + 1);
    });
    onView(reveals, (el) => el.classList.add('is-in'), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  }

  /* ---------- Лічильники в цифрах ---------- */
  const countUp = (el) => {
    const end = Number(el.dataset.count);
    const pre = el.dataset.prefix || '';
    const suf = el.dataset.suffix || '';
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / 1300);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + Math.round(end * eased) + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (!reduce && hasIO) onView($$('[data-count]'), countUp, { threshold: 0.6 });

  /* ---------- Ціни: місяць / рік ---------- */
  const toggle = $('.toggle');
  if (toggle) {
    toggle.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-period]');
      if (!btn || btn.classList.contains('is-on')) return;
      $$('button', toggle).forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
      });
      $$('[data-month]').forEach((price) => {
        price.textContent = price.dataset[btn.dataset.period];
        if (!reduce) {
          price.animate(
            [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
            { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' }
          );
        }
      });
    });
  }

  /* ---------- Макет вітрини: товари міняються місцями ---------- */
  const grid = $('#grid');
  if (grid && !reduce) {
    const shuffle = () => {
      if (document.hidden) return;
      const visible = [...grid.children].filter((t) => t.offsetParent !== null);
      if (visible.length < 2) return;
      const a = visible[Math.floor(Math.random() * visible.length)];
      let b = a;
      while (b === a) b = visible[Math.floor(Math.random() * visible.length)];

      const all = [...grid.children];
      const first = new Map([a, b].map((t) => [t, t.getBoundingClientRect()]));
      const ia = all.indexOf(a);
      const ib = all.indexOf(b);
      [all[ia], all[ib]] = [all[ib], all[ia]];
      all.forEach((t) => grid.appendChild(t));

      [a, b].forEach((t) => {
        const from = first.get(t);
        const to = t.getBoundingClientRect();
        t.classList.add('is-moving');
        t.animate(
          [
            { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(1.04)` },
            { transform: 'none' }
          ],
          { duration: 900, easing: 'cubic-bezier(.3,.9,.3,1)' }
        ).onfinish = () => t.classList.remove('is-moving');
      });
    };

    let timer = 0;
    const run = (on) => {
      clearInterval(timer);
      if (on) timer = setInterval(shuffle, 3200);
    };
    if (hasIO) new IntersectionObserver(([entry]) => run(entry.isIntersecting), { threshold: 0.2 }).observe(grid);
    else run(true);
  }

  /* ---------- Легкий паралакс плаваючих карток ---------- */
  const stage = $('#stage');
  if (stage && fine && !reduce) {
    const floats = $$('.float', stage);
    const hero = stage.closest('.hero');
    hero.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      floats.forEach((f) => {
        const depth = Number(f.dataset.depth) || 0;
        f.style.setProperty('--px', `${(x * depth).toFixed(1)}px`);
        f.style.setProperty('--py', `${(y * depth).toFixed(1)}px`);
      });
    });
    hero.addEventListener('pointerleave', () => {
      floats.forEach((f) => { f.style.removeProperty('--px'); f.style.removeProperty('--py'); });
    });
  }

  /* ---------- Підсвітка картки слідом за курсором ---------- */
  if (fine) {
    $$('.card, .plan').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  /* ---------- Форма (демо: нічого не надсилається) ---------- */
  const form = $('#form');
  const email = $('#email');
  const msg = $('#msg');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok = email.value.trim() !== '' && email.checkValidity();
      msg.className = `cta__msg ${ok ? 'is-ok' : 'is-error'}`;
      msg.textContent = ok
        ? 'Готово! Це демо-сторінка, тому лист не надсилається.'
        : 'Вкажіть пошту у форматі name@shop.ua';
      if (ok) {
        email.removeAttribute('aria-invalid');
        form.reset();
      } else {
        email.setAttribute('aria-invalid', 'true');
        email.focus();
      }
    });
    email.addEventListener('input', () => {
      if (email.getAttribute('aria-invalid') !== 'true') return;
      email.removeAttribute('aria-invalid');
      msg.className = 'cta__msg';
      msg.textContent = '';
    });
  }
})();
