(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  for (const player of document.querySelectorAll('.motion-player')) {
    const video = player.querySelector('video');
    const button = player.querySelector('button');
    let onScreen = false, automaticPause = false, userPaused = false, autoRequested = false, manualPlayback = false;
    const tryPlay = () => {
      if (!onScreen || reduced.matches || userPaused || !video.paused) return;
      autoRequested = true;
      video.loop = true;
      video.play().catch(() => { autoRequested = false; });
    };
    const pauseOffscreen = () => {
      if (video.paused && !autoRequested) return;
      automaticPause = autoRequested || !video.paused;
      autoRequested = false;
      video.pause();
    };
    button.hidden = false;
    video.addEventListener('play', () => { if (!autoRequested) manualPlayback = true; });
    video.addEventListener('playing', () => {
      autoRequested = false;
      userPaused = false;
      if (document.activeElement === button) video.focus({preventScroll:true});
      button.hidden = true;
      if (!onScreen && !reduced.matches && 'IntersectionObserver' in window) pauseOffscreen();
    });
    video.addEventListener('pause', () => {
      if (!automaticPause) { userPaused = true; manualPlayback = false; }
      automaticPause = false;
    });
    button.addEventListener('click', () => {
      userPaused = false;
      video.loop = !reduced.matches;
      video.play().catch(() => {});
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen) tryPlay();
        else if (!reduced.matches) pauseOffscreen();
      }, {threshold:0}).observe(video);
    }
    reduced.addEventListener('change', () => {
      if (reduced.matches) { video.loop = false; if (!manualPlayback) pauseOffscreen(); }
      else tryPlay();
    });
  }
})();
