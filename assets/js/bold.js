// LINEのやりとりの例を、手順に合わせて順に出す（画面に入ったら1回だけ）
(function () {
  const phone = document.querySelector('.build-stage');
  if (!phone || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const messages = [...phone.querySelectorAll('.msg')];
  const page = phone && phone.querySelector('.draft-page'); // 大きく出す案
  const steps = [...document.querySelectorAll('.build-steps li')];
  phone.classList.add('is-anim');
  const io = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    io.disconnect();
    messages.forEach((msg, i) => setTimeout(() => {
      msg.classList.add('is-in');
      if (page && msg.classList.contains('draft')) page.classList.add('is-in');
      steps.forEach((li, n) => li.classList.toggle('is-on', n === Number(msg.dataset.step)));
      if (i === messages.length - 1) setTimeout(() => steps.forEach((li) => li.classList.remove('is-on')), 2400);
    }, 200 + i * 900));
  }, { threshold: .3 });
  io.observe(phone);
})();
