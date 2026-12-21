// Fixed 120 Hz arcade model. Speeds are scene units per second, angles in radians.
const rides = {
  //      top speed, pull, peak yaw, lateral grip, brake
  rover: [32, 34, 2.55, 11, 61],
  racer: [40, 40, 2.62, 13, 68],
  truck: [29, 27, 2.15, 9, 51],
  hover: [36, 39, 2.75, 6, 58]
};
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
const approach = (a, b, amount) => a + clamp(b - a, -amount, amount);
const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

export function drive(car, ride, throttle, steering, boost, drift, dt){
  const [limit, pull, yaw, grip, brake] = rides[ride] || rides.rover;
  const air = car.y > car.floor + 0.18 && ride !== 'hover';
  const speed = Math.abs(car.vf);
  car.turn += (steering - car.turn) * (1 - Math.exp(-dt * (steering ? 11 : 16)));
  // Ease off steering lock at speed, but maintain control during a powerslide.
  const rate = yaw * (drift ? 1.19 : 1) / (1 + speed * speed * (drift ? 0.00019 : 0.00045));
  car.a = angle(car.a + car.turn * rate * clamp(car.vf / 7, -1, 1) * (air ? 0.28 : 1) * dt);
  const fx = -Math.sin(car.a), fz = -Math.cos(car.a);
  let forward = car.vx * fx + car.vz * fz;
  let side = car.vz * fx - car.vx * fz;
  const prev = forward;
  if (!air){
    const top = throttle > 0 ? limit * (boost ? 1.45 : 1) : 14;
    const desired = throttle * top;
    const accel = throttle === 0 ? 4 + speed * 1.12
      : forward * desired < 0 ? brake
      : throttle < 0 ? 22
      : speed > Math.abs(desired) ? 27
      : pull * (boost ? 1.4 : 1) * (1 - 0.45 * speed / top);
    forward = approach(forward, desired, dt * accel);
    side *= Math.exp(-dt * (drift ? 2.3 : grip));
  }
  car.slip = side;
  car.vx = fx * forward - fz * side;
  car.vz = fz * forward + fx * side;
  car.acc = (forward - prev) / dt;
  car.vf = forward;
}

// Static navigation grid. Expand obstacle radii by the size of the car before
// searching. A final visibility pass replaces grid steps with straight runs.
export function createNavigator(width, depth, boundary, solids, radius){
  const stride = 2, cols = width / stride + 1, rows = depth / stride + 1;
  const obstacles = solids.filter(s => s.h > 0.9);
  const cells = Array.from({length: rows * cols}, (_, i) => {
    const x = (i % cols) * stride - width / 2, z = Math.floor(i / cols) * stride - depth / 2;
    return {x, z, i, clear: boundary(x,z) < -radius - 1};
  });
  for (const s of obstacles){
    const r = s.r + radius + 0.85;
    for (const c of cells){
      const x = c.x - s.x, z = c.z - s.z;
      if (x*x + z*z < r*r) c.clear = false;
    }
  }
  function nearby(goal){
    let best = null, d = Infinity;
    for (const c of cells){
      if (!c.clear) continue;
      const dx = goal.x - c.x, dz = goal.z - c.z, dd = dx*dx + dz*dz;
      if (dd < d){ d = dd; best = c; }
    }
    return best;
  }
  function visible(a,b){
    const dx = b.x - a.x, dz = b.z - a.z, lengthSq = dx*dx + dz*dz || 1;
    for (const s of obstacles){
      const t = clamp(((s.x - a.x)*dx + (s.z - a.z)*dz) / lengthSq, 0, 1);
      const x = a.x + t*dx - s.x, z = a.z + t*dz - s.z;
      if (x*x + z*z < (s.r + radius + 0.7)**2) return false;
    }
    return true;
  }
  return function plan(start, goal){
    if (visible(start,goal)) return [goal];
    const from = nearby(start), to = nearby(goal);
    if (!from || !to) return [];
    const frontier = [from];
    for (const c of cells){ c.cost = Infinity; c.prev = null; }
    from.cost = from.score = 0;
    while (frontier.length){
      let k = 0;
      for (let i = 1; i < frontier.length; i++) if (frontier[i].score < frontier[k].score) k = i;
      const u = frontier[k];
      frontier[k] = frontier[frontier.length - 1]; frontier.pop();
      if (u === to) break;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++){
        const v = cells[u.i + dx + cols*dz];
        if (!v?.clear || u === v) continue;
        const cost = u.cost + stride * (dx && dz ? Math.SQRT2 : 1);
        if (cost >= v.cost) continue;
        if (!Number.isFinite(v.cost)) frontier.push(v);
        v.cost = cost; v.score = cost + dist(v, to); v.prev = u;
      }
    }
    if (!Number.isFinite(to.cost)) return [];
    const route = [];
    for (let n = to; n; n = n.prev) route.push({x:n.x, z:n.z});
    if (visible(to,goal)) route.unshift(goal);
    const result = [];
    let anchor = start;
    while (route.length){
      let i = 0;
      while (i < route.length - 1 && !visible(anchor, route[i])) i++;
      anchor = route[i]; route.length = i; result.push(anchor);
    }
    return result;
  };
}

export function autopilot(car, path, dt){
  while (path.length && dist(car,path[0]) < (path.length > 1 ? 0.8 : 0.55)) path.shift();
  if (!path.length){
    car.vx = car.vz = car.vf = car.slip = car.turn = car.acc = 0;
    return false;
  }
  const p = path[0], dx = p.x - car.x, dz = p.z - car.z, d = Math.hypot(dx,dz);
  const delta = angle(Math.atan2(-dx,-dz) - car.a);
  car.turn = clamp(delta * 2, -1, 1);
  car.a = angle(car.a + clamp(delta, -2.8*dt, 2.8*dt));
  const desired = Math.min(29, Math.sqrt(82*d)) * Math.max(0, Math.cos(delta)) ** 3;
  const speed = approach(car.vf, desired, (desired < car.vf ? 65 : 34)*dt);
  car.acc = (speed - car.vf) / dt;
  car.vf = speed; car.slip = 0;
  car.vx = -Math.sin(car.a) * speed;
  car.vz = -Math.cos(car.a) * speed;
  return true;
}
