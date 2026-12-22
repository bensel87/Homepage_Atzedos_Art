// Strips: the one under the pointer or keyboard focus opens and stays open
(function () {
  var items = document.querySelectorAll('.strips li');
  function open(li) { items.forEach(function (x) { x.classList.toggle('open', x === li); }); }
  items.forEach(function (li) {
    li.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') open(li); });
    li.addEventListener('focusin', function () { open(li); });
  });
})();

// Gallery: the collage under the mouse tilts towards it (style.css)
document.querySelectorAll('.series a').forEach(function (a) {
  var img = a.querySelector('img');
  a.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var box = a.getBoundingClientRect();
    var x = (e.clientX - box.left) / img.offsetWidth - .5, y = Math.min((e.clientY - box.top) / img.offsetHeight, 1) - .5;
    img.style.setProperty('--ry', (x * 16).toFixed(1) + 'deg');
    img.style.setProperty('--rx', (y * -12).toFixed(1) + 'deg');
  });
});

// Gallery: collages are hung one after the other as they come into view (style.css)
(function () {
  if (!document.documentElement.classList.contains('hanging-up')) return;
  var observer = new IntersectionObserver(function (entries) {
    entries.filter(function (e) { return e.isIntersecting; }).forEach(function (e, i) {
      var li = e.target, img = li.querySelector('img');
      observer.unobserve(li);
      li.style.setProperty('--wait', i * .14 + 's');
      function hang() { li.classList.add('hung'); }
      img.decode().then(hang, hang);   // not before the picture is there
    });
  }, { threshold: .15 });
  document.querySelectorAll('.wall li').forEach(function (li, i) {
    li.style.setProperty('--side', i % 2 ? -1 : 1);
    observer.observe(li);
  });
})();

// Interpretation: drawing, headline and text of the title are put together (style.css)
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('puzzling')) return;
  var box = document.querySelector('.puzzle'), img = box.querySelector('img');
  var h1 = document.querySelector('.title h1'), p = document.querySelector('.title p');
  function any(range) { return Math.round((Math.random() * 2 - 1) * range); }
  function span(name, text, wait) {
    var s = document.createElement('span');
    s.className = name;
    s.textContent = text;
    s.style.setProperty('--wait', wait.toFixed(2) + 's');
    return s;
  }

  function text() {
    // headline: letters from all directions; screen readers get the whole word
    var word = h1.textContent;
    h1.setAttribute('aria-label', word);
    h1.textContent = '';
    word.split('').forEach(function (c, i) {
      var s = span('letter', c, .1 + i * .06);
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--x', any(260) + 'px');
      s.style.setProperty('--y', any(160) + 'px');
      s.style.setProperty('--r', any(160) + 'deg');
      h1.appendChild(s);
    });
    var words = p.textContent.split(' ');
    p.textContent = '';
    words.forEach(function (w, i) { p.append(span('word', w, .7 + i * .04), ' '); });
  }

  // drawing: 4 x 3 pieces whose edges fit into each other
  var W = 533, H = 386, cols = 4, rows = 3, w = W / cols, h = H / rows, NS = 'http://www.w3.org/2000/svg';
  function knob(a, b) { return (a * 7 + b * 5) % 3 ? 1 : -1; }   // to which side the edge between two pieces bulges
  function edge(x, y, dx, dy, side) {                            // from x, y along dx, dy; side 1 bulges outwards
    if (!side) return 'l' + dx + ' ' + dy;
    function at(t, o) { return (x + dx * t + dy * o * side) + ' ' + (y + dy * t - dx * o * side); }
    return 'L' + at(.4, 0) + 'C' + at(.4, .06) + ' ' + at(.33, .08) + ' ' + at(.33, .14) + 'C' + at(.33, .25) + ' ' + at(.67, .25) + ' ' + at(.67, .14)
      + 'C' + at(.67, .08) + ' ' + at(.6, .06) + ' ' + at(.6, 0) + 'L' + at(1, 0);
  }
  function make(name, attributes, parent) {
    var e = document.createElementNS(NS, name);
    Object.keys(attributes).forEach(function (k) { e.setAttribute(k, attributes[k]); });
    parent.appendChild(e);
    return e;
  }
  function puzzle() {
    var svg = make('svg', { viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' }, box), left = cols * rows;
    for (var n = 0; n < cols * rows; n++) {
      var c = n % cols, r = Math.floor(n / cols), x = c * w, y = r * h;
      var d = 'M' + x + ' ' + y
        + edge(x, y, w, 0, r && -knob(r, c + 9))
        + edge(x + w, y, 0, h, c < cols - 1 && knob(c + 1, r))
        + edge(x + w, y + h, -w, 0, r < rows - 1 && knob(r + 1, c + 9))
        + edge(x, y + h, 0, -h, c && -knob(c, r)) + 'Z';
      var g = make('g', {}, svg);
      make('path', { d: d }, make('clipPath', { id: 'piece' + n }, g));
      make('path', { d: d }, g);
      make('image', { href: img.src, width: W, height: H, 'clip-path': 'url(#piece' + n + ')' }, g);
      g.style.transformOrigin = (x + w / 2) + 'px ' + (y + h / 2) + 'px';
      g.style.setProperty('--x', any(420) - 260 + 'px');
      g.style.setProperty('--y', any(330) + 'px');
      g.style.setProperty('--r', any(200) + 'deg');
      g.style.setProperty('--wait', (.2 + (n * 5 % 12) * .16).toFixed(2) + 's');
      g.addEventListener('animationend', function () {
        if (--left) return;
        svg.classList.add('solved');
        setTimeout(function () { svg.remove(); }, 900);
      });
    }
  }
  // everything starts together, as soon as the drawing is there
  function start(run) { text(); if (run) puzzle(); root.classList.remove('puzzling'); }
  img.decode().then(function () { start(true); }, function () { start(false); });
})();

// Home page, how i work and about me: sections, paper strips and cards make their entrance when they come into view (style.css)
(function () {
  var sliding = document.documentElement.classList.contains('sliding');   // how i work, about me
  if (!(sliding || document.querySelector('.hero')) || !window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // hidden until the given share of it is in view
  function enter(element, share, run) {
    element.classList.add('wait');
    new IntersectionObserver(function (entries, observer) {
      if (!entries.some(function (e) { return e.isIntersecting; })) return;
      observer.disconnect();
      run(element);
    }, { threshold: share }).observe(element);
  }
  function start(element) { element.classList.remove('wait'); element.classList.add('in'); }

  if (sliding) document.querySelectorAll('main > section, main > figure, .motto p').forEach(function (e, i) {
    e.style.setProperty('--from', i % 2 ? '100vw' : '-100vw');   // from the left and the right in turn
    enter(e, .15, start);
  });
  else document.querySelectorAll('.artist > div:last-child, .film, .touch, .motto p').forEach(function (e) { enter(e, .2, start); });
  // about me: the pictures turn round from their mirror image
  if (document.querySelector('.lanterns')) document.querySelectorAll('main > section img').forEach(function (e) {
    enter(e, .3, function () {
      function turn() { e.classList.remove('wait'); e.classList.add('mirrored'); }
      e.decode().then(turn, turn);
    });
    e.addEventListener('animationend', function (event) { if (event.animationName === 'gleam') e.classList.remove('mirrored'); });
  });
  document.querySelectorAll('.cards').forEach(function (e) { enter(e, .35, start); });

  // the picture of paper strips is cut into its nine strips
  var stack = document.querySelector('.stack');
  if (!stack) return;
  var whole = stack.querySelector('img'), height = 350;
  var cuts = [0, 42, 82, 121, 162, 205, 238, 272, 312, height];   // edges of the strips in the picture
  cuts.slice(1).forEach(function (end, i) {
    var piece = whole.cloneNode();
    piece.alt = '';
    piece.className = 'piece';
    piece.style.clipPath = 'inset(' + cuts[i] / height * 100 + '% 0 ' + (height - end) / height * 100 + '% 0)';
    piece.style.setProperty('--i', i);
    stack.appendChild(piece);
  });
  whole.addEventListener('animationend', function () {
    stack.querySelectorAll('.piece').forEach(function (p) { p.remove(); });
  });
  enter(stack, .4, function () {
    function build() { stack.classList.remove('wait'); stack.classList.add('laid'); }
    whole.decode().then(build, build);
  });
})();

// Small screens: the menu folds away (without JavaScript all links stay visible)
(function () {
  var button = document.querySelector('.menu'), nav = document.getElementById('nav');
  document.documentElement.classList.add('js');
  button.hidden = window.innerWidth > 896;
  window.addEventListener('resize', function () { button.hidden = window.innerWidth > 896; });
  button.addEventListener('click', function () {
    var shown = nav.classList.toggle('shown');
    button.setAttribute('aria-expanded', shown);
    button.textContent = shown ? 'Close' : 'Menu';
  });
})();

// Artwork pages: the collage opens over the whole screen, where one can step closer and move around in it
document.querySelectorAll('.stage').forEach(function (stage) {
  if (!window.HTMLDialogElement) return;
  var look = stage.querySelector('.look'), small = look.querySelector('img'), button = stage.querySelector('.zoom');
  var fileWidth = +small.getAttribute('width'), ratio = fileWidth / small.getAttribute('height');
  var viewer, pane, big, toggle, near = false, drag = null, dragged = false;

  function add(parent, tag, name, text) {
    var e = document.createElement(tag);
    e.className = name;
    if (text) e.textContent = text;
    if (tag === 'button') e.type = 'button';
    return parent.appendChild(e);
  }
  function between(v) { return Math.max(0, Math.min(1, v)); }
  function whole() { return Math.min(pane.offsetWidth, (pane.offsetHeight - 16) * ratio); }
  function middle() {                                       // the spot of the collage in the middle of the screen
    return [(pane.scrollLeft + pane.clientWidth / 2) / big.offsetWidth, (pane.scrollTop + pane.clientHeight / 2) / big.offsetHeight];
  }

  // on: closer, with the spot x, y (0 to 1) in the middle; otherwise all of it
  function show(on, x, y, animate) {
    var from = big.getBoundingClientRect(), fit = whole();
    near = on;
    viewer.classList.toggle('near', on);
    toggle.textContent = on ? 'Show the whole collage' : 'Look closer';
    big.style.width = (on ? Math.min(fit * 2.4, Math.max(fileWidth, fit * 1.5)) : fit) + 'px';
    pane.scrollLeft = x * big.offsetWidth - pane.clientWidth / 2;
    pane.scrollTop = y * big.offsetHeight - pane.clientHeight / 2;
    if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var to = big.getBoundingClientRect();
    big.animate([
      { transformOrigin: '0 0', transform: 'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px) scale(' + from.width / to.width + ')' },
      { transformOrigin: '0 0', transform: 'none' }
    ], { duration: 400, easing: 'cubic-bezier(.2, .7, .2, 1)' });
  }

  function build() {
    viewer = add(document.body, 'dialog', 'viewer');
    viewer.setAttribute('aria-label', small.alt);
    var bar = add(viewer, 'div', 'viewer-bar');
    add(bar, 'p', '', document.querySelector('h1').textContent);
    toggle = add(bar, 'button', 'button quiet', 'Look closer');
    add(bar, 'button', 'button', 'Close').addEventListener('click', function () { viewer.close(); });
    pane = add(viewer, 'div', 'pane');
    big = add(pane, 'img', '');
    big.alt = small.alt;
    big.width = fileWidth;
    big.height = small.getAttribute('height');
    big.draggable = false;
    big.style.backgroundImage = 'url("' + small.currentSrc + '")';   // visible until the sharp version is there
    big.src = small.src;

    toggle.addEventListener('click', function () { show(!near, .5, .5, true); });
    pane.addEventListener('click', function (e) {
      if (dragged) { dragged = false; return; }
      var r = big.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      if (near || (x >= 0 && x <= 1 && y >= 0 && y <= 1)) show(!near, x, y, true);
    });
    // fingers scroll by themselves, the mouse drags
    pane.addEventListener('pointerdown', function (e) {
      dragged = false;
      if (near && e.pointerType === 'mouse' && e.button === 0 && e.target === big) {
        drag = { x: e.clientX + pane.scrollLeft, y: e.clientY + pane.scrollTop, fromX: e.clientX, fromY: e.clientY };
        pane.setPointerCapture(e.pointerId);
      }
    });
    pane.addEventListener('pointermove', function (e) {
      if (!drag) return;
      if (Math.abs(e.clientX - drag.fromX) + Math.abs(e.clientY - drag.fromY) > 6) dragged = true;
      if (dragged) { pane.scrollLeft = drag.x - e.clientX; pane.scrollTop = drag.y - e.clientY; }
    });
    ['pointerup', 'pointercancel'].forEach(function (t) { pane.addEventListener(t, function () { drag = null; }); });
    viewer.addEventListener('keydown', function (e) {
      var step = { ArrowLeft: [-120, 0], ArrowRight: [120, 0], ArrowUp: [0, -120], ArrowDown: [0, 120] }[e.key];
      if (near && step) { e.preventDefault(); pane.scrollBy(step[0], step[1]); }
    });
    window.addEventListener('resize', function () {
      if (!viewer.open) return;
      var m = middle();
      show(near, m[0], m[1]);
    });
  }

  function open(x, y) {
    if (!viewer) build();
    viewer.showModal();
    show(whole() < small.offsetWidth * 1.3, x, y);          // on phones the whole collage is already on the page
  }

  button.hidden = false;
  button.addEventListener('click', function () { open(.5, .5); });
  look.addEventListener('click', function (e) {
    var r = small.getBoundingClientRect();
    if (e.detail) open(between((e.clientX - r.left) / r.width), between((e.clientY - r.top) / r.height));
    else open(.5, .5);                                      // keyboard
  });
});

// Interpretation: move the collage to the passage in the middle of the screen
(function () {
  var img = document.querySelector('.lens img');
  if (!img) return;
  var steps = Array.prototype.slice.call(document.querySelectorAll('.steps section'));
  var current = null, queued = false;

  function show(step) {
    var a = step.dataset.area.split(' ').map(Number);       // x y width height in percent
    var s = Math.min(100 / a[2], 100 / a[3], 4.6);
    function shift(p, size) { return Math.max(1 - s, Math.min(0, 0.5 - (p + size / 2) / 100 * s)) * 100; }
    img.style.transform = 'translate(' + shift(a[0], a[2]) + '%,' + shift(a[1], a[3]) + '%) scale(' + s + ')';
  }
  function update() {
    queued = false;
    var line = window.innerHeight * (window.innerWidth <= 768 ? 0.78 : 0.55);
    var active = steps[0];
    steps.forEach(function (s) { if (s.getBoundingClientRect().top < line) active = s; });
    if (active !== current) { current = active; show(active); }
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
})();

// Videos: nothing is requested from YouTube until someone presses play
document.querySelectorAll('.player a').forEach(function (a) {
  a.addEventListener('click', function (e) {
    if (location.protocol === 'file:') return;              // YouTube refuses embeds in local files
    e.preventDefault();
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + a.dataset.video + '?autoplay=1&rel=0';
    f.title = a.getAttribute('aria-label');
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    a.replaceWith(f);
    f.focus();
  });
});
