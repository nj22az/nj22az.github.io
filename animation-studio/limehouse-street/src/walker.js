// Autopilot that walks a route through the real collision code.
// Used by the automated tests (Node and browser) and by the in-app "Walk route" demo.
// It only produces input (a desired heading); movement goes through CollisionWorld.move.

export class RouteWalker {
  constructor(route, { arrive = 0.6, stuckTime = 4 } = {}) {
    this.route = route;
    this.i = 1; // route[0] is the start
    this.arrive = arrive;
    this.stuckTime = stuckTime;
    this.best = Infinity;
    this.sinceBest = 0;
    this.done = false;
    this.failed = null;
    this.reached = [];
  }

  /** Returns {yaw, forward} for this frame, or null when finished. */
  steer(body, dt) {
    if (this.done || this.failed) return null;
    const wp = this.route[this.i];
    const dx = wp.x - body.x;
    const dz = wp.z - body.z;
    const d = Math.hypot(dx, dz);
    if (d < this.arrive) {
      this.reached.push({ i: this.i, id: wp.id || null, x: body.x, z: body.z, y: body.y });
      this.i++;
      this.best = Infinity;
      this.sinceBest = 0;
      if (this.i >= this.route.length) {
        this.done = true;
        return null;
      }
      return this.steer(body, dt);
    }
    if (d < this.best - 0.05) {
      this.best = d;
      this.sinceBest = 0;
    } else {
      this.sinceBest += dt;
      if (this.sinceBest > this.stuckTime) {
        this.failed = { atWaypoint: this.i, id: wp.id || null, x: body.x, z: body.z, dist: d };
        return null;
      }
    }
    return { yaw: Math.atan2(dx, dz), forward: 1 };
  }
}

/** Run a walker to completion with a fixed time step (deterministic). */
export function simulateRoute(world, route, { speed = 3.2, dt = 1 / 60, maxTime = 400, onStep } = {}) {
  const start = route[0];
  const body = { x: start.x, z: start.z, y: world.heightAt(start.x, start.z) };
  const walker = new RouteWalker(route);
  let t = 0;
  let maxPen = 0;
  let minY = body.y;
  let voidSteps = 0;
  let crossed = 0;
  while (t < maxTime) {
    const cmd = walker.steer(body, dt);
    if (!cmd) break;
    const px = body.x;
    const pz = body.z;
    world.move(body, Math.sin(cmd.yaw) * speed * dt, Math.cos(cmd.yaw) * speed * dt);
    maxPen = Math.max(maxPen, world.penetration(body.x, body.z, 0.3));
    minY = Math.min(minY, body.y);
    if (world.heightAt(body.x, body.z) === null) voidSteps++;
    if (!world.segmentClear(px, pz, body.x, body.z)) crossed++;
    if (onStep) onStep(body, t);
    t += dt;
  }
  return { done: walker.done, failed: walker.failed, reached: walker.reached, time: t, maxPen, minY, voidSteps, crossed, body };
}
