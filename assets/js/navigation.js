(() => {
 'use strict';
 const mobile = matchMedia('(max-width: 39rem)');
 const menu = document.querySelector('.site-header nav');
 const header = menu?.closest('.site-header');
 if (menu && header) {
   const button = document.createElement('button');
   button.type = 'button';
   button.className = 'mobile-menu-toggle';
   menu.id ||= 'portfolio-navigation';
   button.setAttribute('aria-controls', menu.id);
   button.innerHTML = '<span class="menu-glyph" aria-hidden="true"><i></i><i></i><i></i></span><span>Menu</span>';
   menu.before(button);
   header.classList.add('menu-ready');
   const setMenu = (open) => {
     button.hidden = !mobile.matches;
     button.setAttribute('aria-expanded', String(mobile.matches && open));
     menu.hidden = mobile.matches && !open;
   };
   const closeMenu = (focus) => {
     const open = button.getAttribute('aria-expanded') === 'true';
     if (!open) return;
     setMenu(false);
     if (focus) button.focus();
   };
   button.addEventListener('click', () => setMenu(button.getAttribute('aria-expanded') !== 'true'));
   menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => closeMenu(false)));
   document.addEventListener('keydown', event => {
     if (event.key === 'Escape') closeMenu(true);
   });
   document.addEventListener('pointerdown', event => {
     if (!header.contains(event.target)) closeMenu(false);
   });
   mobile.addEventListener('change', () => setMenu(false));
   setMenu(false);
 }
})();
