// ヘッダー・スマホメニュー・スクロールの出現・下部固定のボタン・実績画像のずれ
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ヘッダー：少しスクロールしたら半透明の地
  const header = document.querySelector('.site-header');
  const top = document.querySelector('.hero');
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
    if (top) header.classList.toggle('on-hero', window.scrollY < top.offsetHeight - header.offsetHeight); // 青い画面の上では白い文字
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // スマホメニュー
  const btn = document.querySelector('.menu-btn');
  const drawer = document.getElementById('drawer');
  if (btn && drawer) {
    const setOpen = (open) => {
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
      drawer.classList.toggle('is-open', open);
      drawer.toggleAttribute('inert', !open);
      document.body.classList.toggle('is-locked', open);
      if (open) drawer.querySelector('a')?.focus();
    };
    setOpen(false);
    btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setOpen(false); btn.focus(); }
    });
    drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
    window.matchMedia('(min-width: 1024px)').addEventListener('change', (m) => m.matches && setOpen(false));
  }

  // スクロールで要素がふわっと浮かぶ
  const items = document.querySelectorAll('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    items.forEach((el) => io.observe(el));
  }

  // スマホ：ファーストビューを過ぎたら、下に相談・資料請求のボタンを出す（お問い合わせの帯では隠す）
  const bar = document.querySelector('.sp-cta');
  const hero = document.querySelector('.hero');
  const contact = document.getElementById('contact');
  if (bar && hero) {
    let pastHero = false, atContact = false;
    const update = () => {
      const show = pastHero && !atContact;
      bar.classList.toggle('is-shown', show);
      bar.toggleAttribute('inert', !show);
    };
    new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; update(); }).observe(hero);
    if (contact) new IntersectionObserver(([e]) => { atContact = e.isIntersecting; update(); }).observe(contact);
  }

  // 実績の画像：スクロールに合わせて 40px 以内でずらす
  const shifts = [...document.querySelectorAll('[data-shift]')];
  if (!reduce && shifts.length) {
    let ticking = false;
    const apply = () => {
      const vh = window.innerHeight;
      shifts.forEach((el) => {
        const r = el.getBoundingClientRect();
        const k = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh)); // -1〜1
        el.style.translate = `0 ${(-k * parseFloat(el.dataset.shift)).toFixed(1)}px`;
      });
      ticking = false;
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(apply); } }, { passive: true });
    apply();
  }
})();
