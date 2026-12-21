// Local demonstration only. The inspection IDs are stable across retries and reloads.
const key = 'rg-delivery-v1';
const titles = ['FireArrest · Offline inspections', 'Sync race · Packet delivery', 'Deployment run', 'Free drive'];
const routes = [
  [],
  [
    [32, -57, 'Collect two packets at Sentinel'],
    [0, -91, 'Deliver to the signal tower'],
    [-32, -15, 'Retry at ClockedIn']
  ],
  [
    [0, -42, 'Pick up the Flutter build'],
    [32, -57, 'Run tests at Sentinel'],
    [32, -29, 'Fix the failed face check'],
    [0, 54, 'Release at the app stores']
  ]
];
const results = [
  ['Three inspections delivered.', 'That’s what I build for a living. In FireArrest, an inspector can close the app in a basement. Drift keeps the work on the phone until the sync engine can send it.', '#firearrest', 'See how FireArrest works'],
  ['Two packets. One retry.', 'The first packet arrived but its receipt got lost. You retried both packets with their original IDs. The receiver ignored the duplicate and saved the missing packet.', '#sentinel', 'Read about API monitoring'],
  ['You shipped the app.', 'From the first offline inspection to a tested release, you’ve driven through my work as a Mobile Lead. Have a mobile project in mind?', '#contact', 'Contact Rahul']
];

export function createMissions({state, records, car, toast, aim, stop, found, places}){
  const el = id => document.getElementById(id);
  const button = el('guide'), dialog = el('finish');
  let stage = 0, step = 0, elapsed = 0, best = 0, auto = false, running = false;
  let target, lastGoal, pending = [], received = new Set();
  function save(){
    try {
      localStorage.setItem(key, JSON.stringify({
        collected: records.filter(r => r.got).map(r => r.i), sent: state.sent,
        stage, step, elapsed, best, running, pending, received:[...received]
      }));
    } catch {} // Storage may be disabled. The current drive still works.
  }
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (data && routes.concat([[]])[data.stage]?.length >= data.step && Array.isArray(data.collected)){
      for (const r of records) if (data.collected.includes(r.i)){
        r.got = true; r.t = 1; r.g.visible = false;
      }
      const total = records.filter(r => r.got).length;
      state.sent = Math.min(total, data.sent);
      state.queue = total - state.sent;
      stage = data.stage; step = data.step; best = data.best; elapsed = data.elapsed;
      running = data.running; pending = data.pending; received = new Set(data.received);
    }
  } catch {}
  function cancelGuide(){
    if (auto) stop();
    auto = false;
    lastGoal = null;
  }
  function complete(){
    cancelGuide();
    const [title, lesson, href, label] = results[stage];
    el('stage').textContent = 'Mission ' + (stage + 1) + ' of 3 complete';
    el('resultTitle').textContent = title;
    el('lesson').textContent = lesson;
    el('caseLink').href = href;
    el('caseLink').textContent = label;
    if (stage === 1){
      best = best ? Math.min(best, elapsed) : elapsed;
      el('stage').textContent += ' · ' + elapsed.toFixed(1) + 's';
    }
    stage++; step = 0; elapsed = 0; running = false;
    save();
    el('continue').textContent = stage < 3 ? 'Next · ' + titles[stage].split(' · ')[0] : 'Keep exploring';
    dialog.showModal();
    window.SFX?.unlock();
  }
  el('continue').onclick = () => dialog.close();
  el('caseLink').onclick = () => dialog.close();
  function goal(){
    if (stage === 0){
      const r = [records[0], records[2], records[1]].find(item => !item.got);
      if (r) return [r.x, r.z, 'Collect inspections · ' + (state.sent + state.queue) + '/3'];
      return [-32, -96, state.syncing > 0 ? 'Syncing inspections…' : 'Exit through the signal tunnel'];
    }
    if (stage < 3) return routes[stage][step];
    const next = places.find(p => !found.has(p.id));
    return next ? [next.x,next.z,'Find ' + next.name, next.id] : null;
  }
  button.onclick = () => {
    button.blur();
    if (auto){ cancelGuide(); return; }
    if (stage === 3 && !goal()){
      stage = 1; step = 0; elapsed = 0;
      received.clear(); pending = [];
      save();
    }
    auto = true;
    lastGoal = null;
  };
  function advance(){
    let message;
    if (stage === 1){
      if (step === 0){
        pending = ['A','B']; received.clear();
        message = 'Packets A and B queued. The clock starts now.';
        running = true;
      } else if (step === 1){
        received.add(pending[0]); // The connection drops before acknowledgement.
        message = 'Signal lost before receipt. Retry both packets.';
      } else {
        for (const id of pending) received.add(id);
        pending = [];
        if (received.size !== 2) return;
      }
    } else {
      message = ['Build ready. Time to test.', 'Test failed. Check face framing at Sublime HR.', 'Framing fixed. Tests passed.'][step];
    }
    if (++step === routes[stage].length) { complete(); return; }
    save();
    window.SFX?.pickup();
    toast(message, 2200, false, step === 2 ? 'warn' : 'task');
  }
  const write = (id, value) => {
    if (el(id).textContent !== value) el(id).textContent = value;
  };
  function tick(dt){
    if (running) elapsed += dt;
    if (stage === 0 && state.sent === 3) complete();
    else if (stage === 1 || stage === 2){
      const [x,z] = goal();
      if (Math.hypot(car.x-x, car.z-z) < 4.5) advance();
    }
    target = goal();
    if (stage === 3 && lastGoal && target?.[3] !== lastGoal[3]) cancelGuide();
    if (auto && target && !dialog.open && (!lastGoal || target[0] !== lastGoal[0] || target[1] !== lastGoal[1])){
      aim(...target);
      lastGoal = target;
    }
    const suffix = running ? ' · ' + Math.floor(elapsed) + 's' : stage === 3 && best ? ' · Best sync ' + best.toFixed(1) + 's' : '';
    write('objective', titles[stage] + suffix);
    write('checkpoint', target ? target[2] : 'All places found');
    write('guide', auto ? 'Stop' : target ? 'Auto-drive' : 'Race again');
  }
  function replay(){
    cancelGuide();
    stage = step = elapsed = 0;
    running = false;
    received.clear();
    pending = [];
    Object.assign(state, {sent:0, queue:0, syncing:0, syncN:0, synced:0, warned:false});
    for (const record of records) record.reset();
    save();
  }
  return {tick, save, cancelGuide, replay, get finished(){return stage === 3;}, get target(){return target;}, get open(){return dialog.open;}};
}
