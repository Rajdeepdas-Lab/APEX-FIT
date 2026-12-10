// APEX FIT - live 2D exercise animations. No video files needed: the figure is drawn in code.
// Usage: <ExerciseFigure id="squat" />   (ids are listed in EXERCISES below)
import React, { useEffect, useMemo, useRef, useState } from "react";

type Key = "t" | "a" | "e" | "h" | "k" | "x" | "j" | "fa" | "fe" | "fh" | "fk";
type Pose = Partial<Record<Key, number>>;
type V = [number, number];
export type Exercise = {
  id: string; name: string; category: string; muscles: string; tip: string;
  eq?: number; hang?: number; z?: number; props?: { bench?: number[]; bar?: number }; frames: Pose[];
};

export const EXERCISES: Exercise[] = [{"id":"dumbbell-deadlift","name":"Dumbbell deadlift","category":"Legs","muscles":"Hamstrings, glutes, back","tip":"Push hips back, keep the back flat.","eq":1,"frames":[{},{"t":70,"h":25,"k":-25,"x":-21}]},{"id":"burpee","name":"Burpee","category":"Full","muscles":"Full body","tip":"Move fast, land softly on the jump.","frames":[{"a":20,"e":60},{"t":50,"a":20,"h":75,"k":-110,"x":-30},{"t":63,"h":-63},{"t":50,"a":20,"h":75,"k":-110,"x":-30},{"a":170,"j":20}]},{"id":"mountain-climber","name":"Mountain climber","category":"Cardio","muscles":"Core, shoulders, legs","tip":"Hips low, drive the knees quickly.","frames":[{"t":63,"h":-63,"fh":20,"fk":-110},{"t":63,"h":20,"k":-110,"fh":-63,"fk":0}]},{"id":"push-up","name":"Push-up","category":"Upper","muscles":"Chest, triceps, core","tip":"Keep your body in one straight line.","frames":[{"t":63,"h":-63},{"t":80,"a":-90,"e":130,"h":-80,"x":9}]},{"id":"high-knees","name":"High knees","category":"Cardio","muscles":"Legs, heart","tip":"Lift the knees to hip height.","frames":[{"t":5,"a":-40,"e":90,"h":90,"k":-90,"fa":40,"fe":90,"fh":0,"fk":0},{"t":5,"a":40,"e":90,"h":0,"k":0,"fa":-40,"fe":90,"fh":90,"fk":-90}]},{"id":"jumping-jack","name":"Jumping jack","category":"Cardio","muscles":"Full body","tip":"Land softly and keep a steady rhythm.","z":0.82,"frames":[{},{"a":165,"h":22,"fa":-165,"fh":-22,"j":14}]},{"id":"run-in-place","name":"Run in place","category":"Cardio","muscles":"Legs, heart","tip":"Quick light steps, swing your arms.","frames":[{"t":10,"a":-40,"e":90,"h":70,"k":-90,"fa":50,"fe":90,"fh":-30,"fk":-30,"j":6},{"t":10,"a":50,"e":90,"h":-30,"k":-30,"fa":-40,"fe":90,"fh":70,"fk":-90,"j":6}]},{"id":"dumbbell-front-raise","name":"Dumbbell front raise","category":"Upper","muscles":"Front shoulders","tip":"Lift to shoulder height, no swinging.","eq":1,"frames":[{},{"a":90}]},{"id":"dumbbell-curl","name":"Dumbbell curl","category":"Upper","muscles":"Biceps","tip":"Elbows stay still beside your ribs.","eq":1,"frames":[{},{"e":140}]},{"id":"shoulder-press","name":"Shoulder press","category":"Upper","muscles":"Shoulders, triceps","tip":"Press up without arching your back.","eq":1,"z":0.82,"frames":[{"e":150},{"a":180}]},{"id":"bench-dips","name":"Bench dips","category":"Upper","muscles":"Triceps, chest","tip":"Elbows point back, shoulders stay down.","props":{"bench":[-35,54,56]},"frames":[{"a":-10,"h":70,"k":-70},{"a":-50,"e":55,"h":75,"k":-95}]},{"id":"pull-up","name":"Pull-up","category":"Upper","muscles":"Back, biceps","tip":"Pull your chest toward the bar.","hang":1,"props":{"bar":1},"frames":[{"a":180,"h":10,"k":-40},{"a":20,"e":160,"h":10,"k":-60}]},{"id":"bodyweight-squat","name":"Bodyweight squat","category":"Legs","muscles":"Quads, glutes","tip":"Sit back, chest up, knees over toes.","frames":[{"a":90},{"t":35,"a":90,"h":80,"k":-100,"x":-32}]},{"id":"lunge","name":"Lunge","category":"Legs","muscles":"Quads, glutes, balance","tip":"Drop straight down, front knee over ankle.","frames":[{"a":20,"e":100},{"a":20,"e":100,"h":60,"k":-60,"fh":-35,"fk":-45,"x":-20}]},{"id":"step-up","name":"Step-up","category":"Legs","muscles":"Quads, glutes","tip":"Drive through the heel of the top foot.","props":{"bench":[45,37,40]},"frames":[{"a":20,"e":90,"fh":0},{"a":20,"e":90,"h":75,"k":-75}]},{"id":"glute-bridge","name":"Glute bridge","category":"Legs","muscles":"Glutes, hamstrings","tip":"Squeeze at the top, ribs down.","frames":[{"t":-90,"a":90,"h":130,"k":-80},{"t":-110,"a":90,"h":115,"k":-81}]},{"id":"plank","name":"Plank","category":"Core","muscles":"Core, shoulders","tip":"Hips level, breathe steadily.","frames":[{"t":76,"e":90,"h":-76},{"t":78,"e":90,"h":-78}]},{"id":"crunch","name":"Crunch","category":"Core","muscles":"Abs","tip":"Lift the shoulders, do not pull your neck.","frames":[{"t":-85,"a":90,"h":130,"k":-80},{"t":-35,"a":90,"h":130,"k":-80}]},{"id":"bicycle-crunch","name":"Bicycle crunch","category":"Core","muscles":"Abs, obliques","tip":"Slow turns, elbow toward the opposite knee.","frames":[{"t":-55,"a":-110,"e":120,"h":150,"k":-110,"fh":95,"fk":0},{"t":-55,"a":-110,"e":120,"h":95,"k":0,"fh":150,"fk":-110}]},{"id":"bent-over-row","name":"Bent-over row","category":"Upper","muscles":"Back, biceps","tip":"Hinge forward, pull elbows to your hips.","eq":1,"frames":[{"t":70,"h":25,"k":-25,"x":-21},{"t":70,"a":-85,"e":85,"h":25,"k":-25,"x":-21}]},{"id":"triceps-extension","name":"Triceps extension","category":"Upper","muscles":"Triceps","tip":"Keep your elbows close to your ears.","eq":1,"z":0.8,"frames":[{"a":180,"e":150},{"a":180,"e":0}]},{"id":"goblet-squat","name":"Goblet squat","category":"Legs","muscles":"Quads, glutes, core","tip":"Hold the weight at your chest and sit down.","eq":1,"frames":[{"e":140},{"t":30,"e":140,"h":80,"k":-100,"x":-32}]},{"id":"jump-squat","name":"Jump squat","category":"Legs","muscles":"Quads, glutes, power","tip":"Squat, jump up and land softly.","frames":[{"a":-20},{"t":35,"a":90,"h":80,"k":-100,"x":-32},{"a":160,"j":26}]},{"id":"standing-knee-raise","name":"Standing knee raise","category":"Cardio","muscles":"Hip flexors, core","tip":"Stand tall and lift the knee to hip height.","frames":[{"a":-20,"e":60},{"a":-20,"e":60,"h":90,"k":-90,"fa":30,"fe":60}]},{"id":"sit-up","name":"Sit-up","category":"Core","muscles":"Abs","tip":"Curl up smoothly, do not yank your neck.","frames":[{"t":-88,"a":90,"h":130,"k":-80},{"t":15,"a":90,"h":130,"k":-80}]},{"id":"superman","name":"Superman","category":"Core","muscles":"Lower back, glutes","tip":"Lift arms and legs together, look at the floor.","frames":[{"t":88,"a":92,"h":-88},{"t":80,"a":108,"h":-102}]},{"id":"flutter-kicks","name":"Flutter kicks","category":"Core","muscles":"Lower abs, hip flexors","tip":"Small fast kicks, lower back flat.","frames":[{"t":-90,"a":90,"h":100,"fh":120},{"t":-90,"a":90,"h":120,"fh":100}]},{"id":"bird-dog","name":"Bird dog","category":"Core","muscles":"Core, back, balance","tip":"Reach opposite arm and leg, hips level.","frames":[{"t":70,"h":0,"k":-90},{"t":70,"a":88,"h":0,"k":-90,"fa":0,"fh":-85,"fk":0},{"t":70,"h":0,"k":-90},{"t":70,"a":0,"h":-85,"k":0,"fa":88,"fh":0,"fk":-90}]},{"id":"dead-bug","name":"Dead bug","category":"Core","muscles":"Deep core","tip":"Lower back stays pressed into the floor.","frames":[{"t":-90,"a":180,"fa":180,"h":180,"k":-90,"fh":180,"fk":-90},{"t":-90,"a":-90,"fa":180,"h":180,"k":-90,"fh":95,"fk":0},{"t":-90,"a":180,"fa":180,"h":180,"k":-90,"fh":180,"fk":-90},{"t":-90,"a":180,"fa":-90,"h":95,"k":0,"fh":180,"fk":-90}]},{"id":"leg-raise","name":"Leg raise","category":"Core","muscles":"Lower abs","tip":"Press your lower back into the floor.","frames":[{"t":-90,"a":90,"h":95},{"t":-90,"a":90,"h":172}]},{"id":"v-up","name":"V-up","category":"Core","muscles":"Abs, hip flexors","tip":"Reach hands to toes at the top.","frames":[{"t":-90,"a":-90,"h":95},{"t":-40,"a":80,"h":140}]}];

const KEYS: Key[] = ["t", "a", "e", "h", "k", "x", "j", "fa", "fe", "fh", "fk"];
const L = { t: 60, u: 38, f: 36, th: 50, sh: 50, hd: 11 };
const W = 260, H = 250, FLOOR = 235, BAR = 14, SEG = 900;
const C = { skin: "#e3a982", skinF: "#b9835f", shirt: "#2f5fd0", shirtF: "#1f3f94", short: "#16161a", shortF: "#0a0a0c", shoe: "#2b2f3a", shoeF: "#161922", hair: "#2a1d16" };
const R = (d: number) => (d * Math.PI) / 180;
const dn = (a: number): V => [Math.sin(R(a)), Math.cos(R(a))];
const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

const full = (f: Pose): Record<Key, number> => {
  const o: any = { t: 0, a: 0, e: 0, h: 0, k: 0, x: 0, j: 0, ...f };
  o.fa ??= o.a; o.fe ??= o.e; o.fh ??= o.h; o.fk ??= o.k;
  return o;
};

function pts(o: Record<Key, number>) {
  const hip: V = [o.x, 0], u: V = [Math.sin(R(o.t)), -Math.cos(R(o.t))], f: V = [Math.cos(R(o.t)), Math.sin(R(o.t))];
  const sh: V = [hip[0] + u[0] * L.t, hip[1] + u[1] * L.t];
  const hd: V = [sh[0] + u[0] * (L.hd + 7), sh[1] + u[1] * (L.hd + 7)];
  const arm = (A: number, E: number): V[] => {
    const p = dn(A), q = dn(A + E), el: V = [sh[0] + p[0] * L.u, sh[1] + p[1] * L.u];
    return [sh, el, [el[0] + q[0] * L.f, el[1] + q[1] * L.f]];
  };
  const leg = (A: number, K: number): V[] => {
    const p = dn(A), q = dn(A + K), kn: V = [hip[0] + p[0] * L.th, hip[1] + p[1] * L.th];
    return [hip, kn, [kn[0] + q[0] * L.sh, kn[1] + q[1] * L.sh]];
  };
  return { hip, sh, hd, u, f, na: arm(o.a, o.e), fa: arm(o.fa, o.fe), nl: leg(o.h, o.k), fl: leg(o.fh, o.fk), nA: o.h + o.k, fA: o.fh + o.fk };
}
const allPts = (p: ReturnType<typeof pts>): V[] => [p.hip, p.sh, [p.hd[0], p.hd[1] - L.hd], [p.hd[0], p.hd[1] + L.hd], ...p.na, ...p.fa, ...p.nl, ...p.fl];

const Ln = (k: string, a: V, b: V, c: string, w: number) => (
  <line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w} strokeLinecap="round" />
);

export default function ExerciseFigure({ id, className }: { id: string; className?: string }) {
  const ex = EXERCISES.find((e) => e.id === id) ?? EXERCISES[0];
  const frames = useMemo(() => ex.frames.map(full), [ex]);
  const ox = useMemo(() => {
    const xs = allPts(pts(frames[0])).map((q) => q[0]);
    return W / 2 - (Math.min(...xs) + Math.max(...xs)) / 2;
  }, [frames]);
  const [t, setT] = useState(0);
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    if (ref.current) io.observe(ref.current);
    const loop = (n: number) => { if (visible) setT(n); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  const n = frames.length, i = Math.floor(t / SEG) % n, u = (t % SEG) / SEG;
  const e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
  const A = frames[i], B = frames[(i + 1) % n], o: any = {};
  KEYS.forEach((k) => (o[k] = A[k] + (B[k] - A[k]) * e));
  const p = pts(o);
  const oy = ex.hang ? BAR - p.na[2][1] : FLOOR - Math.max(...allPts(p).map((q) => q[1])) - o.j;
  const s = (q: V): V => [q[0] + ox, q[1] + oy];
  const arm = (P: V[], far: boolean, k: string) => {
    const [a, b, c] = P.map(s), sk = far ? C.skinF : C.skin, sl = far ? C.shirtF : C.shirt;
    return [Ln(k + "1", a, b, sk, 8), Ln(k + "2", a, mix(a, b, 0.5), sl, 11), Ln(k + "3", b, c, sk, 7), <circle key={k + "4"} cx={c[0]} cy={c[1]} r={4.5} fill={sk} />];
  };
  const leg = (P: V[], ang: number, far: boolean, k: string) => {
    const [a, b, c] = P.map(s), sk = far ? C.skinF : C.skin, sh = far ? C.shortF : C.short, so = far ? C.shoeF : C.shoe, r = R(ang);
    return [Ln(k + "1", b, c, sk, 8), Ln(k + "2", a, b, sk, 10), Ln(k + "3", a, mix(a, b, 0.75), sh, 14), Ln(k + "4", c, [c[0] + Math.cos(r) * 15, c[1] - Math.sin(r) * 15], so, 8)];
  };
  const hip = s(p.hip), sho = s(p.sh), hd = s(p.hd), z = ex.z ?? 1, bn = ex.props?.bench;

  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className={className} style={{ width: "100%", height: "auto", borderRadius: 20, background: "#eef1f5" }} role="img" aria-label={ex.name + " animation"}>
      <rect y={FLOOR + 5} width={W} height={H - FLOOR - 5} fill="#d5dbe3" />
      <g transform={`translate(${W / 2} ${FLOOR}) scale(${z}) translate(${-W / 2} ${-FLOOR})`}>
        {bn && <><rect x={bn[0] + ox - bn[2] / 2} y={FLOOR - bn[1]} width={bn[2]} height={bn[1]} rx={3} fill="#9aa3b2" /><rect x={bn[0] + ox - bn[2] / 2} y={FLOOR - bn[1]} width={bn[2]} height={7} rx={3} fill="#6b7488" /></>}
        {ex.props?.bar && <><line x1={W / 2 - 70} x2={W / 2 - 70} y1={BAR} y2={FLOOR + 5} stroke="#9aa3b2" strokeWidth={5} /><line x1={W / 2 + 70} x2={W / 2 + 70} y1={BAR} y2={FLOOR + 5} stroke="#9aa3b2" strokeWidth={5} /><line x1={W / 2 - 70} x2={W / 2 + 70} y1={BAR} y2={BAR} stroke="#6b7488" strokeWidth={6} strokeLinecap="round" /></>}
        {arm(p.fa, true, "fa")}
        {leg(p.fl, p.fA, true, "fl")}
        {Ln("tr", hip, sho, C.shirt, 24)}
        {Ln("sb", hip, mix(hip, sho, 0.22), C.short, 24)}
        {leg(p.nl, p.nA, false, "nl")}
        <circle cx={hd[0] - p.f[0] * 2 + p.u[0] * 2} cy={hd[1] - p.f[1] * 2 + p.u[1] * 2} r={11} fill={C.hair} />
        <circle cx={hd[0] + p.f[0] * 3} cy={hd[1] + p.f[1] * 3} r={9.5} fill={C.skin} />
        {arm(p.na, false, "na")}
        {ex.eq ? <circle cx={s(p.na[2])[0]} cy={s(p.na[2])[1]} r={7} fill="#4b5563" stroke="#111" strokeWidth={2} /> : null}
      </g>
    </svg>
  );
}
