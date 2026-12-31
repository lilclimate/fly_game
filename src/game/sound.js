let waterfall, flow, ctx, motor, wind, tone, pan;
export function unlock() {
  if (!ctx) {
    ctx = new AudioContext();
    pan = ctx.createStereoPanner();
    pan.connect(ctx.destination);
    motor = ctx.createGain();
    motor.gain.value = 0;
    motor.connect(pan);
    tone = ctx.createOscillator();
    tone.type = "triangle";
    tone.connect(motor);
    tone.start();
    wind = ctx.createGain();
    wind.gain.value = 0;
    wind.connect(ctx.destination);
    let buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate),
      a = buf.getChannelData(0),
      v = 0;
    for (let i = 0; i < a.length; i++)
      a[i] = v = 0.95 * v + 0.05 * (Math.random() * 2 - 1);
    let src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(wind);
    waterfall = ctx.createPanner();
    waterfall.refDistance = 95;
    waterfall.panningModel = "HRTF";
    flow = ctx.createGain();
    flow.gain.value = 0;
    src.connect(flow).connect(waterfall).connect(ctx.destination);
    src.start();
  }
  ctx.resume();
}
export function click(volume) {
  if (!ctx) return;
  let o = ctx.createOscillator(),
    g = ctx.createGain();
  o.frequency.value = 460;
  o.connect(g);
  g.connect(ctx.destination);
  g.gain.value = volume * 0.06;
  g.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + 0.09);
  o.start();
  o.stop(ctx.currentTime + 0.1);
}
export function mix(f, opt, angle, distance) {
  if (!ctx) return;
  let t = ctx.currentTime,
    v = f ? opt.volume * (f.cockpit && f.id === 2 ? 0.45 : 1) : 0;
  flow.gain.setTargetAtTime(v * opt.wind * 0.65, t, 0.23);
  if (f) {
    let a = f.yaw + angle,
      x = 37000 - f.x,
      z = 30000 - f.z;
    waterfall.positionX.setTargetAtTime(
      x * Math.cos(a) + z * Math.sin(a),
      t,
      0.1,
    );
    waterfall.positionY.setTargetAtTime(120 - f.y, t, 0.1);
    waterfall.positionZ.setTargetAtTime(
      z * Math.cos(a) - x * Math.sin(a),
      t,
      0.1,
    );
  }
  motor.gain.setTargetAtTime(
    f?.id
      ? (v * opt.engine * (f.ground ? 0.15 : 0.095)) / Math.max(0.6, distance)
      : 0,
    t,
    0.15,
  );
  pan.pan.setTargetAtTime(Math.sin(angle) * 0.65, t, 0.1);
  tone.frequency.setTargetAtTime(
    f ? (f.id === 1 ? 47 : 28) + f.v * 1.7 : 50,
    t,
    0.12,
  );
  wind.gain.setTargetAtTime(
    f
      ? v *
          opt.wind *
          (0.05 + f.v * 0.006 + ([2, 3].includes(f.weather) ? 0.2 : 0))
      : 0,
    t,
    0.18,
  );
}
