import { moveInstrumentation } from '../../scripts/scripts.js';

const AUTOPLAY_DELAY = 5000;

function getSlideIndex(slide) {
  return parseInt(slide.dataset.slideIndex, 10);
}

function updateActiveSlide(block, slide) {
  const index = getSlideIndex(slide);
  block.dataset.activeSlide = index;

  block.querySelectorAll('.carousel-slide').forEach((s, i) => {
    const active = i === index;
    s.setAttribute('aria-hidden', !active);
    s.querySelectorAll('a, button, input, select, textarea').forEach((el) => {
      if (active) el.removeAttribute('tabindex');
      else el.setAttribute('tabindex', '-1');
    });
  });

  block.querySelectorAll('.carousel-indicator button').forEach((btn, i) => {
    if (i === index) btn.setAttribute('aria-current', 'true');
    else btn.removeAttribute('aria-current');
  });
}

function showSlide(block, index) {
  const slides = block.querySelectorAll('.carousel-slide');
  if (!slides.length) return;
  let target = index;
  if (target < 0) target = slides.length - 1;
  if (target >= slides.length) target = 0;

  const container = block.querySelector('.carousel-slides');
  container.scrollTo({
    left: slides[target].offsetLeft,
    behavior: 'smooth',
  });
}

function currentIndex(block) {
  return parseInt(block.dataset.activeSlide || 0, 10);
}

function bindEvents(block) {
  block.querySelectorAll('.carousel-indicator button').forEach((btn) => {
    btn.addEventListener('click', () => {
      showSlide(block, parseInt(btn.dataset.targetSlide, 10));
    });
  });

  block.querySelector('.slide-prev')?.addEventListener('click', () => {
    showSlide(block, currentIndex(block) - 1);
  });
  block.querySelector('.slide-next')?.addEventListener('click', () => {
    showSlide(block, currentIndex(block) + 1);
  });

  block.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') showSlide(block, currentIndex(block) - 1);
    if (e.key === 'ArrowRight') showSlide(block, currentIndex(block) + 1);
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) updateActiveSlide(block, entry.target);
    });
  }, { root: block.querySelector('.carousel-slides'), threshold: 0.5 });

  block.querySelectorAll('.carousel-slide').forEach((slide) => observer.observe(slide));
}

function setupAutoplay(block) {
  // no autoplay while authoring (Universal Editor) or with reduced motion
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || document.documentElement.classList.contains('adobe-ue-edit')) return;

  let timer;
  const start = () => {
    clearInterval(timer);
    timer = setInterval(() => showSlide(block, currentIndex(block) + 1), AUTOPLAY_DELAY);
  };
  const stop = () => clearInterval(timer);

  block.addEventListener('mouseenter', stop);
  block.addEventListener('mouseleave', start);
  block.addEventListener('focusin', stop);
  block.addEventListener('focusout', start);
  start();
}

function createSlide(row, index, carouselId) {
  const slide = document.createElement('li');
  slide.dataset.slideIndex = index;
  slide.setAttribute('id', `carousel-${carouselId}-slide-${index}`);
  slide.classList.add('carousel-slide');
  moveInstrumentation(row, slide);

  [...row.children].forEach((column, colIdx) => {
    column.classList.add(`carousel-slide-${colIdx === 0 ? 'image' : 'content'}`);
    slide.append(column);
  });

  const heading = slide.querySelector('h1, h2, h3, h4, h5, h6');
  if (heading) slide.setAttribute('aria-labelledby', heading.getAttribute('id'));

  return slide;
}

let carouselId = 0;

export default async function decorate(block) {
  carouselId += 1;
  block.setAttribute('id', `carousel-${carouselId}`);
  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'Carousel');

  const rows = [...block.querySelectorAll(':scope > div')];
  const isSingleSlide = rows.length < 2;

  const container = document.createElement('div');
  container.classList.add('carousel-slides-container');

  const slidesWrapper = document.createElement('ul');
  slidesWrapper.classList.add('carousel-slides');

  let indicators;
  if (!isSingleSlide) {
    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'Carousel controls');
    indicators = document.createElement('ol');
    indicators.classList.add('carousel-indicators');
    nav.append(indicators);
    block.append(nav);

    const navButtons = document.createElement('div');
    navButtons.classList.add('carousel-navigation-buttons');
    navButtons.innerHTML = `
      <button type="button" class="slide-prev" aria-label="Previous slide"></button>
      <button type="button" class="slide-next" aria-label="Next slide"></button>
    `;
    container.append(navButtons);
  }

  rows.forEach((row, idx) => {
    const slide = createSlide(row, idx, carouselId);
    slidesWrapper.append(slide);

    if (indicators) {
      const indicator = document.createElement('li');
      indicator.classList.add('carousel-indicator');
      indicator.innerHTML = `<button type="button" data-target-slide="${idx}" aria-label="Go to slide ${idx + 1} of ${rows.length}"></button>`;
      indicators.append(indicator);
    }
    row.remove();
  });

  container.prepend(slidesWrapper);
  block.prepend(container);

  if (!isSingleSlide) {
    bindEvents(block);
    updateActiveSlide(block, slidesWrapper.firstElementChild);
    if (block.classList.contains('autoplay')) setupAutoplay(block);
  }
}
