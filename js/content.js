// Shared project data for the portfolio, phone and driving world.
(() => {
  const apps = {
    fa:{name:'FireArrest', info:[['Role','Lead','developer'],['Flutter','v7 → v10','after native v1–v6'],['Platform','iOS · Android','one codebase'],['Mode','Offline','first'],['Stack','Flutter','Bloc · Drift']], t:'#C8361F', icon:'assets/icons/app-firearrest.png',
      kick:'Lead developer · v10 · iOS & Android', title:'Inspections that survive the basement.',
      body:'Inspectors lose signal in plant rooms. A lost inspection means a second site visit. I built the offline database and the sync engine behind it.',
      chips:['Flutter','Bloc','Drift','WorkManager'], demo:true,
      shots:['assets/shots/firearrest-4.jpg','assets/shots/firearrest-2.jpg','assets/shots/firearrest-6.jpg','assets/shots/firearrest-5.jpg','assets/shots/firearrest-1.jpg','assets/shots/firearrest-3.jpg'],
      links:[['App Store','https://apps.apple.com/us/app/firearrest/id1503296820','appstore'],['Google Play','https://play.google.com/store/apps/details?id=com.firearrest','googleplay']]},
    ci:{name:'ClockedIn', info:[['Role','Core','developer'],['Checks','3','site · beacon · you'],['Platform','iOS · Android','Flutter'],['Apps','2','Mobile · MyClockedIn']], t:'#2F6BFF', icon:'assets/icons/app-clockedin.png',
      kick:'Core developer · ClockedIn Mobile · MyClockedIn', title:'Clock-ins that hold up later.',
      body:'Shifts start on sites and in warehouses, not at desks. A site can ask for three checks. You are inside the site. You are next to its Bluetooth beacon. It is really you.',
      chips:['Flutter','GetX','Bluetooth beacons','Geolocator','local_auth'], rebuilt:true,
      shots:['assets/shots/clockedin-1.jpg','assets/shots/clockedin-2.jpg','assets/shots/clockedin-3.jpg','assets/shots/clockedin-4.jpg'],
      links:[['App Store','https://apps.apple.com/us/app/clockedin-mobile/id6474187808','appstore'],['Google Play','https://play.google.com/store/apps/details?id=com.mobile.clockedin','googleplay']]},
    hr:{name:'Sublime HR', info:[['Role','Feature','developer'],['Face','On-device','match + anti-spoof'],['Platform','iOS · Android','Flutter'],['Models','TFLite','ONNX'],['Shipped as','4 apps','one HR product']], t:'#14A38B', icon:'assets/icons/app-sublimehr.png',
      kick:'Feature developer · Sublime HR', title:'The face stays on the phone.',
      body:'Face matching and an anti-spoof check both run on the handset. If the framing is off, the app coaches the person instead of failing them.',
      chips:['Flutter','ObjectBox','TFLite','ONNX'],
      shots:['assets/shots/hrm-4.jpg','assets/shots/hrm-2.jpg','assets/shots/hrm-5.jpg','assets/shots/hrm-1.jpg','assets/shots/hrm-3.jpg'],
      links:[['App Store','https://apps.apple.com/us/app/sublime-hr/id6811366878','appstore'],['Google Play','https://play.google.com/store/apps/details?id=com.sublimity.sublimehr','googleplay']]},
    pw:{name:'PosWave People', info:[['Role','Core','developer'],['GPS','Shift only','stops at clock-out'],['Platform','iOS · Android','Flutter'],['Beacons','Built in','clock-in check']], t:'#DD0302', icon:'assets/icons/app-poswave.png',
      kick:'Core developer · HR and attendance', title:'Tracked on shift. Not after.',
      body:'Some staff work away from one site. I built GPS tracking that starts at clock-in and stops at clock-out. Points save on the phone first, then upload in batches.',
      chips:['Flutter','GetX','Foreground service','Geolocator','Beacons'], rebuilt:true,
      shots:['assets/shots/poswave-1.jpg','assets/shots/poswave-2.jpg','assets/shots/poswave-3.jpg'],
      links:[['App Store','https://apps.apple.com/au/app/poswave-people/id6820889100','appstore'],['Google Play','https://play.google.com/store/apps/details?id=com.poswave.people','googleplay']]},
    ww:{name:'WeWeed', info:[['Role','Flutter','developer'],['For','Gardeners','UK community'],['Platform','iOS · Android','Flutter'],['Payments','Apple IAP','memberships']], t:'#769656', icon:'assets/icons/app-weweed.png',
      kick:'Flutter developer · community app', title:'A gardening community, in an app.',
      body:'WeWeed is a UK directory for women gardeners. I turned its website into a store-ready app, with push notifications, Apple memberships and recovery when a page crashes.',
      chips:['Flutter','WebView','StoreKit','Firebase'],
      shots:['assets/shots/weweed-1.jpg','assets/shots/weweed-2.jpg','assets/shots/weweed-3.jpg','assets/shots/weweed-4.jpg'],
      links:[['App Store','https://apps.apple.com/gb/app/weweed/id6844052505','appstore'],['Google Play','https://play.google.com/store/apps/details?id=com.weweed.app','googleplay']]},
    se:{name:'Sentinel', info:[['Type','Internal','team tool'],['AI','Gemini','drafts tests'],['Watches','APIs','uptime · latency']], t:'#1F8F4E', path:'M3 12h4l2-5 4 10 2-5h6',
      kick:'Internal tool', title:'APIs watched. Tests drafted.',
      body:'API monitoring for the team, with a Gemini assistant that drafts test cases and docs. A plain form stays a plain form.',
      chips:['Gemini API','Python']},
    cr:{name:'WhatsApp CRM', info:[['Type','Client','build'],['Status','Phase 1','live'],['Leads from','3','Meta · Google · web'],['Follow-up','WhatsApp','automated'],['Ad spend','Synced','Meta · Google']], t:'#C2367A', path:'M4 5h16l-6 7v6l-4 2v-8z',
      kick:'Client build · Phase 1 live', title:'Every sale traced to its ad.',
      body:'Leads from Meta ads, Google Ads and the website land in one place. Follow-ups go out on WhatsApp. Ad spend comes in too, so each lead shows what it cost.',
      chips:['Next.js','React','Postgres','WhatsApp','Meta Ads','Google Ads'], rebuilt:true,
      shots:['assets/shots/crm-1.jpg','assets/shots/crm-2.jpg','assets/shots/crm-3.jpg']},
    rp:{name:'Rankplus', info:[['Type','Client','app'],['For','JEE · NEET','students'],['Status','Paused','for a rebrand'],['Stack','Flutter','Firebase']], t:'#5B4BDB', path:'M3 9l9-5 9 5-9 5zM7 11v5c3 2 7 2 10 0v-5',
      kick:'Pulled from Play for a rebrand', title:'Live lectures on patchy wifi.',
      body:'Live lectures and mock tests for JEE and NEET students on cheap phones and patchy home wifi. The client pulled it from Play for a rebrand.',
      chips:['Flutter','Firebase','Razorpay']},
    nr:{name:'Neon Runner', info:[['Type','Side','project'],['Engine','None','raw three.js'],['Runs','In a tab','no install']], t:'#22093A', path:'M12 3v5M12 16v5M3 12h5M16 12h5M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', stroke:'#FF3DF2',
      kick:'Side project', title:'A shooter in a browser tab.',
      body:'First-person, three.js, no engine. Type neon anywhere on this site to jump in.',
      chips:['three.js','WebGL'], play:true}
  };

  const slugs = {
    fa: 'firearrest', ci: 'clockedin', hr: 'sublime-hr', pw: 'poswave-people', ww: 'weweed', se: 'sentinel',
    cr: 'funnel-crm', rp: 'rankplus', nr: 'neon-runner'
  };

  apps.fa.captions = [
    'Inspection pins on a site drawing', 'Dashboard with unsynced work', 'Task scheduler by project',
    'Company sign-in', 'Project list', 'Inspection pins in list view'
  ];
  apps.hr.captions = [
    'Leave request with available balance', 'Clock-in by branch and job', 'Employee profile',
    'Client sign-in', 'Branch selection'
  ];

  apps.ci.captions = [
    'Home before the shift', 'Pick the site', 'Beacon check at the site', 'Clocked in, with site and job'
  ];
  apps.pw.captions = [
    'On shift, with the timer running', 'Asking for location during the shift', 'Roster with shift offers and swaps'
  ];
  apps.ww.captions = ['Find a gardener', 'Event page', 'Garden owner profile', 'About the community'];
  apps.cr.captions = [
    'Enquiries with their source and campaign', 'What the ads and each lead cost', 'WhatsApp follow-ups, delivered and read'
  ];

  const published = [
    {name: apps.fa.name, app: 'fa', links: apps.fa.links},
    {name: 'ClockedIn Mobile', app: 'ci', links: apps.ci.links},
    {name: 'MyClockedIn', app: 'ci', links: [
      ['App Store', 'https://apps.apple.com/us/app/myclockedin/id717204344', 'appstore'],
      ['Google Play', 'https://play.google.com/store/apps/details?id=com.mtc.clockedin', 'googleplay']
    ]},
    {name: apps.hr.name, app: 'hr', links: apps.hr.links},
    {name: 'ClockedIn One', app: 'hr', icon: 'assets/icons/app-clockedinone.png', links: [
      ['App Store', 'https://apps.apple.com/us/app/clockedin-one/id6762593773', 'appstore'],
      ['Google Play', 'https://play.google.com/store/apps/details?id=com.clockedin.one', 'googleplay']
    ]},
    {name: 'Zaad HR', app: 'hr', icon: 'assets/icons/app-zaadhr.png', links: [
      ['App Store', 'https://apps.apple.com/us/app/zaad-hr/id6786253172', 'appstore'],
      ['Google Play', 'https://play.google.com/store/apps/details?id=com.zaadhr.basradelight', 'googleplay']
    ]},
    {name: apps.pw.name, app: 'pw', links: apps.pw.links},
    {name: apps.ww.name, app: 'ww', links: apps.ww.links}
  ];

  window.RGContent = {apps, slugs, published};
})();
