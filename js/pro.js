// Project stories and headings are readable without scripting. The same metadata
// drives the phone, in-world cards and store listings.
(() => {
  const root = document.querySelector('.pro');
  const { apps, slugs, published } = window.RGContent;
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
  });

  // Simulation only. Never read or ask for real attendance or biometric data.
  // Walks through the same steps as an offline clock-in, in words.
  const demo = root.querySelector('.p-ticket');
  const step = demo.querySelector('button');
  const status = demo.querySelector('.p-receipt');
  const steps = [
    ['Not clocked in', 'Clock in'],
    ['No signal. Pick the site anyway', 'North Yard'],
    ['Next to the beacon, inside the site', 'Verify it is you'],
    ['Saved on the phone. Synced when signal returned', 'Start again']
  ];
  let phase = 0;
  step.onclick = () => {
    phase = (phase + 1) % steps.length;
    demo.classList.toggle('p-done', phase === 3);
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
      .p-heading > *, .p-copy > *, .p-demo,
      .p-other > h3, .p-other article > *,
      .p-store > div > *, #contact .p-wrap > :not(footer)
    `).forEach(item => observer.observe(item));
  }
})();
