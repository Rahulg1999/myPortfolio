/* ---------- the phone OS ---------- */
(function(){
  var html = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function(id){ return document.getElementById(id); };
  var os = $('os');

  var APPS = window.RGContent.apps;
  var shelf = $('store').querySelector('.shelf');
  window.RGContent.published.forEach(({name, app, links}) => {
    const project = APPS[app];
    const row = el('div', 'shelf-r');
    const icon = el('img');
    icon.src = project.icon; icon.alt = '';
    const label = el('b', '', name);
    label.appendChild(el('small', '', project.info[0].slice(1).join(' ')));
    row.append(icon, label);
    for (const [title, href, brand] of links){
      const link = el('a', 'get', title);
      link.href = href; link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.prepend(el('i', 'mk ' + brand));
      row.append(link);
    }
    shelf.append(row);
  });
  /* ---------- clock and date ---------- */
  function tick(){
    var d = new Date(), t = d.toLocaleTimeString([], {hour:'numeric', minute:'2-digit'}).replace(/\s?[AP]M$/i, '');
    document.querySelectorAll('.clk').forEach(function(e){ e.textContent = t; });
    var ds = d.toLocaleDateString([], {weekday:'long', day:'numeric', month:'long'});
    document.querySelectorAll('[data-date]').forEach(function(e){ e.textContent = ds + ' · Jaipur'; });
  }
  tick(); setInterval(tick, 20000);

  /* ---------- the signal: airplane mode is the offline story ---------- */
  var online = false, syncT = 0;
  function setSignal(on, quiet){
    online = on;
    if(!quiet && window.SFX) on ? SFX.sync() : SFX.toggleOff();
    os.classList.toggle('online', on);
    $('airBtn').setAttribute('aria-pressed', String(!on));
    $('airSub').textContent = on ? 'Off · the queue sent itself' : 'On · inspections wait on the phone';
    $('net').textContent = on ? '5G' : 'OFFLINE';
    $('qNum').textContent = on ? '0' : '3';
    $('qWord').textContent = on ? 'synced' : 'queued on device';
    clearTimeout(syncT);
    if(on){
      os.classList.add('syncing');
      $('islandTx').textContent = 'SYNCING 3 → 0';
      syncT = setTimeout(function(){ os.classList.remove('syncing'); $('islandTx').textContent = 'SYNCED · NOTHING LOST'; }, 1600);
    } else {
      os.classList.remove('syncing');
      $('islandTx').textContent = '3 QUEUED · NO SIGNAL';
    }
    var sw = $('axSignal');
    if(sw){
      sw.setAttribute('aria-checked', String(on));
      $('axQ').textContent = on ? '0' : '3';
      $('axQcap').textContent = on ? 'Signal back. The queue sent itself. Nothing lost.' : 'No signal in the plant room. Inspections wait on the phone.';
    }
  }
  $('airBtn').addEventListener('click', function(){ setSignal(!online); });

  /* ---------- control centre ---------- */
  function toggleCC(force){
    var cc = $('cc'), open = force === undefined ? cc.hidden : force;
    cc.hidden = !open;
    $('ccBtn').setAttribute('aria-expanded', String(open));
    $('island').setAttribute('aria-expanded', String(open));
  }
  $('ccBtn').addEventListener('click', function(e){ e.stopPropagation(); toggleCC(); });
  $('island').addEventListener('click', function(e){ e.stopPropagation(); toggleCC(); });
  document.addEventListener('click', function(e){ var cc = $('cc'); if(!cc.hidden && !cc.contains(e.target)) toggleCC(false); });
  $('bright').addEventListener('input', function(){ $('dim').style.opacity = ((100 - this.value) / 100 * 0.75).toFixed(2); });

  /* ---------- sheets ---------- */
  var lastFocus = null;
  function openSheet(id){
    toggleCC(false); hideNote();
    lastFocus = document.activeElement;
    var el = $(id); el.hidden = false;
    if(id !== 'appWin' && window.SFX) SFX.open();
    var x = el.querySelector('[data-close]'); if(x) x.focus();
  }
  function closeSheets(){
    ['folder','store'].forEach(function(id){ $(id).hidden = true; });
    var aw = $('appWin');
    if(!aw.hidden){
      if(reduce || !location.hash.startsWith('#phone')){ aw.hidden = true; }
      else { if(window.SFX) SFX.close(); $('win').classList.add('closing'); clearTimeout(closeT); closeT = setTimeout(function(){ aw.hidden = true; $('win').classList.remove('closing'); }, 280); }
    }
    clearInterval(shotT);
    if(lastFocus && lastFocus.focus && !lastFocus.closest('[hidden]')) lastFocus.focus({preventScroll:true});
    lastFocus = null;
  }
  function visitApp(id){
    location.hash = 'phone/' + id;
    history.replaceState({fromPhone:true}, '', location.href);
  }
  function dismiss(){
    if (location.hash.startsWith('#phone/')) {
      if (history.state?.fromPhone) history.back();
      else location.hash = 'phone';
    } else closeSheets();
  }
  document.querySelectorAll('.scrim').forEach(function(s){
    s.addEventListener('click', function(e){ if(e.target === s || e.target.closest('[data-close]')) dismiss(); });
  });
  $('foldBtn').addEventListener('click', function(){ visitApp('folder'); });
  $('storeBtn').addEventListener('click', function(){ visitApp('store'); });

  /* ---------- an app opens like an app: zooms out of its icon, runs full screen ---------- */
  var shotT = 0, closeT = 0;
  function el(tag, cls, txt){ var e = document.createElement(tag); if(cls) e.className = cls; if(txt != null) e.textContent = txt; return e; }
  function svgIcon(path, stroke){
    return '<svg viewBox="0 0 24 24" fill="none" stroke="' + (stroke || '#fff') + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
  }
  var TINT = {fa:'#FF6B4F', ci:'#6E9BFF', hr:'#35D6B4', se:'#4FE0A0', cr:'#F672B4', rp:'#9C8FFF', nr:'#FF3DF2'};
  var CHEV = '<svg class="chev" viewBox="0 0 9 15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 1.5l6 6-6 6"/></svg>';
  var TICK = '<span class="ok"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg></span>';
  var ICO = {
    home:'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
    shots:'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM10 18h4',
    stack:'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5',
    get:'M12 3v12M7 10l5 5 5-5M4 20h16',
    share:'M12 3v13M7 8l5-5 5 5M5 12v8h14v-8',
    signal:'M2 20h.01M7 20v-4M12 20v-8M17 20V8M22 4v16',
    queue:'M4 6h16M4 12h16M4 18h10',
    store:'M6 7h12l-1 13H7zM9 7a3 3 0 0 1 6 0',
    play:'M7 4l13 8-13 8z',
    read:'M4 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H4zM20 5h-5a3 3 0 0 0-3 3'
  };
  var STACKC = ['#0A84FF','#5E5CE6','#FF9F0A','#30D158','#FF375F','#64D2FF'];

  function mockFor(id){
    if(id === 'ci') return '<div class="ax-mock" style="--mbg:linear-gradient(160deg,#1D3FA8,#0E1F57)"><div class="am">'
      + '<span class="am-k">Morning shift · Site A</span><span class="am-big">08:59</span>'
      + '<div class="am-row"><span class="grow"><b>PIN</b><small>4 digits, entered</small></span>' + TICK + '</div>'
      + '<div class="am-row"><span class="grow"><b>Geofence</b><small>Inside the site boundary</small></span>' + TICK + '</div>'
      + '<div class="am-row"><span class="grow"><b>Face</b><small>Matched on the phone</small></span>' + TICK + '</div>'
      + '<button class="am-btn" type="button" data-clockin>Clock in</button></div></div>';
    if(id === 'se') return '<div class="ax-mock" style="--mbg:#0F1A14"><div class="am">'
      + '<span class="am-k">All systems · last 24 h</span>'
      + '<div class="am-tiles"><div><b>6</b><small>APIs</small></div><div><b>99.9%</b><small>uptime</small></div><div><b>1</b><small>slow</small></div></div>'
      + ['POST /auth/login|142 ms|','POST /sync|211 ms|','GET /inspections|98 ms|','GET /reports|1.2 s|warn'].map(function(r){ r = r.split('|');
          return '<div class="am-row"><span class="am-dot ' + r[2] + '"></span><span class="grow"><b style="font-family:var(--mono);font-size:13px">' + r[0] + '</b></span><span style="color:rgba(255,255,255,.6);font-size:13px">' + r[1] + '</span></div>'; }).join('')
      + '<div class="am-gem">✦ <b>Gemini</b> drafted 6 test cases for <span style="font-family:var(--mono)">POST /sync</span>. Ready for review.</div></div></div>';
    if(id === 'cr') return '<div class="ax-mock" style="--mbg:#1E0F18"><div class="am">'
      + '<span class="am-k">Pipeline · this week</span>'
      + '<div class="am-tiles"><div><b>12</b><small>new</small></div><div><b>7</b><small>followed up</small></div><div><b>3</b><small>enrolled</small></div></div>'
      + [['Meta','#1877F2','Enquiry · Class 11 Physics','WhatsApp sent ✓✓'],['Google','#EA4335','Enquiry · NEET crash course','Follow-up 2'],['Website','#5A5852','Callback request','New'],['Meta','#1877F2','Enquiry · JEE batch','Enrolled']].map(function(r){
          return '<div class="am-row"><span class="am-src" style="background:' + r[1] + '">' + r[0] + '</span><span class="grow"><b>' + r[2] + '</b><small>Traced to its ad</small></span><span class="am-tick">' + r[3] + '</span></div>'; }).join('')
      + '</div></div>';
    if(id === 'rp') return '<div class="ax-mock" style="--mbg:#120F2B"><div class="am">'
      + '<div class="am-live"><span class="tag"><i></i>LIVE</span><b>Mock test 12.<br>Physics.</b></div>'
      + '<span class="am-pill">Weak wifi · audio first, video catches up</span>'
      + '<div class="am-row"><span class="grow"><b>Chemistry · 4:00 PM</b><small>Up next · JEE batch</small></span></div>'
      + '<div class="am-row"><span class="grow"><b>Kinematics</b><small>Recorded · saved for offline</small></span></div></div></div>';
    if(id === 'nr') return '<div class="ax-mock" style="--mbg:#05010A"><div class="am-neon"><small>RAIN DISTRICT</small><b>NEON<br>RUNNER</b><a href="game/">PLAY</a></div></div>';
    return '';
  }

  function openApp(id, from){
    var a = APPS[id]; if(!a) return;
    clearTimeout(closeT);
    var win = $('win'); win.classList.remove('closing'); win.textContent = '';
    win.style.setProperty('--t', a.t); win.style.setProperty('--tint', TINT[id] || '#fff');
    var store = (a.links || [])[0];
    var iconHTML = a.icon ? '<img src="' + a.icon + '" alt="">' : svgIcon(a.path, a.stroke);
    var t = new Date().toLocaleTimeString([], {hour:'numeric', minute:'2-digit'}).replace(/\s?[AP]M$/i, '');

    var html = ''
      + '<div class="ax-sb" aria-hidden="true"><span>' + t + '</span><span class="isl"></span><span class="r"><svg viewBox="0 0 17 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="4.5" y="5.5" width="3" height="6.5" rx="1"/><rect x="9" y="3" width="3" height="9" rx="1"/><rect x="13.5" y="0" width="3" height="12" rx="1" opacity="' + (online ? 1 : .3) + '"/></svg><svg viewBox="0 0 25 12" style="width:25px"><rect x=".5" y=".5" width="21" height="11" rx="3" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="15" height="8" rx="1.5" fill="currentColor"/><rect x="23" y="4" width="1.5" height="4" rx=".7" fill="currentColor" opacity=".4"/></svg></span></div>'
      + '<div class="ax-nav" id="axNav"><button class="ax-back" type="button" data-close aria-label="Back to the home screen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>Home</button>'
      + '<span class="ax-navt" id="winTitle">' + a.name + '</span>'
      + (store ? '<a class="ax-act" href="' + store[1] + '" target="_blank" rel="noopener noreferrer" aria-label="Open in the ' + store[0] + '">' + svgIcon(ICO.share, 'currentColor') + '</a>' : '<span class="ax-act"></span>') + '</div>'
      + '<div class="ax-scroll" id="axScroll">'
      + '<div class="ax-large" id="axTop"><span class="ax-icon">' + iconHTML + '</span><div><h2>' + a.name + '</h2><small>' + a.kick + '</small>'
      + '<div class="ax-cta">' + (store ? '<a class="ax-pill" href="' + store[1] + '" target="_blank" rel="noopener noreferrer">GET</a><em>Free on<br>' + (a.links || []).map(function(l){ return l[0]; }).join(' &amp; ') + '</em>' : a.play ? '<a class="ax-pill" href="game/">PLAY</a><em>Runs in<br>your browser</em>' : '<em>Not on a<br>public store</em>') + '</div></div></div>'
      + (a.info ? '<div class="ax-info" role="list" tabindex="0">' + a.info.map(function(c){ return '<div class="ax-cell" role="listitem"><s>' + c[0] + '</s><b>' + c[1] + '</b><small>' + c[2] + '</small></div>'; }).join('') + '</div>' : '')
      + '<div id="axShots"><h4 class="ax-h">' + (a.shots ? 'Screens' : 'Preview · sample data') + (a.shots ? '<span>' + a.shots.length + ' screens · swipe</span>' : '') + '</h4>';
    if(a.shots){
      html += '<div class="ax-shots" tabindex="0" id="axStrip">' + a.shots.map(function(src, i){ return '<img src="' + src + '" alt="' + a.captions[i] + '" width="540" height="1206" loading="' + (i < 2 ? 'eager' : 'lazy') + '">'; }).join('') + '</div>'
        + '<div class="ax-dots" id="axDots">' + a.shots.map(function(_, i){ return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>';
    } else html += mockFor(id);
    html += '</div>'
      + '<div class="ax-story"><s>The problem I solved</s><h3>' + a.title + '</h3><p>' + a.body + '</p></div>';
    if(a.demo){
      html += '<div class="ax-label">Try it</div><div class="ax-group">'
        + '<div class="ax-row"><span class="ax-ri" style="--c:#34C759">' + svgIcon(ICO.signal) + '</span><span>Signal</span><button class="ax-switch" type="button" role="switch" id="axSignal" aria-checked="' + online + '" aria-label="Signal"><i></i></button></div>'
        + '<div class="ax-row"><span class="ax-ri" style="--c:#FF9F0A">' + svgIcon(ICO.queue) + '</span><span>Queued on the phone</span><b class="ax-q" id="axQ">' + (online ? 0 : 3) + '</b></div>'
        + '</div><div class="ax-foot" id="axQcap">' + (online ? 'Signal back. The queue sent itself. Nothing lost.' : 'No signal in the plant room. Inspections wait on the phone.') + '</div>';
    }
    html += '<div class="ax-label" id="axStack">Built with</div><div class="ax-chips">'
      + a.chips.map(function(c, i){ return '<span class="ax-chip"><i style="--c:' + STACKC[i % STACKC.length] + '">' + c.charAt(0) + '</i>' + c + '</span>'; }).join('')
      + '</div>';
    html += '<div class="ax-label" id="axGet">' + (a.play ? 'Play' : store ? 'Get it' : 'More') + '</div><div class="ax-group">';
    (a.links || []).forEach(function(l){
      html += '<a class="ax-row" href="' + l[1] + '" target="_blank" rel="noopener noreferrer"><span class="ax-ri" style="--c:#2C2D33"><i class="mk ' + l[2] + '"></i></span><span>' + l[0] + '</span>' + CHEV + '</a>';
    });
    if(a.play) html += '<a class="ax-row" href="game/"><span class="ax-ri" style="--c:#FF3DF2">' + svgIcon(ICO.play) + '</span><span>Play Neon Runner</span>' + CHEV + '</a>';
    html += '<a class="ax-row" href="#' + window.RGContent.slugs[id] + '"><span class="ax-ri" style="--c:#5A5852">' + svgIcon(ICO.read) + '</span><span>View in portfolio</span>' + CHEV + '</a>'
      + '</div><div class="ax-foot">' + a.kick + '</div></div>'
      + '<nav class="ax-tabs" aria-label="' + a.name + '"><span class="ax-ind" aria-hidden="true"></span>'
      + [['axTop','Overview',ICO.home],['axShots',a.shots ? 'Screens' : 'Preview',ICO.shots],['axStack','Stack',ICO.stack],['axGet',a.play ? 'Play' : 'Get',a.play ? ICO.play : ICO.get]].map(function(tb, i){
          return '<button class="ax-tab' + (i ? '' : ' on') + '" type="button" data-to="' + tb[0] + '">' + svgIcon(tb[2], 'currentColor') + tb[1] + '</button>'; }).join('')
      + '</nav><span class="ax-home" aria-hidden="true"></span>';
    win.innerHTML = html;

    /* it grows out of the icon that was tapped */
    $('appWin').hidden = false;
    if (document.documentElement.classList.contains('world')){
      win.querySelector('.ax-back').lastChild.textContent = 'Drive';
      win.querySelector('.ax-back').setAttribute('aria-label','Drive · return to Jaipur');
    }
    var r = from && from.getBoundingClientRect ? (from.querySelector('.ic') || from).getBoundingClientRect() : null;
    win.style.animation = 'none';
    if(r && r.width){ win.style.setProperty('--ox', (r.left + r.width / 2 - win.offsetLeft) + 'px'); win.style.setProperty('--oy', (r.top + r.height / 2 - win.offsetTop) + 'px'); }
    else { win.style.removeProperty('--ox'); win.style.removeProperty('--oy'); }
    void win.offsetWidth; win.style.animation = '';
    if(window.SFX) SFX.open();
    toggleCC(false); hideNote();
    lastFocus = document.activeElement;
    win.querySelector('[data-close]').focus({preventScroll: true});

    /* behaves like an app: the title moves to the bar, the tabs follow the page, screens page */
    var sc = $('axScroll'), nav = $('axNav'), tabs = win.querySelectorAll('.ax-tab'), ind = win.querySelector('.ax-ind');
    var marks = ['axTop','axShots','axStack','axGet'].map(function(k){ return $(k); });
    Array.prototype.forEach.call(sc.children, function(el, i){ el.style.setProperty('--i', Math.min(i, 10)); });
    var curTab = -1;
    function setTab(cur){
      if(cur === curTab) return; curTab = cur;
      tabs.forEach(function(tb, i){ tb.classList.toggle('on', i === cur); });
      var tb = tabs[cur]; if(ind && tb){ ind.style.width = tb.offsetWidth + 'px'; ind.style.transform = 'translateX(' + (tb.offsetLeft - 6) + 'px)'; }
    }
    requestAnimationFrame(function(){ setTab(0); });
    sc.addEventListener('scroll', function(){
      var on = sc.scrollTop > 40; nav.classList.toggle('scrolled', on); win.classList.toggle('scrolled', on);
      var cur = 0; marks.forEach(function(m, i){ if(m && m.offsetTop - 120 <= sc.scrollTop) cur = i; });
      if(sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4) cur = 3;
      setTab(cur);
    }, {passive: true});
    /* pull down from the top to put the app away, like a sheet */
    var y0 = null, dy = 0;
    sc.addEventListener('touchstart', function(e){ y0 = sc.scrollTop <= 0 ? e.touches[0].clientY : null; dy = 0; }, {passive: true});
    sc.addEventListener('touchmove', function(e){
      if(y0 === null) return;
      dy = e.touches[0].clientY - y0;
      if(dy <= 0){ win.style.transform = ''; win.classList.remove('drag'); return; }
      win.classList.add('drag');
      var k = Math.min(dy, 260); win.style.transform = 'translateY(' + (k * 0.55) + 'px) scale(' + (1 - k / 2600) + ')'; win.style.borderRadius = '40px';
    }, {passive: true});
    sc.addEventListener('touchend', function(){
      if(y0 === null) return; y0 = null; win.classList.remove('drag');
      if(dy > 120){ win.style.transform = ''; win.style.borderRadius = ''; win.querySelector('[data-close]').click(); return; }
      win.classList.add('spring'); win.style.transform = ''; win.style.borderRadius = '';
      setTimeout(function(){ win.classList.remove('spring'); }, 460);
    });
    tabs.forEach(function(tb){ tb.addEventListener('click', function(){ var m = $(tb.dataset.to); sc.scrollTop = m.id === 'axTop' ? 0 : m.offsetTop - 8; }); });
    var strip = $('axStrip');
    if(strip){
      var dots = $('axDots').children;
      strip.addEventListener('scroll', function(){
        var w = strip.firstElementChild.getBoundingClientRect().width + 12, k = Math.round(strip.scrollLeft / w);
        for(var i = 0; i < dots.length; i++) dots[i].classList.toggle('on', i === Math.min(k, dots.length - 1));
      }, {passive: true});
    }
    var sw = $('axSignal'); if(sw) sw.addEventListener('click', function(){ setSignal(!online); });
    var ck = win.querySelector('[data-clockin]');
    if(ck) ck.addEventListener('click', function(){ if(window.SFX) SFX.fence(); var tm = new Date().toLocaleTimeString([], {hour:'numeric', minute:'2-digit'}); ck.classList.add('done'); ck.textContent = 'Clocked in · ' + tm; });
  }
  document.querySelectorAll('[data-app]').forEach(function(b){ b.addEventListener('click', function(){ visitApp(b.dataset.app); }); });
  addEventListener('keydown', function(e){ if(e.key === 'Escape' && anySheet()){ toggleCC(false); dismiss(); } });

  /* ---------- notifications: the phone is alive ---------- */
  var NOTES = [['fa','v10.0.0 is live on the App Store and Google Play.'],['cr','Phase 1 is live for the client.'],
               ['ci','Morning shift. PIN, geofence and face checked.'],['nr','A shooter is hiding in here. Tap to play.'],['se','Gemini drafted the test cases.']];
  var ni = 0, noteT = 0, noteHide = 0, noteApp = 'fa';
  function anySheet(){ return !$('folder').hidden || !$('store').hidden || !$('appWin').hidden || !$('cc').hidden; }
  function showNote(){
    if(os.hidden || html.classList.contains('world') || anySheet() || document.hidden) return;
    var n = NOTES[ni % NOTES.length], a = APPS[n[0]]; ni++;
    noteApp = n[0];
    var ic = $('noteIc'); ic.style.setProperty('--t', a.t);
    ic.innerHTML = a.icon ? '<img src="' + a.icon + '" alt="">' : svgIcon(a.path, a.stroke);
    $('noteApp').textContent = a.name; $('noteMsg').textContent = n[1];
    $('note').inert = false; $('note').classList.add('on');
    if(window.SFX) SFX.notify();
    clearTimeout(noteHide); noteHide = setTimeout(hideNote, 3600);
  }
  function hideNote(){ $('note').inert = true; $('note').classList.remove('on'); }
  $('note').addEventListener('click', function(){ hideNote(); visitApp(noteApp); });
  function startNotes(){
    clearTimeout(noteT);
    if(!reduce && !ni) noteT = setTimeout(showNote, 5500);
  }

  /* ---------- the name decodes itself ---------- */
  function scramble(){
    var t = 'Rahul\nGupta.', ch = 'ｱｲｳｴｵｶｷｸｹ01#%&$<>/', n = $('name'), i = 0, N = 20;
    if(reduce){ n.textContent = t; return; }
    var id = setInterval(function(){
      i++; var k = Math.floor(t.length * i / N), s = '';
      for(var j = 0; j < t.length; j++) s += (j < k || t[j] === '\n') ? t[j] : ch[Math.floor(Math.random() * ch.length)];
      n.textContent = i >= N ? t : s;
      if(i >= N) clearInterval(id);
    }, 45);
  }

  window.RG = {
    reduce: reduce, APPS: APPS,
    openApp: openApp, openSheet: openSheet, sheetOpen: anySheet,
    setSignal: function(on){ if(on !== online) setSignal(on, true); },
    toHome: function(){ location.hash = 'phone'; },
    closePhone: function(){ closeSheets(); toggleCC(false); hideNote(); clearInterval(noteT); },
    showPhone: function(){
      $('phoneHome').classList.add('arrive');
      document.querySelector('.dock').classList.add('arrive');
      if (!$('name').dataset.ready) { scramble(); $('name').dataset.ready = '1'; }
      startNotes();
    }
  };
  $('exploreBtn').onclick = function(){ location.hash = 'world'; };
  $('leave').onclick = $('replay').onclick = function(){ location.hash = 'portfolio'; };
  /* every tap on a button or link makes the phone's click */
  document.addEventListener('click', function(e){
    var t = e.target.closest && e.target.closest('button, a, [role="button"]');
    if(t && !t.hasAttribute('data-snd') && window.SFX) SFX.tap();
  }, true);
  /* sound on / off, from any of the three switches */
  if(window.SFX){
    document.querySelectorAll('[data-snd]').forEach(function(b){
      b.addEventListener('click', function(e){ e.stopPropagation(); SFX.toggle(); b.blur(); });
    });
    SFX.onChange(function(m){
      document.querySelectorAll('[data-snd]').forEach(function(b){
        b.classList.toggle('off', m); b.setAttribute('aria-pressed', String(!m));
        b.setAttribute('aria-label', m ? 'Sound off. Turn it on' : 'Sound on. Turn it off');
        var tx = b.querySelector('.snd-tx'); if(tx) tx.textContent = m ? 'Sound off' : 'Sound on';
      });
    });
  }

  /* the easter egg survives the redesign: type neon */
  var buf = '';
  addEventListener('keydown', function(e){
    if(e.target.matches && e.target.matches('input,textarea')) return;
    buf = (buf + (e.key || '')).slice(-4).toLowerCase();
    if(buf === 'neon') location.href = 'game/';
  });
})();
