/* =====================================================
   AVTODROM — скрипты главной страницы
   ===================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initLiveBackground();
  initHeroSlider();
  initScrollReveal();
  initStatCounters();
  initGridParallax();
  initFilterChips();
  initBurgerMenu();
});

/* ============ ЖИВОЙ ФОН В HERO ============ */
/* Лёгкая "телеметрия": точки-узлы со связующими линиями,
   медленно плывущие по холсту — как трасса на радаре. */
function initLiveBackground(){
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width, height, dpr;
  let points = [];
  let rafId = null;

  const COLOR_LINE = 'rgba(201, 205, 210, 0.35)';
  const COLOR_DOT = 'rgba(214, 255, 63, 0.9)';
  const COLOR_DOT_DIM = 'rgba(201, 205, 210, 0.55)';
  const LINK_DIST = 150;

  function resize(){
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seedPoints();
  }

  function seedPoints(){
    const count = Math.max(14, Math.round((width * height) / 42000));
    points = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.18,
      vy: (Math.random() - 0.5) * 0.18,
      r: Math.random() * 1.4 + 0.8,
      isTrack: Math.random() < 0.22
    }));
  }

  function step(){
    ctx.clearRect(0, 0, width, height);

    // обновление позиций
    for (const p of points){
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < -20) p.x = width + 20;
      if (p.x > width + 20) p.x = -20;
      if (p.y < -20) p.y = height + 20;
      if (p.y > height + 20) p.y = -20;
    }

    // связи между близкими точками
    for (let i = 0; i < points.length; i++){
      for (let j = i + 1; j < points.length; j++){
        const a = points[i], b = points[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < LINK_DIST){
          const alpha = (1 - dist / LINK_DIST) * 0.5;
          ctx.strokeStyle = `rgba(201, 205, 210, ${alpha * 0.35})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // точки
    for (const p of points){
      ctx.beginPath();
      ctx.fillStyle = p.isTrack ? COLOR_DOT : COLOR_DOT_DIM;
      ctx.globalAlpha = p.isTrack ? 0.9 : 0.5;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    rafId = requestAnimationFrame(step);
  }

  resize();
  window.addEventListener('resize', resize);

  if (reduceMotion){
    // одиночный статичный кадр без анимации
    step();
    cancelAnimationFrame(rafId);
  } else {
    step();
  }

  // пауза анимации, когда вкладка не активна — бережём CPU
  document.addEventListener('visibilitychange', () => {
    if (document.hidden){
      cancelAnimationFrame(rafId);
    } else if (!reduceMotion){
      step();
    }
  });
}

/* ============ ПАРАЛЛАКС СЕТКИ ЗА КУРСОРОМ ============ */
function initGridParallax(){
  const hero = document.querySelector('.hero');
  const grid = document.querySelector('.hero-grid-bg');
  if (!hero || !grid) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (window.matchMedia('(pointer: coarse)').matches) return; // не на тач-устройствах

  hero.addEventListener('mousemove', (e) => {
    const rect = hero.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    grid.style.backgroundPosition = `${x * -18}px ${y * -18}px`;
  });
  hero.addEventListener('mouseleave', () => {
    grid.style.backgroundPosition = '0px 0px';
  });
}

/* ============ СЛАЙДЕР В HERO ============ */
function initHeroSlider(){
  const slider = document.querySelector('.slider');
  if (!slider) return;

  const track = slider.querySelector('.slider-track');
  const slides = Array.from(slider.querySelectorAll('.slider-slide'));
  const dots = Array.from(slider.querySelectorAll('.slider-dot'));
  const prevBtn = slider.querySelector('.slider-arrow.prev');
  const nextBtn = slider.querySelector('.slider-arrow.next');

  let current = 0;
  let autoplayId = null;
  const AUTOPLAY_MS = 4500;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function render(){
    track.style.transform = `translateX(-${current * 100}%)`;
    slides.forEach((s, i) => s.classList.toggle('is-active', i === current));
    dots.forEach((d, i) => d.classList.toggle('is-active', i === current));
  }

  function goTo(index){
    current = (index + slides.length) % slides.length;
    render();
  }

  function next(){ goTo(current + 1); }
  function prev(){ goTo(current - 1); }

  function startAutoplay(){
    if (reduceMotion) return;
    stopAutoplay();
    autoplayId = setInterval(next, AUTOPLAY_MS);
  }
  function stopAutoplay(){
    if (autoplayId) clearInterval(autoplayId);
    autoplayId = null;
  }

  nextBtn && nextBtn.addEventListener('click', () => { next(); startAutoplay(); });
  prevBtn && prevBtn.addEventListener('click', () => { prev(); startAutoplay(); });
  dots.forEach((dot, i) => dot.addEventListener('click', () => { goTo(i); startAutoplay(); }));

  // пауза при наведении / фокусе
  slider.addEventListener('mouseenter', stopAutoplay);
  slider.addEventListener('mouseleave', startAutoplay);
  slider.addEventListener('focusin', stopAutoplay);
  slider.addEventListener('focusout', startAutoplay);

  // свайп для тач-устройств
  let touchStartX = 0;
  let touchDeltaX = 0;
  track.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    stopAutoplay();
  }, { passive: true });
  track.addEventListener('touchmove', (e) => {
    touchDeltaX = e.touches[0].clientX - touchStartX;
  }, { passive: true });
  track.addEventListener('touchend', () => {
    if (Math.abs(touchDeltaX) > 40){
      touchDeltaX < 0 ? next() : prev();
    }
    touchDeltaX = 0;
    startAutoplay();
  });

  // клавиатура
  slider.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { next(); startAutoplay(); }
    if (e.key === 'ArrowLeft') { prev(); startAutoplay(); }
  });

  render();
  startAutoplay();
}

/* ============ SCROLL REVEAL ============ */
function initScrollReveal(){
  const targets = document.querySelectorAll('.reveal');
  if (!targets.length) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    targets.forEach(t => t.classList.add('in-view'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting){
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  targets.forEach(t => observer.observe(t));
}

/* ============ СЧЁТЧИКИ СТАТИСТИКИ ============ */
function initStatCounters(){
  const stats = document.querySelectorAll('[data-count-to]');
  if (!stats.length) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function animateCount(el){
    const to = parseInt(el.dataset.countTo, 10);
    const suffix = el.dataset.countSuffix || '';
    if (reduceMotion){
      el.textContent = to + suffix;
      return;
    }
    const duration = 1100;
    const start = performance.now();

    function frame(now){
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(to * eased);
      el.textContent = value + suffix;
      if (progress < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting){
        animateCount(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.6 });

  stats.forEach(el => observer.observe(el));
}

/* ============ ФИЛЬТРЫ КАТАЛОГА (визуальное переключение) ============ */
function initFilterChips(){
  const chips = document.querySelectorAll('.filter-chip');
  if (!chips.length) return;
  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      chips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
    });
  });
}

/* ============ БУРГЕР-МЕНЮ (мобильная навигация) ============ */
function initBurgerMenu(){
  const burger = document.querySelector('.burger');
  const nav = document.querySelector('.main-nav');
  if (!burger || !nav) return;

  function toggle(){
    const isOpen = nav.classList.toggle('is-open');
    burger.classList.toggle('is-active', isOpen);
    burger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  }

  burger.addEventListener('click', toggle);
  burger.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' '){
      e.preventDefault();
      toggle();
    }
  });
}
