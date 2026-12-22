// Project stories and headings are readable without scripting. The same metadata
// and artwork drive the phone, in-world cards, galleries and store listings.
(() => {
  const root = document.querySelector('.pro');
  const { apps, slugs, published } = window.RGContent;
  const viewer = root.querySelector('.p-viewer');
  const interfaces = root.querySelector('#interfaces');
  // Keep native disclosure semantics and let repeated clicks reverse in place.
  const summary = interfaces.querySelector('summary');
  const choices = interfaces.querySelector('nav');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let disclosure, closing = false;
  interfaces.addEventListener('toggle', () => {
    if (interfaces.open && !disclosure && location.hash !== '#interfaces')
      choices.scrollIntoView({block:'nearest', behavior:'instant'});
  });
  summary.addEventListener('click', event => {
    if (still.matches || !choices.animate) return;
    event.preventDefault();
    const opening = closing || !interfaces.open;
    const height = choices.getBoundingClientRect().height;
    const opacity = interfaces.open ? getComputedStyle(choices).opacity : 0;
    disclosure?.cancel();
    closing = !opening;
    interfaces.open = true;
    const end = opening ? choices.scrollHeight : 0;
    disclosure = choices.animate([
      { height: height + 'px', opacity },
      { height: end + 'px', opacity: opening ? 1 : 0 }
    ], { duration: opening ? 360 : 240, easing: 'cubic-bezier(.22,.75,.24,1)' });
    disclosure.onfinish = () => {
      interfaces.open = opening;
      closing = false;
      disclosure = null;
      if (opening) choices.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
  });
  function showInterfaces() {
    if (location.hash === '#interfaces') {
      disclosure?.cancel();
      closing = false;
      interfaces.open = true;
      interfaces.scrollIntoView({block: 'nearest'});
    }
    if (viewer.open) viewer.close();
  }
  window.addEventListener('hashchange', showInterfaces);
  showInterfaces();

  function storeLinks(name, links) {
    return links.map(([store, href, icon]) =>
      `<a href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${name} on ${store}">
        <img width="16" height="16" alt="" src="assets/brands/${icon}.svg">${store}
      </a>`
    ).join('');
  }

  root.querySelector('.p-listings').innerHTML = published.map(({app, name, links, icon}) =>
    `<div><a href="#${slugs[app]}">
       <img width="36" height="36" alt="" src="${icon || apps[app].icon}">${name}
     </a>${storeLinks(name, links)}</div>`
  ).join('');

  let active, index;
  function showShot(i) {
    const n = active.shots.length;
    index = (i + n) % n;
    const image = viewer.querySelector('img');
    image.src = active.shots[index];
    image.alt = active.captions[index];
    viewer.querySelector('strong').textContent = active.name + ' · ' + (index + 1) + ' / ' + n;
    viewer.querySelector('span').textContent = image.alt;
  }
  viewer.addEventListener('click', e => {
    if (e.target.hasAttribute('data-step')) showShot(index + Number(e.target.dataset.step));
    else if (e.target === viewer) viewer.close();
  });
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') showShot(index + 1);
    if (e.key === 'ArrowLeft') showShot(index - 1);
  });
  const slide = viewer.querySelector('img');
  let startX;
  slide.addEventListener('pointerdown', event => {
    if (event.isPrimary) {
      slide.setPointerCapture(event.pointerId);
      startX = event.clientX;
    }
  });
  slide.addEventListener('pointerup', event => {
    if (!event.isPrimary || !slide.hasPointerCapture(event.pointerId)) return;
    const delta = event.clientX - startX;
    if (Math.abs(delta) > 46) showShot(index + (delta < 0 ? 1 : -1));
  });

  root.querySelectorAll('[data-project]').forEach(article => {
    const app = apps[article.dataset.project];
    const stack = `<small>${app.chips.join(' · ')}</small>`;
    if (!article.classList.contains('p-case')) {
      article.insertAdjacentHTML('beforeend', stack);
      return;
    }

    const title = article.querySelector('h3');
    title.insertAdjacentHTML('afterbegin', app.icon ? `<img width="50" height="50" src="${app.icon}" alt="">` :
      `<svg viewBox="0 0 24 24" aria-hidden="true" style="background:${app.t}"><path d="${app.path}"/></svg>`);
    title.insertAdjacentHTML('afterend', `<strong>${app.kick}</strong>`);
    const links = article.querySelector('.p-actions');
    links.insertAdjacentHTML('beforebegin', stack);
    links.insertAdjacentHTML('beforeend', storeLinks(app.name, app.links || []));

    const gallery = article.querySelector('.p-gallery');
    if (app.shots && gallery) {
      gallery.innerHTML = `<button type="button" aria-haspopup="dialog" aria-label="View ${app.shots.length} screens from ${app.name}">
        <img loading="lazy" width="540" height="1206" src="${app.shots[1]}" alt="${app.captions[1]}">
        <img loading="lazy" width="540" height="1206" src="${app.shots[0]}" alt="${app.captions[0]}">
        <span>View ${app.shots.length} ${app.rebuilt ? 'sample ' : ''}screens <i aria-hidden="true">↗</i></span>
      </button>`;
      gallery.querySelector('button').onclick = () => {
        active = app;
        showShot(0);
        viewer.showModal();
      };
    }
  });

  // Simulation only. Never read or ask for real attendance or biometric data.
  // Walks through the same steps as the app, on screens rebuilt with sample data.
  const demo = root.querySelector('.p-ticket');
  const step = demo.querySelector('button');
  const screen = demo.querySelector('img');
  const status = demo.querySelector('.p-receipt');
  const steps = [
    ['Not clocked in', 'Clock in'],
    ['No signal. Pick the site anyway', 'North Yard'],
    ['Next to the beacon, inside the site', 'Verify it is you'],
    ['Saved on the phone. Synced when signal returned', 'Start again']
  ];
  let phase = 0;
  // Fetch the other screens when the demo is first touched, so a tap never waits.
  demo.addEventListener('pointerover', () => apps.ci.shots.forEach(src => { new Image().src = src; }), {once: true});
  step.onclick = () => {
    phase = (phase + 1) % steps.length;
    demo.classList.toggle('p-done', phase === 3);
    screen.src = apps.ci.shots[phase];
    screen.alt = apps.ci.captions[phase];
    [status.textContent, step.textContent] = steps[phase];
  };

  // A page loaded at a deep link should be immediately readable. Prepare
  // only offscreen elements, and stagger items that come into view together.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      let order = 0;
      for (const {target, isIntersecting, boundingClientRect} of entries) {
        if (!isIntersecting) {
          target.dataset.enter = boundingClientRect.bottom <= 0 ? 'above' : 'below';
        } else if (target.dataset.enter) {
          target.style.setProperty('--delay', Math.min(order++, 4) * 42 + 'ms');
          target.dataset.enter = 'visible';
        }
      }
    });
    // Keep section and article anchors stationary while their contents move.
    root.querySelectorAll(`
      .p-bio > div > *, .p-career > div > :not(dl), .p-career dl > div,
      .p-heading > *, .p-copy > *, .p-gallery, .p-demo,
      .p-other > h3, .p-other article > *,
      .p-store > div > *, #contact .p-wrap > :not(footer)
    `).forEach(item => observer.observe(item));
  }
})();
