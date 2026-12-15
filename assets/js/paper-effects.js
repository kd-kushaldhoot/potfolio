(() => {
 'use strict';
 if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
 const targets = [...document.querySelectorAll('.paper-underline, .paper-photo-shot')];
 if (!targets.length) return;
 document.documentElement.classList.add('paper-animation-ready');
 const observer = new IntersectionObserver(entries => {
   for (const {target, isIntersecting} of entries) {
     if (!isIntersecting) continue;
     target.classList.add('paper-in-view');
     observer.unobserve(target);
   }
 }, {threshold:.12});
 targets.forEach(target => observer.observe(target));
})();
