import { Brand, Icon } from "./icons";
import { printCard, printProject, shotList, type ShotRow } from "./handoff";
import { Timeline, useCutClick } from "./timeline";
import { renderVideo, videoAvailable } from "./video";
import { SIM, TakeDialog, monitorBlob, readCameraLink, readShots, shotFile, type CameraShot, type TakeChoice } from "./simulator";
import { atEdge, eraseStroke } from "./sketch";
import { SequencePreview, sequenceArt } from "./sequence-preview";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "./kit";
import { readDraft, writeDraft } from "./recovery";
import type { ChangeEvent, CSSProperties, PointerEvent as PtrEvt, ReactNode } from "react";

/* ---------- model: a page is a tree of cuts, so any panel can be split ---------- */
type Role = "Establishing" | "Medium" | "Close-Up" | "Extreme Close-Up" | "Eyeline" | "OTS / Reverse" | "Reaction" | "Insert" | "Impact" | "Pillow Shot" | "Match Frame" | "Tracking";
type Fx = "none" | "tone" | "ink";
interface Leaf { t: "leaf"; id: string; role: Role; beat: string; hint: string; cap: string; aud: string; camn: string; dur: number; skip: boolean; link: string; img: string; z: number; ox: number; oy: number; rot: number; flip: boolean; fx: Fx; lev: number; bleed: boolean }
interface Cut { t: "cut"; id: string; dir: "h" | "v"; at: number; slant: number; a: PNode; b: PNode }
type PNode = Leaf | Cut;
type Kind = "stamp" | "balloon" | "box" | "sfx" | "ink" | "focus" | "speed";
type LayerKey = "actor" | "camera" | "optic" | "focus" | "text" | "sketch";
/* Points are fractions of the owning panel's box, so marks travel with their panel. A stamp has one point (its centre), v is its movement, l its stretch, f its mirror. */
interface Mark { id: string; p: string; k: Kind; pts: number[]; s: string; z: number; a: number; v: string; w: boolean; l: number; f: boolean }
interface Leafy { id: string; tree: PNode; marks: Mark[]; gut: number; notes: boolean; rtl: boolean; pat: string }
interface Template { id: string; name: string; tree: PNode; gut: number; notes: boolean }
/* order is empty until someone moves a cut, then it holds panel ids. */
interface Deck { title: string; pages: Leafy[]; order: string[]; templates: Template[]; frame?: FrameMode }
const formats = { manga: 16 / 9, "16:9": 16 / 9, "2.39:1": 2.39, "4:3": 4 / 3 };
type FrameMode = keyof typeof formats;
const readFrame = (v: unknown): FrameMode => typeof v === "string" && Object.hasOwn(formats, v) ? v as FrameMode : "manga";
const screenSize = (mode: FrameMode) => mode === "2.39:1" ? [1280,536] : mode === "4:3" ? [960,720] : [1280,720];
interface Framing { frame: FrameMode; setFrame: (mode: FrameMode) => void }
function FramePicker({frame,setFrame}: Framing) {
  return <label className="framePicker">Frame
    <select aria-label="Frame format" value={frame} onChange={e => setFrame(readFrame(e.target.value))}>
      <option value="manga">Manga panel shape</option>
      <option value="16:9">Cinema frame · 16:9</option>
      <option value="2.39:1">Cinema frame · 2.39:1</option>
      <option value="4:3">Cinema frame · 4:3</option>
    </select>
  </label>;
}
type P2 = [number, number];
type Rect = [number, number, number, number];

const PW = 1000, PH = 1414;
const RED = "#DC2626", GREEN = "#16A34A", AMBER = "#D97706", BLUE = "#2563EB", BLACK = "#111111", PENCIL = "#6aa6d6";
const SECS: Record<Role, number> = { Establishing: 3, Medium: 2, "Close-Up": 1.5, "Extreme Close-Up": 1.5, Eyeline: 1.5, "OTS / Reverse": 2, Reaction: 1.5, Insert: 1, Impact: 0.5, "Pillow Shot": 4, "Match Frame": 2, Tracking: 2.5 };
const ROLES = Object.keys(SECS) as Role[];
/* Default framing cues, for panels outside the presets. */
const CUES: Record<Role, string> = { Establishing: "Show the whole place. Keep figures small.", Medium: "Waist up. Hands and posture count.", "Close-Up": "One face fills the panel.", "Extreme Close-Up": "One detail, nothing else.", Eyeline: "Eyes only. Aim them at the next panel.", "OTS / Reverse": "Past one shoulder, onto the other face.", Reaction: "Show what it did to them.", Insert: "One object, close.", Impact: "The hit. One image, no clutter.", "Pillow Shot": "A still thing. No people, no plot.", "Match Frame": "One bold shape, placed with care.", Tracking: "Full figures, moving with the camera." };
/* The movement key. Colors are fixed here and nowhere else, so every board reads the same way. */
const KEYS: { v: LayerKey; l: string; c: string; dark: string; name: string }[] = [
  { v: "actor", l: "Actor", c: RED, dark: "#8c1414", name: "Actor and subject blocking" },
  { v: "camera", l: "Camera travels", c: GREEN, dark: "#0b6129", name: "Camera travels" },
  { v: "optic", l: "Camera turns or zooms", c: AMBER, dark: "#8a4703", name: "Camera turns or zooms" },
  { v: "focus", l: "Eyeline, focus, axis", c: BLUE, dark: "#153a94", name: "Eyeline, focus and axis" },
  { v: "text", l: "Manga text and lines", c: BLACK, dark: BLACK, name: "Manga text and lines" },
  { v: "sketch", l: "Sketch", c: "#798696", dark: "#394659", name: "Freehand sketch" },
];
const INK = Object.fromEntries(KEYS.map((k) => [k.v, k])) as Record<LayerKey, (typeof KEYS)[number]>;
interface Stamp { id: string; name: string; key: LayerKey; r: number; ax: "x" | "y"; st: boolean; means: string; pair: string }
const st = (key: LayerKey, id: string, name: string, r: number, means: string, o: Partial<Stamp> = {}): Stamp => ({ id, name, key, r, ax: "x", st: true, means, pair: "", ...o });
const STAMPS: Stamp[] = [
  st("actor", "walk", "Actor Walk (straight)", 0.3, "The actor walks this line."),
  st("actor", "walk-curve", "Actor Walk (curved)", 0.5, "The actor walks around something."),
  st("actor", "turn", "Actor Turn", 1, "The actor turns on the spot.", { st: false }),
  st("actor", "enter", "Enter Frame", 0.42, "The actor crosses the frame edge coming in."),
  st("actor", "exit", "Exit Frame", 0.42, "The actor crosses the frame edge going out."),
  st("actor", "mark", "Blocking Mark (X)", 1, "The actor stops here. Name the actor in the label.", { st: false }),
  st("camera", "dolly-in", "Dolly In", 0.9, "The camera rolls toward the subject.", { st: false, pair: "dolly-out" }),
  st("camera", "dolly-out", "Dolly Out", 0.9, "The camera rolls away from the subject.", { st: false, pair: "dolly-in" }),
  st("camera", "track-left", "Track Left", 0.36, "The camera slides left.", { pair: "track-right" }),
  st("camera", "track-right", "Track Right", 0.36, "The camera slides right.", { pair: "track-left" }),
  st("camera", "crane-up", "Crane Up", 1.9, "The camera rises.", { ax: "y", pair: "crane-down" }),
  st("camera", "crane-down", "Crane Down", 1.9, "The camera sinks.", { ax: "y", pair: "crane-up" }),
  st("optic", "pan-left", "Pan Left", 0.5, "The camera stays put and turns left.", { pair: "pan-right" }),
  st("optic", "pan-right", "Pan Right", 0.5, "The camera stays put and turns right.", { pair: "pan-left" }),
  st("optic", "tilt-up", "Tilt Up", 2, "The camera stays put and tips up.", { ax: "y", pair: "tilt-down" }),
  st("optic", "tilt-down", "Tilt Down", 2, "The camera stays put and tips down.", { ax: "y", pair: "tilt-up" }),
  st("optic", "zoom-in", "Zoom In", 0.62, "The lens tightens. The camera does not move.", { st: false, pair: "zoom-out" }),
  st("optic", "zoom-out", "Zoom Out", 0.62, "The lens widens. The camera does not move.", { st: false, pair: "zoom-in" }),
  st("focus", "eyeline", "Eyeline Vector", 0.2, "Who looks at what."),
  st("focus", "rack", "Rack Focus", 0.36, "Focus shifts from A to B.", { st: false }),
  st("focus", "axis", "180° Axis Line", 0.16, "Keep every camera on one side of this line."),
];
const STAMP = Object.fromEntries(STAMPS.map((s) => [s.id, s])) as Record<string, Stamp>;
const LETTERED: Record<string, string> = { mark: "A", rack: "A > B", axis: "180°" };
const WORDS: Kind[] = ["balloon", "box", "sfx"];
const layerOf = (m: Mark): LayerKey => (m.k === "stamp" ? STAMP[m.v].key : m.k === "ink" ? "sketch" : "text");
const hasSketch = (marks: Mark[], id: string): boolean => marks.some(m => m.p === id && m.k === "ink");
/* A turned arrow is named for the way it now points. */
function moveName(m: Mark): string {
  const s = STAMP[m.v], [base, dir] = m.v.split("-"), r = m.a * Math.PI / 180;
  if (base === "track" || base === "pan") return (base === "track" ? "Track " : "Pan ") + ((dir === "right" ? 1 : -1) * Math.cos(r) >= 0 ? "Right" : "Left");
  if (base === "crane" || base === "tilt") return (base === "crane" ? "Crane " : "Tilt ") + ((dir === "up" ? 1 : -1) * Math.cos(r) >= 0 ? "Up" : "Down");
  return m.v === "mark" && m.s ? "Mark " + m.s : m.v === "rack" && m.s ? "Rack Focus " + m.s : s.name;
}
const movesOf = (pg: Leafy, id: string): string[] => pg.marks.filter((m) => m.p === id && m.k === "stamp").map(moveName);
type Show = Record<LayerKey, boolean>;
const ALL: Show = { actor: true, camera: true, optic: true, focus: true, text: true, sketch: true };
const LETTERS: Show = { actor: false, camera: false, optic: false, focus: false, text: true, sketch: true };
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
let seq = 0;
const uid = (): string => "i" + (++seq).toString(36) + Math.random().toString(36).slice(2, 7);

const leaf = (role: Role, beat: string, hint: string, d: Partial<Leaf> = {}): Leaf => ({ t: "leaf", id: uid(), role, beat, hint, cap: "", aud: "", camn: "", dur: SECS[role], skip: false, link: "", img: "", z: 1, ox: 0, oy: 0, rot: 0, flip: false, fx: "tone", lev: 0, bleed: false, ...d });
const across = (at: number, slant: number, a: PNode, b: PNode): Cut => ({ t: "cut", id: uid(), dir: "h", at, slant, a, b });
const down = (at: number, slant: number, a: PNode, b: PNode): Cut => ({ t: "cut", id: uid(), dir: "v", at, slant, a, b });
interface Pattern { id: string; name: string; why: string; src: string; url: string; notes: boolean; make: () => PNode }
const WIKI = "https://en.wikipedia.org/wiki/";
const PATTERNS: Pattern[] = [
  { id: "estab", name: "Establishing to Eyeline", why: "Place, person, thought. Each cut moves closer until we look where they look.", src: "Eyeline match", url: WIKI + "Eyeline_match", notes: false, make: () => across(0.35, 0, leaf("Establishing", "Establishing", "Where are we? Keep the figures small."), across(0.73, -3, down(0.57, 9, leaf("Medium", "Medium", "Waist up. Who stands where?"), leaf("Close-Up", "Close-Up", "One face. The thought lands.")), leaf("Eyeline", "Eyeline", "Eyes only. Point them at the next page."))) },
  { id: "srs", name: "Shot / Reverse Shot", why: "The anchor fixes who is where. Opposite shoulders then read as two people facing each other.", src: "Shot/reverse shot", url: WIKI + "Shot_reverse_shot", notes: false, make: () => across(0.26, 0, leaf("Establishing", "Anchor", "Both people, and the line between them."), across(0.42, 4, down(0.54, 13, leaf("OTS / Reverse", "Over B's shoulder", "A faces us. Stay on one side of the line."), leaf("OTS / Reverse", "Over A's shoulder", "B faces us. Same side of the line.")), across(0.62, -4, down(0.46, -13, leaf("Close-Up", "A speaks", "Closer than before."), leaf("Close-Up", "B hears it", "Match the size of A's close-up.")), leaf("Reaction", "Reaction", "Nobody speaks. Hold it.")))) },
  { id: "kule", name: "Kuleshov Triad", why: "The face never changes. What we cut to makes us read hunger, grief or desire into it.", src: "Kuleshov effect", url: WIKI + "Kuleshov_effect", notes: false, make: () => across(0.36, 0, leaf("Close-Up", "Neutral face", "No expression at all."), across(0.4375, 0, leaf("Insert", "What they see", "One object or event. Nothing else."), leaf("Close-Up", "Same face again", "Reuse panel 1 exactly. We supply the feeling."))) },
  { id: "koma", name: "Kishotenketsu (4-Koma)", why: "Introduce, develop, turn, resolve. Panel three surprises and panel four shows what it did.", src: "Yonkoma", url: WIKI + "Yonkoma", notes: true, make: () => across(0.25, 0, leaf("Establishing", "Ki: setup", "An ordinary situation."), across(1 / 3, 0, leaf("Medium", "Sho: development", "Continue it. No conflict needed."), across(0.5, 0, leaf("Impact", "Ten: twist", "Something we did not expect.", { dur: 2 }), leaf("Medium", "Ketsu: resolution", "How the twist changes the setup.")))) },
  { id: "slash", name: "Action, Impact, Reaction", why: "Wind-up, hit, the face that took it, what is left. The slant and the bleed go to the hit.", src: "Reaction shot", url: WIKI + "Reaction_shot", notes: false, make: () => across(0.25, -9, leaf("Establishing", "Wind-up", "Wide. Show the distance to be crossed.", { dur: 1.5 }), across(0.52, 13, leaf("Impact", "Impact", "The hit. One image, no clutter.", { bleed: true }), down(0.4, 16, leaf("Reaction", "Reaction", "The cost, on a face."), leaf("Medium", "Aftermath", "Stillness. Where did everyone land?", { bleed: true, dur: 2.5 })))) },
  { id: "ozu", name: "Ozu Pillow-Shot Pause", why: "A still object between two beats lets time pass. We return and the room feels different.", src: "Yasujiro Ozu", url: WIKI + "Yasujir%C5%8D_Ozu", notes: false, make: () => across(0.27, 0, down(0.5, 0, leaf("Medium", "Dialogue beat", "Someone says the hard thing."), leaf("Close-Up", "No answer", "They look away.")), across(0.56, 0, leaf("Pillow Shot", "Pillow shot", "A kettle, a roof, washing on a line. No people."), leaf("Medium", "Return beat", "Same place, different mood."))) },
  { id: "match", name: "Match Cut / Graphic Bridge", why: "Two shots share a shape in the same spot, so the eye crosses years or cities in one cut.", src: "Match cut", url: WIKI + "Match_cut", notes: false, make: () => across(0.17, 0, leaf("Establishing", "World one", "Where the first shape lives.", { dur: 2 }), across(0.41, 0, leaf("Match Frame", "Shape A", "One bold shape, placed with care."), across(0.695, 0, leaf("Match Frame", "Shape B", "New object. Same shape, size and position."), leaf("Establishing", "World two", "Now show where we have landed.", { dur: 2 })))) },
  { id: "push", name: "Reveal / Push-In Escalation", why: "Each step closes the distance and draws attention to one detail, as a push-in does in one take.", src: "Push-in shot", url: "https://filmdaft.com/what-is-a-push-in-shot-in-film-definition/", notes: false, make: () => across(0.31, 0, leaf("Establishing", "Wide", "Hide the detail in plain sight."), down(0.42, 6, across(0.46, 0, leaf("Medium", "Medium", "Lose the room."), leaf("Close-Up", "Close-Up", "Lose the body.")), leaf("Extreme Close-Up", "Extreme close-up", "Only the detail that matters.", { bleed: true }))) },
  { id: "walk", name: "Walk-and-Talk Tracking", why: "Moving while talking keeps the scene going. Equal strips set the pace, then depth breaks it.", src: "Walk and talk", url: WIKI + "Walk_and_talk", notes: false, make: () => across(0.21, 0, leaf("Tracking", "Tracking strip 1", "Full figures, walking into the page."), across(0.266, 0, leaf("Tracking", "Tracking strip 2", "Same size. The background has changed."), across(0.362, 0, leaf("Tracking", "Tracking strip 3", "Same size. Someone is ahead now."), down(0.6, 8, leaf("OTS / Reverse", "Depth beat", "One near the lens, one far away."), leaf("Reaction", "They stop", "The line that ends the walk."))))) },
  { id: "talk", name: "Dialogue Montage (6-Panel)", why: "Uneven panels give each line its own weight, moving from speaker to speaker.", src: "Panel-to-panel transitions", url: "https://gordonbrander.com/notes/panel-to-panel/", notes: false, make: () => across(0.36, 0, down(0.64, 6, leaf("Medium", "Both speakers", "One room, two people."), leaf("Close-Up", "First line", "Tight on whoever starts.")), across(0.47, -4, down(0.35, -7, leaf("Insert", "Hands", "What the hands give away."), leaf("OTS / Reverse", "The answer", "Over the first speaker's shoulder.")), down(0.6, 9, leaf("Close-Up", "The turn", "The line that changes it."), leaf("Eyeline", "Who looks away", "Eyes only.")))) },
];
const open1 = (): Leaf => leaf("Medium", "", CUES.Medium);
/* Rows by columns, every panel the same size. */
function grid(r: number, c: number): PNode {
  const col = (n: number): PNode => (n === 1 ? open1() : down(1 / n, 0, open1(), col(n - 1))), row = (n: number): PNode => (n === 1 ? col(c) : across(1 / n, 0, col(c), row(n - 1)));
  return row(r);
}
const newPage = (tree: PNode, notes: boolean, gut: number, rtl: boolean, pat: string): Leafy => ({ id: uid(), tree, marks: [], gut, notes, rtl, pat });
const leaves = (n: PNode): Leaf[] => (n.t === "leaf" ? [n] : [...leaves(n.a), ...leaves(n.b)]);
const mapNode = (n: PNode, id: string, fn: (q: PNode) => PNode): PNode => (n.id === id ? fn(n) : n.t === "leaf" ? n : { ...n, a: mapNode(n.a, id, fn), b: mapNode(n.b, id, fn) });
const parentOf = (n: PNode, id: string): Cut | null => (n.t === "leaf" ? null : n.a.id === id || n.b.id === id ? n : parentOf(n.a, id) || parentOf(n.b, id));
const findNode = (n: PNode, id: string): PNode | null => (n.id === id ? n : n.t === "leaf" ? null : findNode(n.a, id) || findNode(n.b, id));
/* Copies get new ids, so a duplicated page makes its own cuts. */
const reId = (n: PNode, ids: Record<string, string> = {}): PNode => { const id = uid(); ids[n.id] = id; return n.t === "leaf" ? { ...n, id } : { ...n, id, a: reId(n.a, ids), b: reId(n.b, ids) }; };
const copyPage = (p: Leafy): Leafy => { const ids: Record<string, string> = {}, tree = reId(p.tree, ids); return { ...p, id: uid(), tree, marks: p.marks.map((m) => ({ ...m, id: uid(), p: ids[m.p] })) }; };
const bare = (n: PNode): PNode => (n.t === "leaf" ? leaf(n.role, n.beat, n.hint, { bleed: n.bleed, dur: n.dur }) : { ...n, id: uid(), a: bare(n.a), b: bare(n.b) });

/* ---------- geometry ---------- */
interface PCell { leaf: Leaf; poly: P2[]; box: Rect; n: number }
interface PCut { id: string; dir: "h" | "v"; p: P2; q: P2; box: Rect }
interface Layout { cells: PCell[]; cuts: PCut[] }
const bounds = (p: P2[]): Rect => { const x = p.map((v) => v[0]), y = p.map((v) => v[1]), a = Math.min(...x), b = Math.min(...y); return [a, b, Math.max(...x) - a, Math.max(...y) - b]; };
function clip(p: P2[], nx: number, ny: number, d: number): P2[] {
  const out: P2[] = [];
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], u = a[0] * nx + a[1] * ny - d, v = b[0] * nx + b[1] * ny - d;
    if (u <= 0) out.push(a);
    if ((u < 0 && v > 0) || (u > 0 && v < 0)) { const k = u / (u - v); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
  });
  return out;
}
/* Manga gutters are wider between tiers than between panels in a tier. */
function inset(p: P2[], gut: number): P2[] {
  const c = [p.reduce((s, v) => s + v[0], 0) / p.length, p.reduce((s, v) => s + v[1], 0) / p.length];
  let out = p;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    if (l < 0.01) return;
    let nx = dy / l, ny = -dx / l;
    if ((c[0] - a[0]) * nx + (c[1] - a[1]) * ny > 0) { nx = -nx; ny = -ny; }
    out = clip(out, nx, ny, a[0] * nx + a[1] * ny - gut / 2 * (0.55 + 0.45 * Math.abs(dx) / l));
  });
  return out;
}
function layout(pg: { tree: PNode; gut: number; notes: boolean }, rtl: boolean): Layout {
  const cells: PCell[] = [], cuts: PCut[] = [], ex = pg.gut * 0.275, ey = pg.gut / 2, right = pg.notes ? 660 : PW - 46;
  const rect = (a: number, b: number, c: number, d: number): P2[] => [[a, b], [c, b], [c, d], [a, d]];
  const walk = (n: PNode, live: P2[], full: P2[]): void => {
    if (n.t === "leaf") { const poly = inset(n.bleed ? full : live, pg.gut); if (poly.length > 2) cells.push({ leaf: n, poly, box: bounds(poly), n: cells.length + 1 }); return; }
    const [x, y, w, h] = bounds(live), t = n.slant * Math.PI / 180, c: P2 = n.dir === "h" ? [x + w / 2, y + h * n.at] : [x + w * n.at, y + h / 2];
    const nx = n.dir === "h" ? -Math.sin(t) : Math.cos(t), ny = n.dir === "h" ? Math.cos(t) : -Math.sin(t), d = c[0] * nx + c[1] * ny;
    const a = clip(live, nx, ny, d), on = a.filter((v) => Math.abs(v[0] * nx + v[1] * ny - d) < 0.01);
    if (on.length > 1) cuts.push({ id: n.id, dir: n.dir, p: on[0], q: on[on.length - 1], box: [x, y, w, h] });
    walk(n.a, a, clip(full, nx, ny, d)); walk(n.b, clip(live, -nx, -ny, -d), clip(full, -nx, -ny, -d));
  };
  walk(pg.tree, rect(46 - ex, 50 - ey, right + ex, PH - 50 + ey), rect(-12, -12, PW + 12, PH + 12));
  /* Trees are stored in reading order, so right-to-left is a mirror. */
  if (rtl) {
    for (const c of cells) { c.poly = c.poly.map((v) => [PW - v[0], v[1]] as P2).reverse(); c.box = bounds(c.poly); }
    for (const c of cuts) { c.p = [PW - c.p[0], c.p[1]]; c.q = [PW - c.q[0], c.q[1]]; }
  }
  return { cells, cuts };
}
function inside(p: P2[], x: number, y: number): boolean {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r;
  return r;
}
const segDist = (x: number, y: number, a: P2, b: P2): number => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
const cellAt = (l: Layout, x: number, y: number): PCell => l.cells.find((c) => inside(c.poly, x, y)) || l.cells.reduce((m, c) => { const d = (q: PCell): number => Math.hypot(q.box[0] + q.box[2] / 2 - x, q.box[1] + q.box[3] / 2 - y); return d(c) < d(m) ? c : m; });
const toPage = (pts: number[], b: Rect): number[] => pts.map((v, i) => (i % 2 ? b[1] + v * b[3] : b[0] + v * b[2]));
const toLocal = (pts: number[], b: Rect): number[] => pts.map((v, i) => (i % 2 ? (v - b[1]) / b[3] : (v - b[0]) / b[2]));

/* Pages never change in place, so each layout is worked out once. */
const LAID = new WeakMap<Leafy, Layout>();
const laid = (p: Leafy): Layout => { let l = LAID.get(p); if (!l) { l = layout(p, p.rtl); LAID.set(p, l); } return l; };
interface Shot { id: string; leaf: Leaf; cell: PCell; pg: Leafy; pi: number }
function shotsOf(d: Deck): Shot[] {
  const own = d.pages.flatMap((pg, pi) => laid(pg).cells.map((cell): Shot => ({ id: cell.leaf.id, leaf: cell.leaf, cell, pg, pi })));
  if (!d.order.length) return own;
  const by = new Map(own.map((s) => [s.id, s])), out = d.order.flatMap((id) => by.get(id) || []), seen = new Set(out.map((s) => s.id));
  own.forEach((s, i) => { if (!seen.has(s.id)) { out.splice(i ? out.findIndex((q) => q.id === own[i - 1].id) + 1 : 0, 0, s); seen.add(s.id); } });
  return out;
}

/* ---------- images: the file itself, a small stand-in, and full pixels only while they are needed ---------- */
interface Art { w: number; h: number; low: HTMLCanvasElement; blob: Blob | null; full: ImageBitmap | HTMLCanvasElement | null; pin: boolean; used: number; wait: Promise<void> | null; ver: number; dead?: boolean }
const ART: Record<string, Art> = {};
const LOW = 800, ROOM = 220e6, HOLD = 5000;
const sheet = (w: number, h: number): CanvasRenderingContext2D => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c.getContext("2d") as CanvasRenderingContext2D; };
const fresher = new Set<() => void>();
const NOT_IMAGE = "could not be read as an image. Try PNG, JPEG or WebP.";
async function decode(b: Blob): Promise<ImageBitmap | HTMLCanvasElement> {
  try { return await createImageBitmap(b); } catch {
    const im = await new Promise<HTMLImageElement>((ok, no) => { const q = new Image(), u = URL.createObjectURL(b); q.onload = () => { URL.revokeObjectURL(u); ok(q); }; q.onerror = () => { URL.revokeObjectURL(u); no(new Error("That file " + NOT_IMAGE)); }; q.src = u; });
    const g = sheet(im.width || 1000, im.height || 1000); g.drawImage(im, 0, 0, g.canvas.width, g.canvas.height); return g.canvas;
  }
}
const shrink = (im: ImageBitmap | HTMLCanvasElement, side: number): HTMLCanvasElement => { const k = Math.min(1, side / Math.max(im.width, im.height)), g = sheet(im.width * k, im.height * k); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, g.canvas.width, g.canvas.height); return g.canvas; };
const toBlob = (c: HTMLCanvasElement, type: string, q?: number): Promise<Blob | null> => new Promise((ok) => c.toBlob(ok, type, q));
const toUrl = (b: Blob): Promise<string> => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(new Error("An image could not be read back.")); r.readAsDataURL(b); });
const release = (im: ImageBitmap | HTMLCanvasElement): void => { if ("close" in im) im.close(); else { im.width = 0; im.height = 0; } };
/* Full pixels cost about 17 MB an image, so pictures nobody is looking at give theirs back. */
let pruning = false, locked = 0;
function prune(): void {
  if (locked) return;
  const now = performance.now(), held = Object.values(ART).filter((a) => a.full && !a.pin).sort((a, b) => a.used - b.used); let sum = held.reduce((s, a) => s + a.w * a.h * 4, 0);
  for (const a of held) if (sum > ROOM && now - a.used > (sum > ROOM * 2 ? 250 : HOLD) && a.full) { release(a.full); a.full = null; sum -= a.w * a.h * 4; }
  if (sum > ROOM && !pruning) { pruning = true; setTimeout(() => { pruning = false; prune(); }, 1000); }
}
function wake(id: string): Promise<void> {
  const a = ART[id]; if (!a || a.full || !a.blob || a.dead) return Promise.resolve();
  if (!a.wait) a.wait = decode(a.blob).then((im) => { a.full = im; a.used = performance.now(); prune(); fresher.forEach((f) => f()); }).catch(() => { a.dead = true; }).finally(() => { a.wait = null; });
  return a.wait;
}
/* An export holds on to its pictures until it has drawn them. */
const wakeAll = async (ids: string[]): Promise<void> => { locked++; await Promise.all([...new Set(ids)].map(wake)); setTimeout(() => { locked--; prune(); }, 1500); };
/* The stand-in is enough when the picture is drawn small. sharp says nothing better is on its way. */
function pick(id: string, px: number, low: boolean): { im: ImageBitmap | HTMLCanvasElement; sharp: boolean } {
  const a = ART[id]; if (low || px <= LOW * 1.1 || Math.max(a.w, a.h) <= LOW) return { im: a.low, sharp: true };
  if (a.full) { a.used = performance.now(); return { im: a.full, sharp: true }; }
  void wake(id); return { im: a.low, sharp: !a.blob || !!a.dead };
}
async function takeImage(b: Blob, id = uid()): Promise<string> {
  let im = await decode(b), blob: Blob | null = b; const side = Math.max(im.width, im.height);
  if (side > 2400) { const c = shrink(im, 2400); release(im); im = c; }
  const pack = async (c: HTMLCanvasElement): Promise<Blob | null> => { if (b.type === "image/jpeg") return toBlob(c, "image/jpeg", 0.92); const w = await toBlob(c, "image/webp", 0.92); return w?.type === "image/webp" ? w : toBlob(c, "image/png"); };
  const heavy = side <= 2400 && b.type === "image/png" && b.size > 1.2e6;
  if (side > 2400 || b.size > 12e6 || !/^image\/(png|jpeg|webp)$/.test(b.type)) blob = await pack(im instanceof HTMLCanvasElement ? im : shrink(im, 2400));
  const was = ART[id]; ART[id] = { w: im.width, h: im.height, low: shrink(im, LOW), blob, full: im, pin: false, used: performance.now(), wait: null, ver: was ? was.ver + 1 : 0 }; if (was?.full) release(was.full);
  /* A heavy PNG is repacked in the background, so the picture shows at once. */
  if (heavy) { const a = ART[id]; void pack(shrink(im, 2400)).then((p) => { if (p && p.size < b.size && a.blob === b) a.blob = p; }); }
  prune(); return id;
}
const picturesOf = (p: Leafy): string[] => leaves(p.tree).flatMap((q) => (q.img && ART[q.img] ? [q.img] : []));
function useArtTick(): number { const [n, setN] = useState(0); useEffect(() => { const f = (): void => setN((v) => v + 1); fresher.add(f); return () => { fresher.delete(f); }; }, []); return n; }
/* Neutral studio stand-ins: a hall, a posed mannequin, a lit head. */
function sample(kind: number): string {
  const id = "sample" + kind;
  if (ART[id]) return id;
  const W = kind === 0 ? 1600 : 1300, H = kind === 1 ? 1400 : 1000, g = sheet(W, H);
  const lin = (x0: number, y0: number, x1: number, y1: number, s: string[]): CanvasGradient => { const q = g.createLinearGradient(x0, y0, x1, y1); s.forEach((c, i) => q.addColorStop(i / (s.length - 1), c)); return q; };
  const poly = (p: number[], f: string | CanvasGradient): void => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fillStyle = f; g.fill(); };
  const form = (x: number, y: number, rx: number, ry: number, a: number): void => { g.save(); g.translate(x, y); g.rotate(a); g.scale(rx, ry); const q = g.createRadialGradient(-0.42, -0.45, 0.05, 0, 0, 1.12); q.addColorStop(0, "#f7f4ee"); q.addColorStop(0.42, "#c9c4bb"); q.addColorStop(0.78, "#6e6a66"); q.addColorStop(1, "#2c2b2c"); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  if (kind === 0) {
    const vx = 860, vy = 520;
    g.fillStyle = lin(0, 0, 0, vy, ["#4b4d52", "#a9abae"]); g.fillRect(0, 0, W, vy); g.fillStyle = lin(0, vy, 0, H, ["#b9b8b4", "#64625f"]); g.fillRect(0, vy, W, H - vy);
    g.fillStyle = "#f6f5f0"; g.fillRect(vx - 62, vy - 90, 124, 128);
    for (let i = 9; i >= 0; i--) {
      const z = 0.95 + i * 0.75, z2 = z + 0.42, X = (o: number, d: number): number => vx + o / d, Y = (o: number, d: number): number => vy + o / d;
      poly([X(-560, z), Y(330, z), X(640, z), Y(330, z), X(640, z2), Y(330, z2), X(-560, z2), Y(330, z2)], "rgba(255,252,240,.62)");
      for (const s of [-1, 1]) { const x = X(s * 700, z), w = 120 / z, t = Y(-640, z), b = Y(340, z); g.fillStyle = s < 0 ? lin(x - w, 0, x + w, 0, ["#2f3034", "#85868a", "#e6e4de"]) : lin(x - w, 0, x + w, 0, ["#8b8c90", "#3c3d42", "#17181b"]); g.fillRect(x - w / 2, t, w, b - t); g.fillStyle = "#46474b"; g.fillRect(x - w * 0.68, b - 26 / z, w * 1.36, 30 / z); g.fillRect(x - w * 0.68, t, w * 1.36, 44 / z); }
      poly([X(-800, z), Y(-640, z), X(800, z), Y(-640, z), X(800, z), Y(-600, z), X(-800, z), Y(-600, z)], "#5c5d62");
    }
  } else if (kind === 1) {
    g.fillStyle = lin(0, 0, W, H, ["#d9d8d4", "#8f9093", "#55565b"]); g.fillRect(0, 0, W, H); g.fillStyle = lin(0, 1130, 0, H, ["#77777a", "#a5a4a1"]); g.fillRect(0, 1130, W, H - 1130);
    poly([180, 150, 520, 90, 620, 820, 280, 940], "rgba(255,253,244,.75)"); poly([330, 118, 346, 115, 446, 880, 430, 886], "rgba(120,122,126,.7)"); poly([225, 500, 565, 420, 567, 440, 228, 520], "rgba(120,122,126,.7)");
    g.fillStyle = "rgba(20,20,24,.45)"; g.beginPath(); g.ellipse(860, 1330, 330, 46, 0, 0, 7); g.fill();
    form(700, 1110, 62, 230, 0.05); form(850, 1110, 62, 230, -0.08); form(775, 850, 150, 110, 0); form(980, 640, 46, 175, -0.62); form(1080, 480, 38, 150, 0.35); form(560, 720, 46, 180, 0.16); form(545, 960, 38, 150, -0.05); form(772, 620, 178, 215, 0.03); form(775, 395, 44, 70, 0); form(780, 255, 98, 130, 0.12);
  } else {
    g.fillStyle = lin(0, 0, W, 0, ["#c9c8c4", "#77787c", "#26272b"]); g.fillRect(0, 0, W, H);
    for (const [x, y, r] of [[1080, 200, 90], [1190, 420, 60], [960, 90, 50], [1150, 700, 110]]) { g.fillStyle = "rgba(235,232,222,.16)"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    form(620, 1090, 520, 240, 0); form(620, 820, 120, 200, 0); form(610, 440, 270, 350, -0.05);
    g.save(); g.beginPath(); g.ellipse(610, 440, 270, 350, -0.05, 0, 7); g.clip();
    poly([560, 330, 612, 560, 508, 572], "rgba(40,38,40,.34)"); poly([360, 372, 530, 352, 545, 420, 380, 440], "rgba(30,29,32,.5)"); poly([620, 350, 800, 366, 782, 436, 632, 420], "rgba(24,23,26,.6)"); poly([470, 650, 660, 646, 640, 668, 490, 674], "rgba(28,26,28,.55)"); g.restore();
  }
  ART[id] = { w: W, h: H, low: shrink(g.canvas, LOW), blob: null, full: g.canvas, pin: true, used: 0, wait: null, ver: 0 }; return id;
}

/* ---------- manga finish: flat black, line work, and flat sheets of dot tone ---------- */
function blur(s: Float32Array, W: number, H: number, r: number): Float32Array {
  const m = new Float32Array(s.length), o = new Float32Array(s.length), k = 1 / (2 * r + 1);
  for (let y = 0; y < H; y++) { let a = 0; for (let x = -r; x <= r; x++) a += s[y * W + clamp(x, 0, W - 1)]; for (let x = 0; x < W; x++) { m[y * W + x] = a * k; a += s[y * W + Math.min(W - 1, x + r + 1)] - s[y * W + Math.max(0, x - r)]; } }
  for (let x = 0; x < W; x++) { let a = 0; for (let y = -r; y <= r; y++) a += m[clamp(y, 0, H - 1) * W + x]; for (let y = 0; y < H; y++) { o[y * W + x] = a * k; a += m[Math.min(H - 1, y + r + 1) * W + x] - m[Math.max(0, y - r) * W + x]; } }
  return o;
}
function mangafy(g: CanvasRenderingContext2D, W: number, H: number, S: number, fx: Fx, lev: number, ox: number, oy: number): void {
  const im = g.getImageData(0, 0, W, H), d = im.data, n = W * H, l = new Float32Array(n), hist = new Array<number>(128).fill(0);
  for (let i = 0; i < n; i++) l[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
  const near = blur(l, W, H, Math.max(1, Math.round(S))), far = blur(near, W, H, Math.max(2, Math.round(3.4 * S)));
  for (let i = 0; i < n; i++) hist[Math.min(127, Math.floor(near[i] * 128))]++;
  const pct = (q: number): number => { let a = 0; for (let i = 0; i < 128; i++) { a += hist[i]; if (a >= n * q) return i / 128; } return 1; };
  const lo = pct(0.03), span = Math.max(0.25, pct(0.95) - lo), pitch = 6.6 * S, f = Math.PI * 2 * 0.7071 / pitch, soft = Math.max(1.6, pitch * 0.42), tiny = pitch < 2.6;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, v = (near[i] - lo) / span + lev, line = near[i] - far[i] < -0.045 * Math.max(0.5, span);
    let c = 255;
    if (line || v < (fx === "ink" ? 0.36 : 0.17)) c = 12;
    else if (fx === "ink") { if (v < 0.52) c = tiny ? 150 : clamp(((Math.sin((x + ox + y + oy) * f * 1.15) + 1) / 2 - 0.45) * soft + 0.5, 0, 1) * 243 + 12; }
    else if (v < 0.78) {
      const th = v < 0.34 ? 0.4 : v < 0.55 ? 0.62 : 0.8;
      c = tiny ? (v < 0.34 ? 90 : v < 0.55 ? 160 : 210) : 255 - clamp(((Math.cos((x + ox + y + oy) * f) + Math.cos((x + ox - y - oy) * f)) / 4 + 0.5 - th) * soft + 0.5, 0, 1) * 243;
    }
    d[i * 4] = c; d[i * 4 + 1] = c; d[i * 4 + 2] = c; d[i * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0);
}

/* ---------- drawing ---------- */
type G = CanvasRenderingContext2D;
const LETTER = "'Anime Ace', 'Wild Words', 'Comic Neue', 'Chalkboard SE', 'Comic Sans MS', 'Hiragino Maru Gothic ProN', sans-serif";
const HEAVY = "'Hiragino Kaku Gothic StdN', Impact, 'Arial Black', 'Noto Sans JP', sans-serif";
const trace = (g: G, p: P2[]): void => { g.beginPath(); p.forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath(); };
function wrap(g: G, text: string, max: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) { let row = ""; for (const w of para.split(" ")) { if (row && g.measureText(row + " " + w).width > max) { out.push(row); row = w; } else row = row ? row + " " + w : w; } out.push(row); }
  return out;
}
const drawnAt = (q: Leaf, b: Rect, S: number): number => { const a = ART[q.img]; return Math.max(b[2] / a.w, b[3] / a.h) * q.z * Math.max(a.w, a.h) * S; };
function placeArt(g: G, q: Leaf, b: Rect, im: ImageBitmap | HTMLCanvasElement): void {
  const k = Math.max(b[2] / im.width, b[3] / im.height) * q.z;
  g.save(); g.translate(b[0] + b[2] * (0.5 + q.ox), b[1] + b[3] * (0.5 + q.oy)); g.rotate(q.rot * Math.PI / 180); g.scale(q.flip ? -k : k, k); g.imageSmoothingQuality = "high"; g.drawImage(im, -im.width / 2, -im.height / 2); g.restore();
}
/* Blue-pencil staging guides for empty panels, like a manga rough. */
function rough(g: G, c: PCell): void {
  const [x, y, w, h] = c.box, m = Math.min(w, h), X = (u: number): number => x + w * u, Y = (v: number): number => y + h * v;
  g.save(); trace(g, c.poly); g.clip(); g.strokeStyle = PENCIL; g.globalAlpha = 0.62; g.lineWidth = 2.2; g.lineCap = "round";
  const oval = (cx: number, cy: number, rx: number, ry: number): void => { g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.stroke(); };
  const path = (...p: number[]): void => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const head = (cx: number, cy: number, r: number, turn: number): void => { oval(cx, cy, r * 0.76, r); g.beginPath(); g.ellipse(cx, cy, Math.abs(r * 0.76 * turn), r, 0, turn > 0 ? -1.57 : 1.57, turn > 0 ? 1.57 : 4.71); g.stroke(); g.beginPath(); g.ellipse(cx, cy + r * 0.04, r * 0.76, r * 0.16, 0, 0, 3.14); g.stroke(); };
  const bust = (cx: number, cy: number, r: number, turn: number): void => { head(cx, cy, r, turn); g.beginPath(); g.moveTo(cx - r * 0.3, cy + r * 0.92); g.quadraticCurveTo(cx - r * 0.34, cy + r * 1.35, cx - r * 1.7, cy + r * 1.75); g.lineTo(cx - r * 1.95, cy + r * 5); g.moveTo(cx + r * 0.3, cy + r * 0.92); g.quadraticCurveTo(cx + r * 0.34, cy + r * 1.35, cx + r * 1.7, cy + r * 1.75); g.lineTo(cx + r * 1.95, cy + r * 5); g.stroke(); };
  const rl = c.leaf.role;
  if (rl === "Pillow Shot") { path(x, Y(0.78), x + w, Y(0.78)); path(X(0.2), Y(0.95), X(0.2), Y(0.12)); path(X(0.13), Y(0.2), X(0.27), Y(0.2)); path(X(0.15), Y(0.27), X(0.25), Y(0.27)); for (const u of [0.2, 0.27]) { g.beginPath(); g.moveTo(X(0.2), Y(u)); g.quadraticCurveTo(X(0.6), Y(u + 0.16), x + w, Y(u - 0.06)); g.stroke(); } path(X(0.5), Y(0.78), X(0.5), Y(0.6), X(0.7), Y(0.46), X(0.9), Y(0.6), X(0.9), Y(0.78)); }
  else if (rl === "Tracking") { path(x, Y(0.84), x + w, Y(0.84)); for (const u of [0.34, 0.6]) { const r = h * 0.07, k = X(u); oval(k, Y(0.24), r * 0.8, r); path(k, Y(0.32), k, Y(0.58), k - r * 1.5, Y(0.84)); path(k, Y(0.58), k + r * 1.5, Y(0.84)); path(k - r * 1.2, Y(0.54), k, Y(0.4), k + r * 1.3, Y(0.52)); } for (const v of [0.2, 0.44, 0.68]) { path(X(0.03), Y(v), X(0.17), Y(v)); path(X(0.8), Y(v), X(0.94), Y(v)); } }
  else if (rl === "Extreme Close-Up") { const r = w * 0.4; g.beginPath(); g.moveTo(X(0.5) - r, Y(0.5)); g.quadraticCurveTo(X(0.5), Y(0.5) - r * 1.1, X(0.5) + r, Y(0.5)); g.quadraticCurveTo(X(0.5), Y(0.5) + r * 0.8, X(0.5) - r, Y(0.5)); g.stroke(); oval(X(0.5), Y(0.5) - r * 0.08, r * 0.36, r * 0.4); oval(X(0.5), Y(0.5) - r * 0.08, r * 0.15, r * 0.17); path(X(0.5) - r, Y(0.5) - r * 0.85, X(0.5) + r, Y(0.5) - r * 1.05); }
  else if (rl === "Match Frame") { oval(X(0.5), Y(0.5), m * 0.34, m * 0.34); path(X(0.5), y, X(0.5), y + h); path(x, Y(0.5), x + w, Y(0.5)); }
  else if (rl === "Establishing") { path(x, Y(0.62), x + w, Y(0.62)); for (const u of [0, 0.2, 0.8, 1]) path(X(0.5), Y(0.62), X(u * 1.6 - 0.3), y + h); path(X(0.06), Y(0.62), X(0.06), Y(0.16), X(0.24), Y(0.28), X(0.24), Y(0.62)); path(X(0.94), Y(0.62), X(0.94), Y(0.1), X(0.72), Y(0.26), X(0.72), Y(0.62)); for (const u of [0.42, 0.57]) { oval(X(u), Y(0.55), m * 0.022, m * 0.028); path(X(u), Y(0.58), X(u), Y(0.68), X(u) - m * 0.02, Y(0.78)); path(X(u), Y(0.68), X(u) + m * 0.02, Y(0.78)); } }
  else if (rl === "Medium") { bust(X(0.3), Y(0.36), m * 0.13, 0.5); bust(X(0.7), Y(0.32), m * 0.13, -0.5); }
  else if (rl === "Close-Up" || rl === "Reaction") bust(X(0.5), Y(0.44), m * 0.33, 0.35);
  else if (rl === "Eyeline") { const r = Math.min(w * 0.13, h * 0.34); for (const u of [0.3, 0.7]) { g.beginPath(); g.moveTo(X(u) - r, Y(0.52)); g.quadraticCurveTo(X(u), Y(0.52) - r * 0.95, X(u) + r, Y(0.52)); g.quadraticCurveTo(X(u), Y(0.52) + r * 0.7, X(u) - r, Y(0.52)); g.stroke(); oval(X(u) + r * 0.25, Y(0.52) - r * 0.06, r * 0.32, r * 0.38); path(X(u) - r, Y(0.52) - r * 0.95, X(u) + r * 0.9, Y(0.52) - r * 1.1); } }
  else if (rl === "OTS / Reverse") { const s = c.n % 2 ? 1 : -1, u = (v: number): number => X(0.5 + (v - 0.5) * s); bust(u(0.36), Y(0.4), m * 0.15, 0.5 * s); oval(u(0.84), Y(0.42), m * 0.24, m * 0.31); g.beginPath(); g.moveTo(u(0.72), Y(0.42) + m * 0.27); g.quadraticCurveTo(u(0.6), Y(0.75), u(0.44), y + h); g.stroke(); }
  else if (rl === "Insert") { oval(X(0.5), Y(0.5), m * 0.24, m * 0.24); path(X(0.5) - m * 0.34, Y(0.5), X(0.5) + m * 0.34, Y(0.5)); path(X(0.5), Y(0.5) - m * 0.34, X(0.5), Y(0.5) + m * 0.34); }
  else for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, r = m * (0.26 + (i * 7 % 5) * 0.03); path(X(0.5) + Math.cos(a) * r, Y(0.5) + Math.sin(a) * r, X(0.5) + Math.cos(a) * 1400, Y(0.5) + Math.sin(a) * 1400); }
  g.restore();
}
function tag(g: G, s: string, x: number, y: number, z: number, col: string, solid: boolean): Rect {
  g.font = "700 " + z + "px sans-serif"; const w = g.measureText(s).width + z * 1.1, h = z * 1.6;
  g.fillStyle = solid ? col : "#fff"; g.strokeStyle = solid ? "#fff" : col; g.lineWidth = 3; g.beginPath(); g.rect(x - w / 2, y - h / 2, w, h); g.fill(); g.stroke();
  g.fillStyle = solid ? "#fff" : col; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, x, y + z * 0.06); return [x - w / 2, y - h / 2, w, h];
}
function strokePath(g: G, p: number[], col: string, w: number, dash: number[], head: boolean): void {
  const n = p.length / 2, ex = p[n * 2 - 2], ey = p[n * 2 - 1]; let j = n - 2;
  while (j > 0 && Math.hypot(ex - p[j * 2], ey - p[j * 2 + 1]) < w * 4) j--;
  const a = Math.atan2(ey - p[j * 2 + 1], ex - p[j * 2]), L = w * 3.6;
  const line = (): void => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(p[i * 2], p[i * 2 + 1], (p[i * 2] + p[i * 2 + 2]) / 2, (p[i * 2 + 1] + p[i * 2 + 3]) / 2); g.lineTo(ex, ey); g.stroke(); };
  const tip = (): void => { g.beginPath(); g.moveTo(ex + Math.cos(a) * L * 0.45, ey + Math.sin(a) * L * 0.45); g.lineTo(ex - Math.cos(a - 0.52) * L, ey - Math.sin(a - 0.52) * L); g.lineTo(ex - Math.cos(a + 0.52) * L, ey - Math.sin(a + 0.52) * L); g.closePath(); };
  g.lineCap = "round"; g.lineJoin = "round"; g.setLineDash([]); g.strokeStyle = "#fff"; g.lineWidth = w + 5; line();
  if (head) { tip(); g.lineWidth = 5; g.stroke(); }
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = w; g.setLineDash(dash); line(); g.setLineDash([]);
  if (head) { tip(); g.fill(); }
}
const rand = (n: number): (() => number) => { let s = n; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; };
/* Every arrow is drawn here, once, in its own space: w by h around its centre. */
function solid(g: G, p: number[], dx: number, dy: number, k: { c: string; dark: string }): void {
  const at = (x: number, y: number): void => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i] + x, p[i + 1] + y); g.closePath(); };
  g.lineJoin = "round"; g.setLineDash([]); g.strokeStyle = "#fff"; g.lineWidth = 8; at(dx, dy); g.stroke(); at(0, 0); g.stroke(); g.fillStyle = k.dark; g.strokeStyle = k.dark; g.lineWidth = 1.5;
  for (let i = 10; i > 0; i--) { at(dx * i / 10, dy * i / 10); g.fill(); g.stroke(); }
  g.fillStyle = k.c; at(0, 0); g.fill(); g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 2; g.stroke();
}
function stampArt(g: G, id: string, w: number, h: number, s: string, flip: boolean): void {
  const k = INK[STAMP[id].key], c = k.c, X = w / 2, Y = h / 2, [base, dir] = id.split("-");
  const run = (n: number, f: (t: number) => P2): number[] => Array.from({ length: n + 1 }, (_v, i) => f(i / n)).flat();
  const dot = (x: number, y: number, r: number, fill: string): void => { g.beginPath(); g.arc(x, y, r, 0, 7); g.setLineDash([]); g.fillStyle = fill; g.strokeStyle = fill === "#fff" ? c : "#fff"; g.lineWidth = 3; g.fill(); g.stroke(); };
  const word = (q: string, x: number, y: number, z: number, col: string): void => { g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.font = "700 " + z + "px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = col; g.fillText(q, 0, z * 0.06); g.restore(); };
  g.save(); if (flip) g.scale(-1, 1);
  if (dir === "left") g.scale(-1, 1); if (dir === "down") g.scale(1, -1);
  if (base === "walk" && !dir) { const u = h * 0.19; strokePath(g, [-X + u, 0, 0, 0, X - u * 1.8, 0], c, u, [], true); dot(-X + u, 0, u, c); }
  else if (id === "walk-curve") { const u = h * 0.12; strokePath(g, run(18, (t) => [-X + u + t * (w - u * 3), Y * 0.72 - Math.sin(t * Math.PI * 0.86) * h * 0.72]), c, u, [], true); dot(-X + u, Y * 0.72, u, c); }
  else if (id === "turn") { const u = h * 0.095; strokePath(g, run(26, (t) => { const a = 2.5 + t * 4.7; return [Math.cos(a) * X * 0.7, Math.sin(a) * Y * 0.7]; }), c, u, [], true); dot(0, 0, u * 1.1, c); }
  else if (id === "enter" || id === "exit") {
    /* The box is the frame: enter ends inside it, exit starts inside it. */
    const u = h * 0.13, inn = id === "enter", fw = Math.min(w * 0.56, h * 1.25), fx = inn ? X - fw : -X;
    for (const [lw, col] of [[u * 0.6 + 5, "#fff"], [u * 0.6, c]] as [number, string][]) { g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = "round"; g.strokeRect(fx, -Y * 0.86, fw, Y * 1.72); }
    const a = inn ? -X + u : -X + fw * 0.45, b = inn ? X - fw * 0.42 : X - u * 1.8; strokePath(g, [a, 0, (a + b) / 2, 0, b, 0], c, u, [], true); dot(a, 0, u * 0.9, c);
  } else if (id === "mark") {
    for (const [lw, col] of [[h * 0.2, "#fff"], [h * 0.13, c]] as [number, string][]) { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "round"; g.beginPath(); g.moveTo(-X * 0.6, -Y * 0.82); g.lineTo(X * 0.6, Y * 0.2); g.moveTo(X * 0.6, -Y * 0.82); g.lineTo(-X * 0.6, Y * 0.2); g.stroke(); }
    if (s) { g.save(); if (flip) g.scale(-1, 1); tag(g, s, 0, Y * 0.72, h * 0.17, c, true); g.restore(); }
  } else if (id === "dolly-in") solid(g, [-X * 0.44, Y * 0.84, X * 0.44, Y * 0.84, X * 0.2, -Y * 0.22, X * 0.74, -Y * 0.22, 0, -Y * 0.96, -X * 0.74, -Y * 0.22, -X * 0.2, -Y * 0.22], 0, h * 0.075, k);
  else if (id === "dolly-out") solid(g, [-X * 0.13, -Y * 0.96, X * 0.13, -Y * 0.96, X * 0.4, Y * 0.02, X * 0.96, Y * 0.02, 0, Y * 0.84, -X * 0.96, Y * 0.02, -X * 0.36, Y * 0.02], 0, h * 0.075, k);
  else if (base === "track") {
    const hx = X - Math.min(h * 0.95, w * 0.45), fade = (col: string): CanvasGradient => { const q = g.createLinearGradient(-X, 0, X, 0); q.addColorStop(0, col + "00"); q.addColorStop(0.3, col + "59"); q.addColorStop(0.62, col + "ff"); q.addColorStop(1, col + "ff"); return q; };
    const body = (): void => { g.beginPath(); for (const [x, y] of [[-X, -Y * 0.36], [hx, -Y * 0.36], [hx, -Y * 0.96], [X, 0], [hx, Y * 0.96], [hx, Y * 0.36], [-X, Y * 0.36]]) g.lineTo(x, y); g.closePath(); };
    g.lineJoin = "round"; g.strokeStyle = fade("#ffffff"); g.lineWidth = 7; body(); g.stroke(); g.fillStyle = fade(c); g.fill();
    for (const [v, a, b] of [[-0.66, -0.94, 0.02], [0.66, -0.8, 0.02], [0.92, -0.5, -0.1]]) { const e = Math.min(b * X, hx - 8); g.fillStyle = fade(c); g.fillRect(a * X, v * Y - h * 0.025, Math.max(4, e - a * X), h * 0.05); }
  } else if (base === "crane") solid(g, [-X * 0.4, Y * 0.92, X * 0.24, Y * 0.92, X * 0.24, -Y * 0.96 + w * 0.8, X * 0.74, -Y * 0.96 + w * 0.8, -X * 0.08, -Y * 0.96, -X * 0.9, -Y * 0.96 + w * 0.8, -X * 0.4, -Y * 0.96 + w * 0.8], X * 0.2, dir === "down" ? w * 0.09 : -w * 0.09, k);
  else if (base === "pan") { const u = h * 0.15; dot(0, Y * 0.78, u * 0.6, c); strokePath(g, run(20, (t) => { const a = -2.76 + t * 2.32; return [Math.cos(a) * X * 0.88, Y * 0.62 + Math.sin(a) * h * 0.66]; }), c, u, [], true); }
  else if (base === "tilt") { const u = w * 0.15; dot(-X * 0.78, 0, u * 0.6, c); strokePath(g, run(20, (t) => { const a = 1.2 - t * 2.32; return [-X * 0.62 + Math.cos(a) * w * 0.66, Math.sin(a) * Y * 0.88]; }), c, u, [], true); }
  else if (base === "zoom") {
    const u = w * 0.035; g.setLineDash([]); for (const [lw, col] of [[6, "#fff"], [3, c]] as [number, string][]) { g.strokeStyle = col; g.lineWidth = lw; g.strokeRect(-X * 0.3, -Y * 0.3, X * 0.6, Y * 0.6); }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const o: P2 = [sx * X * 0.95, sy * Y * 0.95], i: P2 = [sx * X * 0.42, sy * Y * 0.42], a = dir === "in" ? o : i, b = dir === "in" ? i : o, q = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; strokePath(g, [...a, ...q(0.5), ...q(0.9)], c, u, [], true); }
  } else if (id === "eyeline") { const u = h * 0.17; strokePath(g, [-X + h * 0.8, 0, 0, 0, X - u * 1.8, 0], c, u, [u * 2.4, u * 2.2], true); g.beginPath(); g.moveTo(-X, 0); g.quadraticCurveTo(-X + h * 0.42, -h * 0.5, -X + h * 0.84, 0); g.quadraticCurveTo(-X + h * 0.42, h * 0.5, -X, 0); g.fillStyle = "#fff"; g.strokeStyle = c; g.lineWidth = 3.5; g.fill(); g.stroke(); g.beginPath(); g.arc(-X + h * 0.46, 0, h * 0.13, 0, 7); g.fillStyle = c; g.fill(); }
  else if (id === "rack") { const r = Y * 0.9, [a, b] = (s || "A > B").split(/\s*(?:>|→|,)\s*/); strokePath(g, [-X + r * 2.1, 0, 0, 0, X - r * 2.55, 0], c, h * 0.13, [], true); dot(-X + r, 0, r, "#fff"); dot(X - r, 0, r, c); word((a || "A").slice(0, 3), -X + r, 0, r * 0.95, c); word((b || "B").slice(0, 3), X - r, 0, r * 0.95, "#fff"); }
  else { const u = Math.max(4, h * 0.1); strokePath(g, [-X, 0, 0, 0, X, 0], c, u, [u * 4, u * 2.4, u * 0.6, u * 2.4], false); g.save(); if (flip) g.scale(-1, 1); tag(g, s || "180°", 0, 0, h * 0.46, c, false); g.restore(); }
  g.restore();
}
const stampSize = (m: Mark): P2 => { const s = STAMP[m.v]; return s.ax === "x" ? [m.z * m.l, m.z * s.r] : [m.z, m.z * s.r * m.l]; };
interface Grips { x: number; y: number; w: number; h: number; box: P2[]; pull: P2 | null; turn: P2; under: boolean; low: number; high: number }
function grips(m: Mark, c: PCell): Grips {
  const [x, y] = toPage(m.pts, c.box), [w, h] = stampSize(m), r = m.a * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r), at = (u: number, v: number): P2 => [x + u * cs - v * sn, y + u * sn + v * cs], U = w / 2 + 12, V = h / 2 + 12;
  const box = [at(-U, -V), at(U, -V), at(U, V), at(-U, V)], top = at(0, -V - 44), under = top[0] < 14 || top[0] > PW - 14 || top[1] < 14 || top[1] > PH - 14, s = STAMP[m.v];
  return { x, y, w, h, box, pull: s.st ? (s.ax === "x" ? at(U, 0) : at(0, V)) : null, turn: under ? at(0, V + 44) : top, under, low: Math.max(...box.map((q) => q[1])), high: Math.min(...box.map((q) => q[1])) };
}
function drawMark(g: G, m: Mark, c: PCell): Rect {
  const p = toPage(m.pts, c.box), x = p[0], y = p[1], ink = m.w ? "#fff" : "#0b0b0c", back = m.w ? "#0b0b0c" : "#fff";
  g.save(); let r: Rect = [x - 20, y - 20, 40, 40];
  if (m.k === "stamp") { const [w, h] = stampSize(m); g.translate(x, y); g.rotate(m.a * Math.PI / 180); stampArt(g, m.v, w, h, m.s, m.f); }
  else if (m.k === "ink") {
    trace(g, c.poly); g.clip(); g.beginPath();
    if (p.length === 2) {
      g.fillStyle = ink; g.arc(x, y, m.z / 2, 0, Math.PI * 2); g.fill();
    } else {
      g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = ink; g.lineWidth = m.z;
      g.moveTo(x, y);
      for (let i = 2; i < p.length - 2; i += 2) g.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
      g.lineTo(p[p.length - 2], p[p.length - 1]); g.stroke();
    }
  }
  else if (m.k === "balloon" || m.k === "box") {
    const text = (m.s || " ").toUpperCase(), z = m.z, tall = /[\u3040-\u30ff\u4e00-\u9fff]/.test(text) && !/[A-Z]/.test(text), lh = z * 1.22;
    g.font = "700 " + z + "px " + LETTER; g.textBaseline = "middle";
    const cols = tall ? text.split("\n").flatMap((q) => { const k = Math.max(4, Math.ceil(Math.sqrt(q.length * 2.2))), o: string[] = []; for (let i = 0; i < q.length; i += k) o.push(q.slice(i, i + k)); return o; }) : [];
    const rows = tall ? [] : wrap(g, text, m.k === "box" ? z * 13 : Math.max(z * 5, Math.sqrt(g.measureText(text).width * lh * 1.9)));
    const tw = tall ? cols.length * z * 1.3 : Math.max(...rows.map((q) => g.measureText(q).width)), th = tall ? Math.max(...cols.map((q) => q.length)) * z * 1.08 : rows.length * lh;
    const put = (): void => { g.fillStyle = "#0b0b0c"; g.textAlign = "center"; if (tall) cols.forEach((q, i) => [...q].forEach((ch, j) => g.fillText(ch, x + tw / 2 - z * 0.65 - i * z * 1.3, y - th / 2 + z * 0.54 + j * z * 1.08))); else rows.forEach((q, i) => g.fillText(q, x, y - th / 2 + lh * (i + 0.54))); };
    g.lineJoin = "round";
    if (m.k === "box") { const w = tw + z * 1.2, h = th + z * 0.9; g.fillStyle = "#fff"; g.strokeStyle = "#0b0b0c"; g.lineWidth = 3.4; g.fillRect(x - w / 2, y - h / 2, w, h); g.strokeRect(x - w / 2, y - h / 2, w, h); put(); r = [x - w / 2, y - h / 2, w, h]; }
    else {
      const rx = tw * 0.66 + z * 0.9, ry = th * 0.68 + z * 0.85, tx = (p[2] ?? x) - x, ty = (p[3] ?? y) - y, a = Math.atan2(ty / ry, tx / rx), far = Math.hypot(tx / rx, ty / ry) > 1.08;
      const body = (): void => {
        g.beginPath();
        if (m.v === "shout") { const R = rand(9), n = 26; for (let i = 0; i < n * 2; i++) { const t = i / n * Math.PI, k = i % 2 ? 1.02 : 1.24 + R() * 0.24; g.lineTo(x + Math.cos(t) * rx * k, y + Math.sin(t) * ry * k); } g.closePath(); }
        else if (m.v === "thought") { const n = 11; for (let i = 0; i < n; i++) { const t = i / n * 6.283, u = (i + 1) / n * 6.283, q = (t + u) / 2; if (!i) g.moveTo(x + Math.cos(t) * rx, y + Math.sin(t) * ry); g.quadraticCurveTo(x + Math.cos(q) * rx * 1.34, y + Math.sin(q) * ry * 1.34, x + Math.cos(u) * rx, y + Math.sin(u) * ry); } g.closePath(); }
        else g.ellipse(x, y, rx, ry, 0, 0, 7);
      };
      const tail = (): void => { g.beginPath(); const at = (t: number, k: number): P2 => [x + Math.cos(t) * rx * k, y + Math.sin(t) * ry * k], A = at(a - 0.2, 0.93), B = at(a + 0.2, 0.93); g.moveTo(A[0], A[1]); g.quadraticCurveTo((A[0] + p[2]) / 2 + ty * 0.07, (A[1] + p[3]) / 2 - tx * 0.07, p[2], p[3]); g.quadraticCurveTo((B[0] + p[2]) / 2 + ty * 0.07, (B[1] + p[3]) / 2 - tx * 0.07, B[0], B[1]); };
      g.strokeStyle = "#0b0b0c"; g.fillStyle = "#fff"; g.lineWidth = 7.4; if (m.v === "whisper") g.setLineDash([9, 10]);
      body(); g.stroke(); if (far && m.v !== "thought") { tail(); g.stroke(); }
      g.setLineDash([]); body(); g.fill(); if (far && m.v !== "thought") { tail(); g.fill(); }
      if (far && m.v === "thought") for (const [k, q] of [[0.35, 11], [0.68, 8], [1, 5]]) { const e: P2 = [x + Math.cos(a) * rx * 1.2, y + Math.sin(a) * ry * 1.2]; g.lineWidth = 3.6; g.beginPath(); g.arc(e[0] + (p[2] - e[0]) * k, e[1] + (p[3] - e[1]) * k, q, 0, 7); g.fill(); g.stroke(); }
      put(); r = [x - rx, y - ry, rx * 2, ry * 2];
    }
  } else if (m.k === "sfx") {
    const t = [...(m.s || " ")], f = (i: number): string => "900 " + Math.round(m.z * (0.82 + 0.4 * (t.length > 1 ? i / (t.length - 1) : 0.5))) + "px " + HEAVY, w = t.map((ch, i) => { g.font = f(i); return g.measureText(ch).width * 0.96; }), sum = w.reduce((a, b) => a + b, 0);
    g.translate(x, y); g.rotate(m.a * Math.PI / 180); g.transform(1, 0, -0.18, 1, 0, 0); g.textAlign = "left"; g.textBaseline = "middle"; g.lineJoin = "miter"; g.miterLimit = 3;
    for (const pass of [0, 1]) { let q = -sum / 2; t.forEach((ch, i) => { g.font = f(i); const up = (i % 2 ? -1 : 1) * m.z * 0.04; if (pass) { g.fillStyle = ink; g.fillText(ch, q, up); } else { g.strokeStyle = back; g.lineWidth = m.z * 0.2; g.strokeText(ch, q, up); } q += w[i]; }); }
    r = [x - sum / 2 - m.z * 0.15, y - m.z * 0.62, sum + m.z * 0.3, m.z * 1.24];
  } else {
    const dx = p[2] - x, dy = p[3] - y, len = Math.hypot(dx, dy) || 1, R = rand(31), far = c.box[2] + c.box[3];
    trace(g, c.poly); g.clip(); g.fillStyle = ink; g.beginPath();
    if (m.k === "focus") for (let i = 0; i < 170; i++) { const a = (i + R() * 0.9) / 170 * 6.283, r0 = len * (1 + R() * R() * 0.8), w = far * (0.0012 + R() * 0.0062), cs = Math.cos(a), sn = Math.sin(a); g.moveTo(x + cs * r0, y + sn * r0); g.lineTo(x + cs * far - sn * w, y + sn * far + cs * w); g.lineTo(x + cs * far + sn * w, y + sn * far - cs * w); g.closePath(); }
    else { const ux = dx / len, uy = dy / len; for (let i = 0; i < 64; i++) { const o = (R() - 0.5) * far, s = (R() - 0.7) * far, l = far * (0.3 + R() * 0.7), w = 0.6 + R() * 3, X = x + ux * s - uy * o, Y = y + uy * s + ux * o; g.moveTo(X, Y); g.lineTo(X + ux * l * 0.8 - uy * w, Y + uy * l * 0.8 + ux * w); g.lineTo(X + ux * l, Y + uy * l); g.lineTo(X + ux * l * 0.8 + uy * w, Y + uy * l * 0.8 - ux * w); g.closePath(); } }
    g.fill();
  }
  g.restore(); return r;
}
type Cache = Map<string, { key: string; c: HTMLCanvasElement; sharp: boolean }>;
/* While something is being dragged the finish is worked out at this fixed small scale, then redone sharp. */
const DRAFT = 0.38;
/* One panel's art and border, at scale S with the page origin at tx, ty in device pixels. */
function drawCell(g: G, S: number, tx: number, ty: number, c: PCell, guide: boolean, cache: Cache | null, how: "" | "low" | "draft" = "", border = true): void {
  const q = c.leaf, b = c.box; g.setTransform(S, 0, 0, S, tx, ty);
  if (q.img && ART[q.img]) {
    if (q.fx === "none") { const s = pick(q.img, drawnAt(q, b, S), how === "low"); g.save(); trace(g, c.poly); g.clip(); placeArt(g, q, b, s.im); g.restore(); }
    else {
      const finish = (k: number, im: ImageBitmap | HTMLCanvasElement): { c: HTMLCanvasElement; x: number; y: number } => { const x = Math.floor(b[0] * k), y = Math.floor(b[1] * k), W = Math.ceil(b[2] * k) + 1, H = Math.ceil(b[3] * k) + 1, s = sheet(W, H); s.fillStyle = "#fff"; s.fillRect(0, 0, W, H); s.setTransform(k, 0, 0, k, -x, -y); placeArt(s, q, b, im); s.setTransform(1, 0, 0, 1, 0, 0); mangafy(s, W, H, k, q.fx, q.lev, x, y); return { c: s.canvas, x, y }; };
      const x0 = Math.floor(b[0] * S), y0 = Math.floor(b[1] * S), key = [q.img, ART[q.img].ver, q.z, q.ox, q.oy, q.rot, q.flip, q.fx, q.lev, b[0], b[1], b[2], b[3], S].join();
      let hit = cache?.get(q.id); const same = hit?.key === key;
      g.save(); trace(g, c.poly); g.clip();
      if (!same && how === "draft" && S > DRAFT) { const d = finish(DRAFT, ART[q.img].low); g.drawImage(d.c, d.x / DRAFT, d.y / DRAFT, d.c.width / DRAFT, d.c.height / DRAFT); }
      else {
        if (!hit || !same || !hit.sharp) { const s = pick(q.img, drawnAt(q, b, S), how === "low"); if (!hit || !same || s.sharp) { hit = { key, c: finish(S, s.im).c, sharp: s.sharp }; if (cache) { cache.delete(q.id); cache.set(q.id, hit); if (cache.size > 30) cache.delete([...cache.keys()][0]); } } }
        g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(hit.c, x0 + tx, y0 + ty);
      }
      g.restore();
    }
  } else { trace(g, c.poly); g.fillStyle = "#fff"; g.fill(); if (guide) rough(g, c); }
  if (border) { trace(g, c.poly); g.lineJoin = "miter"; g.strokeStyle = "#0b0b0c"; g.lineWidth = 5; g.stroke(); }
}
/* Inks first, then lettering, then direction on top. */
const rank = (m: Mark): number => (m.k === "focus" || m.k === "speed" || m.k === "ink" ? 0 : m.k === "stamp" ? 2 : 1);
interface Opt { how: "" | "draft"; layers: Show; rough: boolean; numbers: boolean; path: boolean; sel: string; hot: string; cut: string; mark: string; accent: string; cache: Cache | null; hits: Map<string, Rect> | null; extra: Mark | null }
const PLAIN: Opt = { how: "", layers: ALL, rough: false, numbers: false, path: false, sel: "", hot: "", cut: "", mark: "", accent: BLUE, cache: null, hits: null, extra: null };
function drawPage(g: G, S: number, pg: Leafy, o: Opt): Layout {
  const L = laid(pg), rtl = pg.rtl;
  g.setTransform(S, 0, 0, S, 0, 0); g.globalAlpha = 1; g.save(); g.beginPath(); g.rect(0, 0, PW, PH); g.clip(); g.fillStyle = "#fff"; g.fillRect(0, 0, PW, PH);
  const all = o.extra ? [...pg.marks, o.extra] : pg.marks;
  for (const c of L.cells) drawCell(g, S, 0, 0, c, o.rough && !hasSketch(all, c.leaf.id), o.cache, o.how);
  for (const z of [0, 1, 2]) for (const m of all) { const c = L.cells.find((q) => q.leaf.id === m.p); if (c && rank(m) === z && o.layers[layerOf(m)]) { const r = drawMark(g, m, c); o.hits?.set(m.id, r); } }
  if (o.numbers) for (const c of L.cells) {
    const p = c.poly.reduce((a, v) => ((rtl ? v[0] : -v[0]) - v[1] * 1.2 > (rtl ? a[0] : -a[0]) - a[1] * 1.2 ? v : a)), x = clamp(p[0], 10, PW - 10) + (rtl ? -28 : 28), y = Math.max(8, p[1]) + 28;
    g.fillStyle = "#0b0b0c"; g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#fff"; g.font = "700 19px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(c.n), x, y + 1);
  }
  if (o.path) for (let i = 1; i < L.cells.length; i++) { const a = L.cells[i - 1].box, b = L.cells[i].box; strokePath(g, [a[0] + a[2] / 2, a[1] + a[3] / 2, b[0] + b[2] / 2, b[1] + b[3] / 2], PENCIL, 5, [], true); }
  if (pg.notes && (o.rough || o.numbers)) for (const c of L.cells) {
    const x = rtl ? 46 : 690; let y = c.box[1] + 26; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = "#1c1c1e"; g.font = "700 21px sans-serif"; g.fillText(c.n + ". " + (c.leaf.beat || c.leaf.role), x, y);
    g.font = "20px sans-serif"; g.fillStyle = c.leaf.cap ? "#1c1c1e" : "#5b8db5"; for (const r of wrap(g, c.leaf.cap || "Write the beat for this panel.", 262).slice(0, 9)) { y += 28; g.fillText(r, x, y); }
  }
  for (const c of L.cells) if (c.leaf.id === o.sel || c.leaf.id === o.hot) { trace(g, c.poly); g.strokeStyle = o.accent; g.lineWidth = c.leaf.id === o.hot ? 14 : 7; g.stroke(); }
  const k = L.cuts.find((c) => c.id === o.cut); if (k) { g.strokeStyle = o.accent; g.lineWidth = 6; g.lineCap = "round"; g.setLineDash([2, 14]); g.beginPath(); g.moveTo(k.p[0], k.p[1]); g.lineTo(k.q[0], k.q[1]); g.stroke(); g.setLineDash([]); }
  const m = pg.marks.find((q) => q.id === o.mark), mc = m && L.cells.find((q) => q.leaf.id === m.p);
  if (m && mc && o.layers[layerOf(m)]) {
    g.strokeStyle = o.accent; g.lineWidth = 2.5;
    if (m.k === "stamp") {
      const q = grips(m, mc), mid: P2 = q.under ? [(q.box[2][0] + q.box[3][0]) / 2, (q.box[2][1] + q.box[3][1]) / 2] : [(q.box[0][0] + q.box[1][0]) / 2, (q.box[0][1] + q.box[1][1]) / 2];
      g.setLineDash([8, 6]); trace(g, q.box); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(mid[0], mid[1]); g.lineTo(q.turn[0], q.turn[1]); g.stroke(); g.fillStyle = "#fff"; g.lineWidth = 4;
      for (const v of q.box) { g.beginPath(); g.rect(v[0] - 8, v[1] - 8, 16, 16); g.fill(); g.stroke(); }
      if (q.pull) { g.save(); g.translate(q.pull[0], q.pull[1]); g.rotate(m.a * Math.PI / 180); g.beginPath(); if (STAMP[m.v].ax === "x") g.rect(-6, -13, 12, 26); else g.rect(-13, -6, 26, 12); g.fill(); g.stroke(); g.restore(); }
      g.beginPath(); g.arc(q.turn[0], q.turn[1], 11, 0, 7); g.fill(); g.stroke();
    } else {
      const p = toPage(m.pts, mc.box), xs = p.filter((_v, i) => !(i % 2)), ys = p.filter((_v, i) => i % 2), r = p.length > 4 ? [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)] : o.hits?.get(m.id) || [p[0] - 20, p[1] - 20, 40, 40];
      g.setLineDash([8, 6]); g.strokeRect(r[0] - 8, r[1] - 8, r[2] + 16, r[3] + 16); g.setLineDash([]);
      if (p.length === 4) { g.fillStyle = "#fff"; g.lineWidth = 4; g.beginPath(); g.arc(p[2], p[3], 10, 0, 7); g.fill(); g.stroke(); }
    }
  }
  g.restore(); return L;
}
/* One panel cut out of its page and centred in a W by H frame at X, Y. Wordless drops lettering but keeps drawn lines. */
interface CutOpt { frame: FrameMode; low?: boolean; layers: Show; words: boolean; fill: boolean; bg: string; cache: Cache | null }
// Change the aperture around the source image in page units. Keeping its scale
// makes annotations follow the same source pixels, even after a flip or rotation.
function cinemaCell(cell: PCell, ratio: number): { image: PCell; marks: PCell } {
  const q = cell.leaf, a = ART[q.img], [, , bw, bh] = cell.box;
  const h = a ? Math.max(bw / a.w, bh / a.h) / Math.max(ratio / a.w, 1 / a.h) : Math.max(bw / ratio, bh);
  const w = ratio * h, image: PCell = { ...cell, box: [0, 0, w, h], poly: [[0,0],[w,0],[w,h],[0,h]] };
  const marks: PCell = { ...image, box: [(w - bw) * (0.5 + (a ? q.ox : 0)), (h - bh) * (0.5 + (a ? q.oy : 0)), bw, bh] };
  return { image, marks };
}
function drawCut(g: G, X: number, Y: number, W: number, H: number, s: Shot, o: CutOpt): void {
  const cinema = o.frame !== "manga", { image, marks } = cinema ? cinemaCell(s.cell, W / H) : { image: s.cell, marks: s.cell };
  const b = image.box, k = cinema ? W / b[2] : o.fill ? Math.max(W / b[2], H / b[3]) : Math.min(W / (b[2] + 12), H / (b[3] + 12));
  const tx = cinema ? X : Math.round(X + W / 2 - (b[0] + b[2] / 2) * k), ty = cinema ? Y : Math.round(Y + H / 2 - (b[1] + b[3] / 2) * k);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(X, Y, W, H); g.clip(); g.fillStyle = cinema ? "#fff" : o.bg; g.fillRect(X, Y, W, H);
  drawCell(g, k, tx, ty, image, !hasSketch(s.pg.marks, s.id), o.cache, o.low ? "low" : "", !cinema);
  g.setTransform(k, 0, 0, k, tx, ty);
  for (const z of [0, 1, 2]) for (const m of s.pg.marks) if (m.p === s.id && rank(m) === z && o.layers[layerOf(m)] && (o.words || !WORDS.includes(m.k))) drawMark(g, m, marks);
  g.restore();
}
/* The director's board adds a notes column beside the page. */
function drawBoard(g: G, S: number, d: Deck, i: number): void {
  const pg = d.pages[i]; g.fillStyle = "#fff"; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  const L = drawPage(g, S, pg, { ...PLAIN, numbers: true });
  g.setTransform(S, 0, 0, S, 0, 0); g.strokeStyle = "#0b0b0c"; g.lineWidth = 2; g.beginPath(); g.moveTo(PW + 6, 50); g.lineTo(PW + 6, PH - 50); g.stroke();
  g.textAlign = "left"; g.textBaseline = "alphabetic"; let y = 78; const x = PW + 34, say = (s: string, f: string, c: string, lh: number, max = 99): void => { g.font = f; g.fillStyle = c; for (const r of wrap(g, s, 496).slice(0, max)) { if (y < PH - 24) g.fillText(r, x, y); y += lh; } };
  say(d.title || "Untitled storyboard", "700 30px sans-serif", "#0b0b0c", 38, 2); say("Page " + (i + 1) + " of " + d.pages.length + ". Read " + (pg.rtl ? "right to left." : "left to right."), "21px sans-serif", "#444", 34);
  for (const q of KEYS.slice(0, 4)) { g.fillStyle = q.c; g.fillRect(x, y - 16, 20, 20); g.font = "20px sans-serif"; g.fillStyle = "#222"; g.fillText(q.name, x + 32, y + 1); y += 29; }
  const each = Math.max(1, Math.floor(((PH - 60 - y) / L.cells.length - 104) / 25));
  for (const c of L.cells) {
    const q = c.leaf, mv = movesOf(pg, q.id); y += 18; say(c.n + ". " + (q.beat || q.role) + (q.beat && q.beat !== q.role ? " (" + q.role + ")" : "") + ", " + q.dur.toFixed(1) + " s", "700 21px sans-serif", "#0b0b0c", 27, 2);
    if (mv.length) say(mv.join(", "), "19px sans-serif", "#222", 25, 2);
    const note = [q.cap, q.aud && "Audio: " + q.aud, q.camn && "Camera: " + q.camn].filter(Boolean).join("\n"); if (note) say(note, "19px sans-serif", "#444", 25, each);
  }
}
/* Storyboard sheet: twelve cuts, three across, like a printed board. */
const SHEET = 12;
function drawSheet(shots: Shot[], n: number, title: string, layers: Show, frame: FrameMode): HTMLCanvasElement {
  const list = shots.slice(n * SHEET, n * SHEET + SHEET), rows = Math.ceil(list.length / 3), W = 780, IH = Math.round(W / formats[frame]), RH = IH + 210, g = sheet(2520, 170 + rows * RH), tot = shots.reduce((a, s) => a + s.leaf.dur, 0);
  g.fillStyle = "#fff"; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = "#0b0b0c"; g.font = "700 44px sans-serif"; g.fillText((title || "Untitled storyboard").slice(0, 60), 60, 82);
  g.font = "28px sans-serif"; g.fillStyle = "#444"; g.fillText(shots.length + " cuts, " + tot.toFixed(1) + " s. Sheet " + (n + 1) + " of " + Math.ceil(shots.length / SHEET), 60, 124);
  let kx = 1130; for (const q of KEYS.slice(0, 4)) { g.fillStyle = q.c; g.fillRect(kx, 100, 24, 24); g.fillStyle = "#222"; g.font = "24px sans-serif"; g.fillText(q.l, kx + 34, 121); kx += g.measureText(q.l).width + 78; }
  list.forEach((s, i) => {
    const x = 60 + (i % 3) * (W + 30), y = 160 + Math.floor(i / 3) * RH, q = s.leaf; drawCut(g, x, y, W, IH, s, { frame, layers, words: layers.text, fill: false, bg: "#ececef", cache: null });
    g.textAlign = "left"; g.textBaseline = "alphabetic"; let ty = y + IH + 34; g.fillStyle = "#0b0b0c"; g.font = "700 25px sans-serif"; g.fillText(n * SHEET + i + 1 + ". " + (q.beat || q.role) + ", " + q.dur.toFixed(1) + " s", x, ty); g.font = "22px sans-serif"; g.fillStyle = "#555"; ty += 30; g.fillText("Page " + (s.pi + 1) + ", panel " + s.cell.n + (movesOf(s.pg, s.id).length ? ". " + movesOf(s.pg, s.id).join(", ") : ""), x, ty, W); g.fillStyle = "#222";
    for (const r of wrap(g, [q.cap, q.aud && "Audio: " + q.aud, q.camn && "Camera: " + q.camn].filter(Boolean).join("\n"), W).slice(0, 4)) { ty += 28; g.fillText(r, x, ty); }
  });
  return g.canvas;
}

/* ---------- project file, and the copy this browser keeps ---------- */
const FORMAT = "manga-board/2", FAMILY = "manga-board/", KEEP = "manga-board/autosave";
const breathe = (): Promise<void> => new Promise((ok) => setTimeout(ok, 0));
// Isolate image cache keys between imports, but keep stable references in saved project files.
const sourceIds = new WeakMap<Art, string>();
type RecoveredLeaf = Leaf & { missingImageId?: string };
function serialize<T>(d: Deck, images: Record<string, T>) {
  const used = new Set<string>(), names = new Map<string, string>();
  for (const p of d.pages) for (const q of leaves(p.tree) as RecoveredLeaf[]) {
    if (!q.img && q.missingImageId) used.add(q.missingImageId);
  }
  const external = (n: PNode): PNode => {
    if (n.t === "cut") return { ...n, a: external(n.a), b: external(n.b) };
    const { missingImageId, ...panel } = n as RecoveredLeaf;
    if (!n.img) return { ...panel, img: missingImageId || "" };
    let id = names.get(n.img);
    if (!id) {
      // Two distinct images can share a source name, for example after adding a built-in sample.
      const base = sourceIds.get(ART[n.img]) || n.img;
      id = base;
      for (let i = 2; used.has(id); i++) id = base + "-" + i;
      used.add(id); names.set(n.img, id);
    }
    return { ...panel, img: id };
  };
  const pages = d.pages.map((p) => ({ ...p, tree: external(p.tree) }));
  const files = Object.fromEntries(Object.entries(images).map(([id, data]) => [names.get(id) || id, data]));
  return { format: FORMAT, ...d, pages, images: files };
}
// Use the same working images for browser recovery and portable JSON.
async function boardImages(d: Deck): Promise<Record<string, Blob>> {
  const images: Record<string, Blob> = {};
  for (const id of new Set(d.pages.flatMap(picturesOf))) {
    const a = ART[id];
    if (!a.blob && a.full instanceof HTMLCanvasElement) a.blob = await toBlob(a.full, "image/png");
    if (!a.blob) throw new Error("An image could not be saved.");
    images[id] = a.blob;
  }
  return images;
}
async function toFile(d: Deck): Promise<string> {
  const images: Record<string, string> = {};
  for (const [id, blob] of Object.entries(await boardImages(d))) images[id] = await toUrl(blob);
  return JSON.stringify(serialize(d, images));
}
const DAMAGED = "That storyboard file is damaged and could not be opened. Your current work is unchanged.";
/* Count missing artwork once per image, even when several panels share it. */
const missingNotice = (n: number): string => n + (n === 1 ? " image is missing" : " images are missing") + " or could not be read.";
async function fromFile(text: string, tell: (s: string) => void = () => undefined): Promise<{ deck: Deck; lost: number }> {
  let d: Record<string, unknown>;
  try { d = JSON.parse(text) as Record<string, unknown>; } catch { throw new Error("That file is not valid JSON. Your current work is unchanged."); }
  if (!String(d?.format).startsWith(FAMILY) || !Array.isArray(d.pages) || !d.pages.length) throw new Error("That is not a storyboard saved from this page. Your current work is unchanged.");
  try { return await unpack(d, tell); } catch { throw new Error(DAMAGED); }
}
async function unpack(d: Record<string, unknown>, tell: (s: string) => void): Promise<{ deck: Deck; lost: number }> {
  const num = (v: unknown, a: number, b: number, z: number): number => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : z), str = (v: unknown): string => (typeof v === "string" ? v : "");
  const used = new Set<string>(); let ids: Record<string, string> = {};
  const name = (v: unknown): string => { const was = str(v), id = was && !used.has(was) ? was : uid(); used.add(id); if (was) ids[was] = id; return id; };
  const node = (v: unknown): PNode => {
    const q = (v || {}) as Record<string, unknown>;
    if (q.t === "cut") return { t: "cut", id: name(q.id), dir: q.dir === "v" ? "v" : "h", at: num(q.at, 0.1, 0.9, 0.5), slant: num(q.slant, -30, 30, 0), a: node(q.a), b: node(q.b) };
    const role = ROLES.includes(q.role as Role) ? (q.role as Role) : "Medium";
    return leaf(role, str(q.beat), str(q.hint), { id: name(q.id), cap: str(q.cap), aud: str(q.aud), camn: str(q.camn), dur: num(q.dur, 0.1, 60, SECS[role]), skip: q.skip === true, link: str(q.link), img: str(q.img) || str(q.missingImageId), z: num(q.z, 0.5, 3, 1), ox: num(q.ox, -3, 3, 0), oy: num(q.oy, -3, 3, 0), rot: num(q.rot, -15, 15, 0), flip: q.flip === true, fx: q.fx === "none" || q.fx === "ink" ? q.fx : "tone", lev: num(q.lev, -0.4, 0.4, 0), bleed: q.bleed === true });
  };
  const pages = (d.pages as Record<string, unknown>[]).filter((p) => p && typeof p === "object" && p.tree).map((p): Leafy => {
    ids = {}; let tree = node(p.tree); const rtl = typeof p.rtl === "boolean" ? p.rtl : d.rtl !== false, gut = num(p.gut, 4, 60, 20), notes = p.notes === true, cells = layout({ tree, gut, notes }, rtl).cells, marks: Mark[] = [];
    for (const m of (Array.isArray(p.marks) ? p.marks : []) as (Omit<Mark, "k"> & { k: string })[]) {
      const own = m && ids[m.p], cell = cells.find((c) => c.leaf.id === own); if (!own || !cell || !Array.isArray(m.pts) || m.pts.length < 2 || m.pts.length % 2 || !m.pts.every((v) => Number.isFinite(v))) continue;
      const base = { id: uid(), p: own, pts: m.pts.map((v) => clamp(v, -4, 5)), s: str(m.s).slice(0, 400), z: num(m.z, 2, 900, 20), a: num(m.a, -180, 180, 0), v: str(m.v), w: m.w === true, l: num(m.l, 0.3, 5, 1), f: m.f === true };
      if (m.k === "stamp") { if (Object.hasOwn(STAMP, base.v)) marks.push({ ...base, k: "stamp", pts: base.pts.slice(0, 2), z: Math.max(40, base.z) }); continue; }
      if (["balloon", "box", "sfx", "ink", "focus", "speed"].includes(m.k)) { marks.push({ ...base, k: m.k as Kind }); continue; }
      /* Files from the first version: free arrows become the matching preset, and lens callouts become camera notes. */
      const w = toPage(m.pts, cell.box), n = w.length, dx = w[n - 2] - w[0], dy = w[n - 1] - w[1], len = Math.hypot(dx, dy), mid = toLocal([w[0] + dx / 2, w[1] + dy / 2], cell.box), S = base.s.toUpperCase(), left = dx < 0;
      const add = (v: string, line: boolean, s = ""): void => { marks.push({ ...base, k: "stamp", v, pts: mid, s, w: false, f: false, z: line && len > 40 ? clamp(len, 60, 900) : 170, a: line && len > 40 ? Math.round(Math.atan2(dy, dx) * 180 / Math.PI) : 0 }); };
      if (m.k === "move") add("walk", true); else if (m.k === "eye") add("eyeline", true); else if (m.k === "stand") add("mark", false, base.s);
      else if (m.k === "cam") add(S.includes("PAN") ? (left ? "pan-left" : "pan-right") : S.includes("TILT") ? (dy > 0 ? "tilt-down" : "tilt-up") : S.includes("TRACK") ? (left ? "track-left" : "track-right") : S.includes("OUT") ? "zoom-out" : S.includes("ZOOM") ? "zoom-in" : "dolly-in", false);
      else if (m.k === "tech") { if (S.includes("AXIS")) add("axis", true, "180°"); else if (S.includes("RACK")) add("rack", false, "A > B"); else if (base.s) tree = mapNode(tree, own, (q) => ({ ...q, camn: [(q as Leaf).camn, base.s].filter(Boolean).join(", ") }) as Leaf); }
    }
    return { id: uid(), tree, marks, gut, notes, rtl, pat: str(p.pat) };
  });
  const templates = (Array.isArray(d.templates) ? (d.templates as Record<string, unknown>[]).filter((q) => q && q.tree) : []).map((q): Template => ({ id: uid(), name: str(q.name) || "Untitled layout", tree: bare(node(q.tree)), gut: num(q.gut, 4, 60, 20), notes: q.notes === true }));
  if (!pages.length) throw new Error(DAMAGED);
  const images = (d.images && typeof d.images === "object" ? d.images : {}) as Record<string, unknown>;
  const panels = pages.flatMap((p) => leaves(p.tree)).filter((q) => q.img);
  const files = [...new Set(panels.map((q) => q.img))], loaded = new Map<string, string>();
  let done = 0;
  const one = async (id: string): Promise<void> => {
    try {
      const source = Object.hasOwn(images, id) ? images[id] : undefined;
      let blob: Blob;
      if (source instanceof Blob) blob = source;
      else {
        const url = str(source), m = /^data:(image\/[a-z+]+);base64,/.exec(url);
        if (!m) throw new Error(NOT_IMAGE);
        const s = atob(url.slice(m[0].length)), u = new Uint8Array(s.length);
        for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
        blob = new Blob([u], { type: m[1] });
      }
      // File IDs belong to their source board. Other boards and undo history keep their own pixels.
      const key = await takeImage(blob);
      sourceIds.set(ART[key], id);
      loaded.set(id, key);
    } catch { /* An unresolved reference is retained below without using another board's image. */ }
    done++; if (files.length > 8) tell("Opening image " + done + " of " + files.length + ".");
  };
  let at = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (at < files.length) await one(files[at++]); }));
  // These leaves were just parsed and are not shared with a live board yet.
  for (const q of panels) {
    const key = loaded.get(q.img);
    if (key) q.img = key;
    else Object.assign(q, { missingImageId: q.img, img: "" });
  }
  const lost = files.length - loaded.size;
  return { deck: { title: str(d.title), pages, order: (Array.isArray(d.order) ? d.order : []).filter((v): v is string => typeof v === "string"), templates, frame: readFrame(d.frame) }, lost };
}
function download(b: Blob, name: string): void { const a = document.createElement("a"), u = URL.createObjectURL(b); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }

/* ---------- UI parts ---------- */
type Theme = ReturnType<typeof useTheme>;
const field = (t: Theme): CSSProperties => ({ width: "100%", boxSizing: "border-box", font: "inherit", fontSize: 14, lineHeight: "20px", color: t.text.primary, background: t.fill.secondary, border: "1px solid transparent", borderRadius: t.radius.md, padding: "6px 9px" });
function Btn(p: { children: ReactNode; onClick: () => void; on?: boolean; solid?: boolean; off?: boolean; label?: string }) {
  const t = useTheme();
  return <button className={p.solid?"btn primary":"btn"} type="button" aria-label={p.label} title={p.label} aria-pressed={p.on} disabled={p.off} onClick={p.onClick} style={{ font: "inherit", fontSize: 14, lineHeight: "20px", fontWeight: t.weight.medium, padding: "5px 10px", borderRadius: t.radius.md, cursor: p.off ? "default" : "pointer", whiteSpace: "nowrap", opacity: p.off ? 0.4 : 1, border: "1px solid " + (p.on ? t.text.primary : "transparent"), background: p.solid ? t.fill.primary : t.fill.secondary, color: p.solid ? t.text.onPrimary : t.text.primary }}>{p.children}</button>;
}
function Seg<T extends string>(p: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void; label: string }) {
  const t = useTheme();
  return <div className="segments" role="group" aria-label={p.label} style={{ display: "flex", gap: 2, padding: 3, borderRadius: t.radius.lg, background: t.fill.secondary }}>{p.options.map((o) => <button key={o.v} type="button" aria-pressed={o.v === p.value} onClick={() => p.onChange(o.v)} style={{ font: "inherit", fontSize: 14, lineHeight: "20px", fontWeight: t.weight.medium, padding: "5px 10px", flex: "1 1 auto", border: 0, borderRadius: t.radius.md, cursor: "pointer", background: o.v === p.value ? t.bg.elevated : "transparent", color: o.v === p.value ? t.text.primary : t.text.secondary }}>{p.label==="Mode"?<Icon name={o.v==="align"?"photo":"annotate"}/>:null}{o.l}</button>)}</div>;
}
function Slide(p: { label: string; value: number; min: number; max: number; step: number; show: string; onChange: (v: number) => void; off?: boolean }) {
  const t = useTheme();
  return <label style={{ display: "block", opacity: p.off ? 0.4 : 1 }}><span style={{ display: "flex", justifyContent: "space-between", fontSize: 13, lineHeight: "18px", color: t.text.secondary }}>{p.label}<b style={{ color: t.text.primary, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{p.show}</b></span><input type="range" aria-label={p.label} disabled={p.off} min={p.min} max={p.max} step={p.step} value={p.value} onChange={(e: ChangeEvent<HTMLInputElement>) => p.onChange(Number(e.target.value))} style={{ width: "100%", margin: "3px 0 0", accentColor: t.text.primary }} /></label>;
}
function Group(p: { title: string; children: ReactNode }) {
  const t = useTheme();
  return <section className="propertyGroup" style={{ borderTop: "1px solid " + t.border.default, padding: "14px 0", display: "grid", gap: 10 }}><h2 style={{ margin: 0, fontSize: 15, lineHeight: "20px", fontWeight: 600 }}>{p.title}</h2>{p.children}</section>;
}
const line: CSSProperties = { display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" };
function Mini({ pg, rtl }: { pg: { tree: PNode; gut: number; notes: boolean }; rtl: boolean }) {
  const l = useMemo(() => layout(pg, rtl), [pg, rtl]);
  return <svg viewBox={"0 0 " + PW + " " + PH} aria-hidden="true" style={{ display: "block", width: 58, background: "#fff", border: "1px solid #0003", flex: "none" }}>{l.cells.map((c) => <polygon key={c.leaf.id} points={c.poly.map((v) => v.join(",")).join(" ")} fill={c.leaf.role === "Impact" ? "#0b0b0c" : c.leaf.role === "Establishing" ? "#d5d5d8" : "#fff"} stroke="#0b0b0c" strokeWidth="18" />)}{pg.notes ? [0, 1, 2, 3].map((i) => <path key={i} d={"M" + (rtl ? 60 : 720) + " " + (150 + i * 330) + "h220m-220 60h160"} stroke="#0b0b0c" strokeWidth="14" />) : null}</svg>;
}
function PageThumb({ pg }: { pg: Leafy }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const id = setTimeout(() => { const g = ref.current?.getContext("2d"); if (g) drawPage(g, 0.2, pg, PLAIN); }, 180); return () => clearTimeout(id); }, [pg]);
  return <canvas ref={ref} width={200} height={283} aria-hidden="true" style={{ display: "block", width: "100%", background: "#fff" }} />;
}

function StampIcon({ id, size }: { id: string; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = ref.current, g = c?.getContext("2d"); if (!c || !g) return; const s = STAMP[id], room = 164, k = s.ax === "x" ? Math.min(room, room / s.r) : Math.min(room, room / s.r); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 192, 192); g.translate(96, 96); stampArt(g, id, k, k * s.r, "", false); }, [id]);
  return <canvas ref={ref} width={192} height={192} aria-hidden="true" style={{ display: "block", width: size, height: size, pointerEvents: "none" }} />;
}
function Secs(p: { value: number; label: string; onSet: (v: number) => void }) {
  const t = useTheme(), [s, setS] = useState(p.value.toFixed(1));
  useEffect(() => { setS((q) => (Number(q) === p.value ? q : p.value.toFixed(1))); }, [p.value]);
  return <label style={{ display: "inline-flex", gap: 5, alignItems: "center", fontSize: 14 }}><input type="number" aria-label={p.label} min={0.1} max={60} step={0.1} value={s} onChange={(e: ChangeEvent<HTMLInputElement>) => { setS(e.target.value); const n = Number(e.target.value); if (n >= 0.1 && n <= 60) p.onSet(n); }} onBlur={() => setS(p.value.toFixed(1))} style={{ ...field(t), width: 68, textAlign: "right" }} />s</label>;
}
function CutThumb({ shot, layers, frame }: { shot: Shot; layers: Show; frame: FrameMode }) {
  const ref = useRef<HTMLCanvasElement>(null), cache = useRef<Cache>(new Map());
  const height = Math.round(640/formats[frame]);
  useEffect(() => {
    const id = setTimeout(() => {
      const g = ref.current?.getContext("2d");
      if (g) drawCut(g, 0, 0, 640, height, shot, { frame, layers, low: true, words: layers.text, fill: false, bg: "#ececef", cache: cache.current });
    }, 45);
    return () => clearTimeout(id);
  }, [shot.cell, shot.pg.marks, layers, frame]);
  return <canvas ref={ref} width={640} height={height} role="img" aria-label={"Page " + (shot.pi + 1) + ", panel " + shot.cell.n} style={{ display: "block", width: "100%", height:"auto", background: "#ececef" }} />;
}
const clock = (s:number) => {
  const ticks = Math.round(s*10);
  return Math.floor(ticks/600)+":"+((ticks%600)/10).toFixed(1).padStart(4,"0");
};
function rowOf(s: Shot): ShotRow {
  const q=s.leaf;
  return {page:s.pi+1,panel:s.cell.n,role:q.role,seconds:q.dur,action:q.cap || q.beat,
    audio:q.aud,camera:q.camn,arrows:movesOf(s.pg,s.id)};
}

interface Screening extends Framing {
  shots: Shot[]; setDur: (id: string, v: number) => void; onPlay: () => void;
  slug: string; report: (message:string)=>void;
}
function Animatic({ shots, setDur, onPlay, frame, setFrame, slug, report }: Screening) {
  const [now, setNow] = useState(0), [on, setOn] = useState(false), [words, setWords] = useState(false);
  const [over, setOver] = useState(false), [fill, setFill] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null), at = useRef(0), cache = useRef<Cache>(new Map());
  const controller = useRef<AbortController|null>(null), [progress,setProgress] = useState<number|null>(null);
  const [w,h]=screenSize(frame);
  const t=useTheme(), sound=useCutClick();
  const starts = useMemo(() => { let a = 0; return shots.map(s => { const b = a; a += s.leaf.dur; return b; }); }, [shots]);
  const total = shots.reduce((a,s) => a+s.leaf.dur,0);
  let i = 0;
  while (i < shots.length - 1 && now >= starts[i+1]-1e-6) i++;
  const shot = shots[i], opt: CutOpt = { frame, layers: over ? ALL : LETTERS, words, fill: frame==="manga" && fill, bg: "#000", cache: cache.current };
  const seek = (v: number): void => { at.current = clamp(v, 0, total); setNow(at.current); };
  const tick = useArtTick(), toggle = (): void => {
    if (!total || controller.current) return;
    if (!on) { onPlay(); if (at.current >= total - .01) seek(0); }
    setOn(!on);
  };
  const press = useRef(toggle); press.current = toggle;
  const click = useRef(sound.click); click.current = sound.click;
  useEffect(()=>()=>{controller.current?.abort();},[]);
  useEffect(()=>{
    if(at.current>total) seek(total);
    if(!total) setOn(false);
  },[total]);
  useEffect(() => {
    if (!on) return;
    let id=0, was=performance.now();
    const advance = (n:number) => {
      const prev=at.current;
      at.current=Math.min(total,prev+Math.max(0,n-was)/1000);
      if (starts.some(start=>start>prev+1e-6 && start<=at.current+1e-6)) click.current();
      was=n; setNow(at.current);
      if (at.current>=total) setOn(false);
      else id=requestAnimationFrame(advance);
    };
    id=requestAnimationFrame(advance);
    return ()=>cancelAnimationFrame(id);
  }, [on, total, starts]);
  useEffect(() => {
    const key=(e:KeyboardEvent)=>{
      const el=e.target as HTMLElement;
      if(e.code!=="Space"||e.repeat||el.closest("textarea,select,button,input:not([type=range]),[role=slider]")) return;
      e.preventDefault(); press.current();
    };
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  }, []);
  useEffect(() => {
    const g=ref.current?.getContext("2d");
    if (g && shot) drawCut(g,0,0,w,h,shot,opt);
    const nxt=shots[i+1];
    if (!nxt) return;
    const id=setTimeout(()=>drawCut(sheet(w,h),0,0,w,h,nxt,opt),50);
    return ()=>clearTimeout(id);
  },[shot?.cell,shot?.pg.marks,words,over,fill,tick,frame]);
  async function movie() {
    if (!shots.length || controller.current) return;
    setOn(false);
    const job=controller.current=new AbortController();
    setProgress(0); report("");
    try {
      const blob=await renderVideo(w,h,shots.map(s=>s.leaf.dur),async(n,g)=>{
        const s=shots[n];
        if(s.leaf.img) await wake(s.leaf.img);
        job.signal.throwIfAborted();
        drawCut(g,0,0,w,h,s,{...opt,cache:null});
      },v=>setProgress(Math.round(v*100)),job.signal);
      job.signal.throwIfAborted();
      download(blob,slug+"-animatic.webm");
      report("Exported "+shots.length+" cuts as a silent WebM.");
    } catch(err) {
      if (!job.signal.aborted) report(err instanceof Error ? "WebM export failed. "+err.message : "This browser could not export WebM.");
    } finally { controller.current=null; setProgress(null); }
  }
  if (!shot) return <p style={{ margin: "24px 0", maxWidth: 560 }}>Every cut is skipped. Bring one back in the storyboard to play it.</p>;
  const bare = shots.filter(s=>!s.leaf.img&&!hasSketch(s.pg.marks,s.id)).length;
  return (
    <div className="screening">
      <div className="productionBar">
        <FramePicker frame={frame} setFrame={setFrame}/>
        <Seg label="Dialogue" value={words ? "w" : "s"} onChange={v=>setWords(v==="w")} options={[{v:"s",l:"Wordless"},{v:"w",l:"With Dialogue"}]}/>
        <div style={line}>
          <Btn on={over} onClick={()=>setOver(!over)}>Show movement arrows</Btn>
          {frame==="manga"&&<Btn on={fill} onClick={()=>setFill(!fill)}>Fill the frame</Btn>}
        </div>
        {progress===null?<Btn off={!videoAvailable()} onClick={()=>void movie()}>Export WebM</Btn>:
          <Btn onClick={()=>controller.current?.abort()}>Cancel export · {progress}%</Btn>}
      </div>
      {progress!==null && <div role="status" className="videoStatus"><progress value={progress} max="100"/> Exporting the current cut list. Keep this view open.</div>}
      {!videoAvailable() && <small>WebM export needs a browser with video encoding support. Try Chrome or Edge.</small>}
      <div className="projection">
        <canvas ref={ref} width={w} height={h} role="img" aria-label={"Cut " + (i+1) + ": " + (shot.leaf.beat || shot.leaf.role)}
          onClick={toggle} style={{width:"min(100%, "+(formats[frame]*51)+"vh)"}}/>
      </div>
      <div className="transport">
        <div style={line}>
          <Btn solid off={progress!==null} onClick={toggle}>{on ? "Pause" : "Play"}</Btn>
          <Btn label="Previous cut" off={i===0&&now===0} onClick={()=>seek(starts[now-starts[i]>.4?i:Math.max(0,i-1)])}>Previous</Btn>
          <Btn label="Next cut" off={i===shots.length-1} onClick={()=>seek(starts[i+1])}>Next</Btn>
          <Btn on={sound.enabled} off={sound.failed} onClick={sound.toggle}>Cut click</Btn>
        </div>
        <strong>{clock(now)} / {clock(total)}</strong>
        <span>Cut {i+1} of {shots.length}</span>
        <span style={{color:t.text.secondary}}>Page {shot.pi+1}, panel {shot.cell.n} · {shot.leaf.beat || shot.leaf.role}</span>
        <Secs value={shot.leaf.dur} label="Seconds for this cut" onSet={v=>setDur(shot.id,v)}/>
      </div>
      {sound.failed && <small role="status">This browser blocked the cut click.</small>}
      <Timeline shots={shots} starts={starts} total={total} now={now} index={i} seek={seek} pause={()=>setOn(false)} setDur={setDur}/>
      <small>Space plays and pauses. WebM uses these framing and overlay settings, without audio.{bare ? " " + bare + (bare===1?" cut uses a staging guide.":" cuts use staging guides."):""}</small>
    </div>
  );
}

/* ---------- app ---------- */
type ToolId = "select" | "eraser" | Exclude<Kind, "stamp">;
type View = "sequences" | "pages" | "cuts" | "play";
type SketchDrag = {
  k: "sketch"; pointer: number; panel: PCell; original: Leafy; marks: Mark[];
  erase: boolean; last: P2 | null; stroke?: Mark;
};
type Hold = SketchDrag | { k: "pan"; id: string; x: number; y: number; ox: number; oy: number } | { k: "cut"; id: string } | { k: "mark"; id: string; x: number; y: number; pts: number[] } | { k: "end"; id: string } | { k: "scale"; id: string; d: number; z: number } | { k: "pull"; id: string } | { k: "turn"; id: string; under: boolean } | { k: "draw" };
const TOOLS: { v: Exclude<Kind, "stamp">; l: string; help: string }[] = [{ v: "balloon", l: "Balloon", help: "Click to place. Drag the round handle to aim the tail." }, { v: "box", l: "Caption", help: "Click to place a narration box." }, { v: "sfx", l: "SFX", help: "Click to place a sound effect." }, { v: "focus", l: "Focus lines", help: "Press on the centre and drag out to clear it." }, { v: "speed", l: "Speed lines", help: "Drag in the direction of travel." }];
/* ---------- tutorial: a bar above the work, so the real controls stay in reach ---------- */
type Spot = "layouts" | "image" | "arrows" | "text" | "tabs";
const LESSONS: { title: string; spot: Spot; to: string; say: string }[] = [
  { title: "Choose a layout", spot: "layouts", to: "Go to the layouts", say: "Pick one of the ten shot sequences below. Each card explains the sequence. In Build Your Own, start from a grid and drag the gutters to reshape each panel." },
  { title: "Add and frame your stills", spot: "image", to: "Go to Align Image", say: "Drop, paste or upload your art or Film Simulator stills into a panel. Drag the picture to line it up, then use Zoom and Rotate. Its finish can be Screentone, Ink or Original." },
  { title: "Direct with color-key arrows", spot: "arrows", to: "Go to the arrows", say: "Drag an arrow from the tray onto a panel. Red is the actor. Green is camera travel. Amber is pan, tilt or zoom. Blue is eyeline, focus or axis. Drag the arrow to move it, a corner to resize it, and the round handle to turn it." },
  { title: "Add manga text and more pages", spot: "text", to: "Go to the text tools", say: "Choose Balloon, Caption or SFX and click a panel, or Speed lines and drag across one. Set right-to-left or left-to-right above the page. + Add Page grows the deck, and Save Pages keeps it in this browser." },
  { title: "Cut the pages into a storyboard", spot: "tabs", to: "Go to the Cut List", say: "Every panel is now a card, in reading order. Change its seconds, move it with the arrow buttons, or skip it. Download Storyboard PNG saves the whole board as a sheet." },
  { title: "Test it without words", spot: "tabs", to: "Go to the Animatic", say: "Press Space to play. The words are hidden, so watch whether the pictures tell it alone. Then compare With Dialogue or Show movement arrows. Save JSON is at the top, and the Clean Manga and Director's Board PNGs are in Page Builder." },
];
const fresh = (): Deck => ({ title: "", pages: [newPage(PATTERNS[0].make(), false, 20, true, "estab")], order: [], templates: [] });
const START = fresh();
declare const __CROSSING__:string;
const exampleArt = __CROSSING__;
let artwork:Promise<string[]> | undefined;
async function examplePage():Promise<Deck> {
  if(!artwork) artwork=(async()=>{
    const source=new Image();
    source.src=exampleArt;
    await source.decode();
    return Promise.all([0,1,2,3].map(async i=>{
      const g=sheet(610,610);
      g.drawImage(source, 8+627*(i%2),8+627*Math.floor(i/2),610,610,0,0,610,610);
      const image=await toBlob(g.canvas,"image/webp",.94);
      if(!image) throw new Error("Could not prepare the example.");
      return takeImage(image);
    }));
  })().catch(e=>{artwork=undefined;throw e;});
  const ids=await artwork, d=fresh();
  d.title="Last Train";
  const beats=[
    ["The crossing closes as the last train rounds the bend.","Crossing bell, distant rails","Wide, locked off",2.5],
    ["A gust lifts her scarf. She turns toward the tracks.","Wind through the cables","Hold her in profile",1.8],
    ["She recognizes something beyond the barrier.","The bell cuts out","Cut in on her turn",1.2],
    ["Two headlights fill her field of vision.","Wheels on steel","Match the direction of her gaze",1.5]
  ] as const;
  leaves(d.pages[0].tree).forEach((n,i)=>{
    const [cap,aud,camn,dur]=beats[i];
    Object.assign(n,{img:ids[i],fx:"none",cap,aud,camn,dur,oy:i===3?-.19:0});
    const m={id:uid(),p:n.id,a:0,w:false,l:1,f:false};
    if(i===1)d.pages[0].marks.push({...m,k:"stamp",pts:[.80,.69],z:111,s:"",v:"turn",f:true});
    if(i===2)d.pages[0].marks.push({...m,k:"balloon",pts:[.62,.79,.32,.67],s:"Wait.",z:28,v:"speech"});
  });
  return d;
}

export default function MangaBuilder() {
  const t = useTheme(), accent = "#df2343", dim = { fontSize: 14, lineHeight: "20px", color: t.text.secondary };
  const [zoomPage,setZoomPage]=useState(false);
  const [nib, setNib] = useState(6), [rubber, setRubber] = useState(54), [lightInk, setLightInk] = useState(false);
  const brushCursor = useRef<HTMLSpanElement>(null);
  const [deck, setDeck] = useState<Deck>(START), [view, setView] = useState<View>("sequences"), [at, setAt] = useState(0), [sel, setSel] = useState(leaves(START.pages[0].tree)[0].id), [cut, setCut] = useState(""), [mark, setMark] = useState("");
  const choosing = view === "sequences";
  const [illustration, setIllustration] = useState<Pattern|null>(null);
  const [takeChoice, setTakeChoice] = useState<TakeChoice | null>(null);
  const [opening, setOpening] = useState(true);
  const [picker, setPicker] = useState<"seq" | "own">("seq"), [showPicker, setShowPicker] = useState(false), [mode, setMode] = useState<"align" | "direct">("align"), [tool, setTool] = useState<ToolId>("select"), [layers, setLayers] = useState<Show>(ALL), [path, setPath] = useState(false), [adding, setAdding] = useState(false), [hot, setHot] = useState("");
  const sketching = mode === "direct" && (tool === "ink" || tool === "eraser");
  const chooseNib = (next: "ink" | "eraser" | "select"): void => {
    setTool(next); setMark("");
    if (next !== "select") setLayers(l => ({ ...l, sketch: true }));
  };
  const [shape, setShape] = useState("speech"), [sfx, setSfx] = useState("DON!"), [white, setWhite] = useState(false), [rows, setRows] = useState(3), [cols, setCols] = useState(2), [layName, setLayName] = useState(""), [across4, setAcross4] = useState("3"), [ghost, setGhost] = useState<{ id: string; x: number; y: number } | null>(null);
  const [width, setWidth] = useState(760), [wide, setWide] = useState(true), [msg, setMsg] = useState(""), [kept, setKept] = useState(""), [out, setOut] = useState<{ c: HTMLCanvasElement; name: string } | null>(null), [hist, setHist] = useState([0, 0]);
  const [tour, setTour] = useState(false), [lesson, setLesson] = useState(0), [done, setDone] = useState<Record<string, boolean>>({}), side = useRef<HTMLElement>(null), spot = useRef<HTMLDivElement>(null);
  const did = (k: string): void => setDone((d) => (d[k] ? d : { ...d, [k]: true }));
  const root = useRef<HTMLDivElement>(null), desk = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), file = useRef<HTMLInputElement>(null), load = useRef<HTMLInputElement>(null), words = useRef<HTMLTextAreaElement>(null), shown = useRef<HTMLDivElement>(null);
  const cur = useRef(deck), past = useRef<Deck[]>([]), next = useRef<Deck[]>([]), last = useRef({ k: "", t: 0 }), hold = useRef<Hold | null>(null), draft = useRef<Mark | null>(null), target = useRef(""), cache = useRef<Cache>(new Map()), hits = useRef(new Map<string, Rect>()), focusText = useRef(false), ready = useRef(false), pull = useRef<{ id: string; x: number; y: number; on: boolean } | null>(null), pulled = useRef(false);
  const idx = Math.min(at, deck.pages.length - 1), pg = deck.pages[idx], L = laid(pg), rtl = pg.rtl;
  const cell = L.cells.find((c) => c.leaf.id === sel) || L.cells[0], q = cell.leaf, active = pg.marks.find((m) => m.id === mark) || null;
  const gutter = (cut && findNode(pg.tree, cut) as Cut | null) || parentOf(pg.tree, q.id), shots = useMemo(() => shotsOf(deck), [deck.pages, deck.order]), live = useMemo(() => shots.filter((s) => !s.leaf.skip), [shots]), total = live.reduce((a, s) => a + s.leaf.dur, 0);

  // Looking at a sequence or example should never erase a saved project.
  // Until the first edit, save any pending changes to the previous board.
  const boardBeforePreview = useRef<Deck | null>(null);
  const boardToSave = (): Deck => boardBeforePreview.current ?? cur.current;
  const put = (d: Deck): void => { boardBeforePreview.current = null; cur.current = d; setDeck(d); setHist([past.current.length, next.current.length]); };
  const update = (key: string, fn: (d: Deck) => Deck): void => {
    setMsg(""); const was = cur.current, d = fn(was), now = performance.now(); if (d === was) return;
    if (!key || key !== last.current.k || now - last.current.t > 900) { past.current.push(was); if (past.current.length > 100) past.current.shift(); }
    next.current = []; last.current = { k: key, t: now }; put(d);
  };
  const step = (from: Deck[], to: Deck[]): void => { const d = from.pop(); if (!d) return; to.push(cur.current); last.current = { k: "", t: 0 }; put(d); };
  const page = (key: string, fn: (p: Leafy) => Leafy): void => update(key, (d) => ({ ...d, pages: d.pages.map((p, i) => (i === idx ? fn(p) : p)) }));
  const setLeaf = (id: string, d: Partial<Leaf>, key = ""): void => update(key && key + id, (k) => ({ ...k, pages: k.pages.map((p) => (findNode(p.tree, id) ? { ...p, tree: mapNode(p.tree, id, (n) => ({ ...n, ...d }) as Leaf) } : p)) }));
  const setM = (id: string, d: Partial<Mark>, key = "m"): void => page(key + id, (p) => ({ ...p, marks: p.marks.map((m) => (m.id === id ? { ...m, ...d } : m)) }));
  const dropMark = (): void => { page("", (p) => ({ ...p, marks: p.marks.filter((m) => m.id !== mark) })); setMark(""); };
  const open = (i: number, id = ""): void => { setAt(i); setCut(""); setMark(""); setSel(id || leaves(cur.current.pages[i].tree)[0].id); };

  /* One browser draft. A portable JSON download remains the independent backup. */
  const saving = useRef(false), revision = useRef(0), saved = useRef(START), legacy = useRef<string | null>(null);
  const [storageIssue, setStorageIssue] = useState("");
  const persist = async (leaving = false): Promise<void> => {
    if ((saving.current && !leaving) || !ready.current) return;
    saving.current = true;
    const d = boardToSave(), turn = ++revision.current;
    try {
      const images = await boardImages(d);
      if (turn !== revision.current) return;
      await writeDraft(serialize(d, images), leaving);
      if (turn !== revision.current) return;
      saved.current = d;
      setStorageIssue("");
      if (legacy.current) {
        // Never retire an old draft before a complete IndexedDB commit.
        try { if (localStorage.getItem(KEEP) === legacy.current) localStorage.removeItem(KEEP); } catch { /* Already saved. */ }
        legacy.current = null;
      }
      const n = d.pages.length === 1 ? "1 page" : d.pages.length + " pages";
      if (d === boardToSave()) setKept(n + " saved in this browser at " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
    } catch (error) {
      if (turn !== revision.current) return;
      setKept("");
      setStorageIssue((error as DOMException)?.name === "QuotaExceededError"
        ? "Browser storage is full. Recent changes could not be saved."
        : "Auto-save failed. This browser could not save the complete storyboard.");
    } finally {
      if (turn === revision.current) {
        saving.current = false;
        // Another edit (including Undo) can arrive during an encode or disk write.
        if (d !== boardToSave() && boardToSave() !== saved.current) void persistRef.current();
      }
    }
  };
  const persistRef = useRef(persist); persistRef.current = persist;
  useEffect(() => {
    const restore = async (): Promise<void> => {
      const draft = await readDraft().catch(() => {
        setStorageIssue("This browser could not open auto-save.");
        return undefined;
      });
      let was: string | null = null;
      if (!draft) try { was = localStorage.getItem(KEEP); } catch { /* Legacy storage is optional. */ }
      if (!draft && !was) return;
      const { deck: d, lost } = draft ? await unpack(draft, setMsg) : await fromFile(was!, setMsg);
      if (cur.current !== START) return;
      if (was && !lost) legacy.current = was;
      else saved.current = d;
      put(d); setSel(leaves(d.pages[0].tree)[0].id);
      setMsg(lost ? "Recovered your storyboard. " + missingNotice(lost) + " Load your full JSON file to recover the artwork." : "Your last storyboard is back.");
    };
    void restore().catch(() => setMsg("The copy kept in this browser could not be read. Load your JSON file instead.")).finally(() => {
      ready.current = true;
      setOpening(false);
      if (boardToSave() !== saved.current) void persistRef.current();
    });
  }, []);
  useEffect(() => {
    if (boardToSave() === saved.current) return;
    setKept("");
    const id = setTimeout(() => { if (boardToSave() !== saved.current) void persistRef.current(); }, 300);
    return () => clearTimeout(id);
  }, [deck]);
  useEffect(() => {
    const flush = (): void => { if (boardToSave() !== saved.current || saving.current) void persistRef.current(true); };
    const hidden = (): void => { if (document.hidden) flush(); };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", flush);
    };
  }, []);
  /* Redraw when full pixels arrive, and go sharp again once a drag settles. */
  useArtTick(); const busy = useRef(0), [, settle] = useState(0);
  const rush = (): void => { clearTimeout(busy.current); busy.current = window.setTimeout(() => { busy.current = 0; settle((n) => n + 1); }, 160); };

  // A shot and its optional still must be one undoable edit. Decode before
  // changing anything, then check that the original panel is still current.
  const importShot = async (id: string, shot: CameraShot, image?: Blob): Promise<void> => {
    const original = leaves(pg.tree).find(n => n.id === id);
    if (!original) return;
    let img = "";
    if (image) {
      try { img = await takeImage(image); }
      catch { setMsg("The shot image could not be read. The panel is unchanged."); return; }
    }
    const destination = cur.current.pages.find(p => p.id === pg.id);
    if (!destination || findNode(destination.tree, id) !== original) {
      if (img) { const a = ART[img]; if (a.full) release(a.full); delete ART[img]; }
      setMsg("The target panel changed. Select it and import the shot again."); return;
    }
    const matchSize = (size: string): string => size.toLowerCase().replace(/[^a-z]/g, "");
    const size = ROLES.find(r => matchSize(shot.size) === matchSize(r));
    // Film Simulator v35 has no shot size field. Focal length alone cannot supply it.
    const data: Partial<RecoveredLeaf> = { camn: shot.camera, link: shot.link };
    if (size && size !== original.role) {
      data.role = size;
      data.hint = CUES[size];
      if (ROLES.some(r => r.toLowerCase() === original.beat.toLowerCase())) data.beat = "";
    }
    if (img) Object.assign(data, { img, missingImageId: undefined, z: 1, ox: 0, oy: 0, rot: 0, flip: false, fx: "none", lev: 0 });
    setLeaf(id, data);
    if (now.current.view === "pages" && now.current.L.cells.some(c => c.leaf.id === id)) {
      setSel(id); setMode("align"); setMark(""); setCut("");
    }
    setMsg([shot.label + (img ? " imported with image." : " camera imported."), size ? "" : "Shot size unchanged.", "Undo restores the previous panel."].filter(Boolean).join(" "));
  };
  const applyLink = (text: string): void => {
    try { void importShot(q.id, readCameraLink(text.trim())); }
    catch (e) { setMsg((e as Error).message); }
  };
  /* Images: one file fills its panel, several fill the page in reading order. */
  const take = async (files: Blob[], id: string): Promise<void> => {
    const json = files.filter(shotFile);
    if (json.length) {
      const image = files.find(f => f !== json[0]);
      if (json.length !== 1 || files.length > 2 || (image && !image.type.startsWith("image/"))) {
        setMsg("Choose one Film Simulator JSON and, optionally, one matching still."); return;
      }
      try {
        const shots = await readShots(json[0]);
        const panel = L.cells.find(c => c.leaf.id === id);
        if (!panel) return;
        if (shots.length === 1 && !shots[0].preview) await importShot(id, shots[0], image);
        else setTakeChoice({ shots, panel: panel.n, hasArt: !!panel.leaf.img, paired: !!image,
          choose: (shot, preview) => {
            setTakeChoice(null);
            try { void importShot(id, shot, preview ? monitorBlob(shot.preview) : image); }
            catch { setMsg("The monitor preview is damaged. Try importing just the camera."); }
          } });
      } catch (e) { setMsg((e as Error).message); }
      return;
    }
    const list = files.filter((f) => f.type.startsWith("image/")); if (!list.length) { setMsg("Drop an image file: PNG, JPEG or WebP."); return; }
    try {
      const got: string[] = []; let bad = 0; for (const f of list) try { got.push(await takeImage(f)); } catch { bad++; }
      const sorry = bad ? (list.length === 1 ? "That file " : bad + (bad === 1 ? " file " : " files ")) + NOT_IMAGE + (got.length ? " The other " + (got.length === 1 ? "image was" : got.length + " images were") + " added." : "") : "";
      if (!got.length) { setMsg(sorry); return; }
      // A page can move or disappear while files decode. Never redirect the upload to another panel.
      const p = cur.current.pages.find((item) => item.id === pg.id), original = leaves(pg.tree).find((n) => n.id === id);
      const all = p ? leaves(p.tree) : [], i = all.findIndex((n) => n.id === id);
      const discard = (key: string): void => { const a = ART[key]; if (a.full) release(a.full); delete ART[key]; };
      if (!p || !original || i < 0 || all[i].img !== original.img) {
        got.forEach(discard); setMsg("The target panel changed while the images loaded. Please select a panel and try again."); return;
      }
      const slots = [all[i], ...all.slice(i + 1).filter((n) => !n.img), ...all.slice(0, i).filter((n) => !n.img)];
      let tree = p.tree;
      got.slice(0, slots.length).forEach((g, k) => {
        tree = mapNode(tree, slots[k].id, (n) => n.t === "leaf"
          ? { ...n, img: g, missingImageId: undefined, z: 1, ox: 0, oy: 0, rot: 0, flip: false }
          : n);
      });
      got.slice(slots.length).forEach(discard);
      update("", (d) => ({ ...d, pages: d.pages.map((item) => item === p ? { ...p, tree } : item) }));
      const room = slots.length; setMsg([sorry, got.length > room ? got.length - room + (got.length - room === 1 ? " image" : " images") + " did not fit. Add a page for them." : ""].filter(Boolean).join(" "));
      if (now.current.q.id === q.id && now.current.view === view && now.current.mode === mode) { setSel(id); setMode("align"); }
    } catch (e) { setMsg((e as Error).message); }
  };
  const ask = (id: string): void => { target.current = id; setSel(id); file.current?.click(); };
  const insertPage = (added: Leafy): void => {
    update("", (d) => ({ ...d, pages: [...d.pages.slice(0, idx + 1), added, ...d.pages.slice(idx + 1)] }));
    setAdding(false);
    open(idx + 1);
    setMsg("Page " + (idx + 2) + " added.");
  };
  const occupied = (n: Leaf): boolean => !!(n.img || (n as RecoveredLeaf).missingImageId || n.cap || n.aud || n.camn || n.link || pg.marks.some((m) => m.p === n.id));
  const keepTutorialPage = tour && lesson === 0 && L.cells.some(c => occupied(c.leaf));
  /* A new layout keeps what the page already holds, in reading order. */
  const lay = (make: PNode, notes: boolean, gut: number, pat: string): void => {
    did("layout"); if(!tour && picker==="seq") setShowPicker(false);
    if (adding || keepTutorialPage) return insertPage(newPage(make, notes, gut, rtl, pat));
    const old = leaves(pg.tree).filter(occupied); let tree = make; const slots = leaves(tree);
    old.slice(0, slots.length).forEach((n, i) => { const s = slots[i]; tree = mapNode(tree, s.id, () => ({ ...n, role: s.role, beat: s.beat, hint: s.hint, bleed: s.bleed, dur: n.dur === SECS[n.role] ? s.dur : n.dur })); });
    const ids = leaves(tree).map((n) => n.id); page("", (z) => ({ ...z, tree, notes, gut, pat, marks: z.marks.filter((m) => ids.includes(m.p)) })); setSel(ids[0]); setCut(""); setMark("");
    setMsg(old.length > slots.length ? old.length - slots.length + " filled panels did not fit this layout. Undo brings them back." : "");
  };
  const split = (dir: "h" | "v"): void => {
    if ((dir === "h" ? cell.box[3] : cell.box[2]) < 120) { setMsg("This panel is too small to split that way."); return; }
    page("", (p) => {
      const more = { ...open1(), fx: q.fx }, tree = mapNode(p.tree, q.id, (n) => (dir === "h" ? across(0.5, 0, n, more) : down(0.5, 0, n, more))), n = layout({ ...p, tree }, p.rtl);
      return { ...p, tree, pat: "own", marks: p.marks.map((m) => { if (m.p !== q.id) return m; const w = toPage(m.pts, cell.box), c = cellAt(n, w[0], w[1]); return { ...m, p: c.leaf.id, pts: toLocal(w, c.box) }; }) };
    }); setCut(""); did("layout");
  };
  const remove = (): void => { const par = parentOf(pg.tree, q.id); if (!par) return; const stay = par.a.id === q.id ? par.b : par.a; page("", (p) => ({ ...p, pat: "own", tree: mapNode(p.tree, par.id, () => stay), marks: p.marks.filter((m) => m.p !== q.id) })); setSel(leaves(stay)[0].id); setCut(""); };
  const saveLayout = (): void => { const name = layName.trim() || "My layout " + (deck.templates.length + 1); update("", (d) => ({ ...d, templates: [...d.templates, { id: uid(), name, tree: bare(pg.tree), gut: pg.gut, notes: pg.notes }] })); setLayName(""); setMsg("Saved the layout “" + name + "”. It is in Build Your Own on every page of this project."); };
  const addMark = (m: Mark): void => { page("", (p) => ({ ...p, marks: [...p.marks, m] })); setMark(m.id); };
  const placeStamp = (id: string, spot: P2 | null): void => {
    const s = STAMP[id], c = spot ? cellAt(L, spot[0], spot[1]) : cell, b = c.box, n = spot ? 0 : pg.marks.filter((m) => m.p === c.leaf.id && m.k === "stamp").length % 6 * 26, bx = clamp(b[0], 0, PW), by = clamp(b[1], 0, PH), w = Math.min(b[0] + b[2], PW) - bx, h = Math.min(b[1] + b[3], PH) - by;
    const z = Math.round(clamp(Math.min(w * 0.5, h * 0.55 / s.r), 60, s.ax === "y" ? 130 : s.st ? 380 : 190)), xy = spot || [bx + w / 2 + n, by + h / 2 + n];
    setLayers((l) => ({ ...l, [s.key]: true })); setSel(c.leaf.id); setTool("select"); setMode("direct"); addMark({ id: uid(), p: c.leaf.id, k: "stamp", pts: toLocal([...xy], b), s: LETTERED[id] || "", z, a: 0, v: id, w: false, l: 1, f: false }); setMsg("");
  };
  /* A paired arrow flips to its opposite, name included. The rest mirror. */
  const flipMark = (m: Mark): void => { const s = STAMP[m.v]; setM(m.id, s.pair ? { v: s.pair } : { f: !m.f }, ""); };

  useEffect(() => {
    const r=root.current; if(!r) return;
    const fit=():void=>{
      const wideNow=r.clientWidth>=940;
      setWide(wideNow);
      if(!desk.current)return;
      const available=desk.current.clientWidth;
      const spaceForTools=wideNow?309:window.innerWidth<=595?460:399;
      const limit=zoomPage?900:Math.max(wideNow?303:244,Math.floor((window.innerHeight-spaceForTools)*PW/PH));
      setWidth(Math.max(1,Math.min(limit,available)));
    };
    fit();
    const o=new ResizeObserver(fit);
    if(desk.current)o.observe(desk.current);
    o.observe(r); window.addEventListener("resize",fit);
    return ()=>{o.disconnect();window.removeEventListener("resize",fit);};
  },[view,zoomPage]);
  const S = Math.min(1.8, width * Math.min(2, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1) / PW), opt: Opt = { how: busy.current ? "draft" : "", layers, rough: true, numbers: true, path, sel: q.id, hot, cut: mode === "align" ? gutter?.id || "" : "", mark: mode === "direct" ? mark : "", accent, cache: cache.current, hits: hits.current, extra: null };
  const paint = useRef(() => undefined as void);
  paint.current = () => {
    const g = canvas.current?.getContext("2d"), h = hold.current;
    const page = h?.k === "sketch" && h.original === pg ? { ...pg, marks: h.marks } : pg;
    if (g) drawPage(g, S, page, { ...opt, extra: draft.current, rough: !sketching });
  };
  useEffect(() => { paint.current(); });
  useEffect(() => { const el = shown.current; if (el && out) { el.replaceChildren(out.c); out.c.style.cssText = "display:block;width:100%;height:auto;border:1px solid #0003"; el.scrollIntoView({ block: "nearest" }); } }, [out]);

  const spotOf = (e: { clientX: number; clientY: number }): P2 => { const r = (canvas.current as HTMLCanvasElement).getBoundingClientRect(); return [(e.clientX - r.left) / r.width * PW, (e.clientY - r.top) / r.height * PH]; };
  const near = (x: number, y: number, p: P2, d = 22): boolean => Math.hypot(x - p[0], y - p[1]) < d;
  const hitMark = (x: number, y: number): Mark | null => {
    const order = [...pg.marks].reverse().sort((a, b) => rank(b) - rank(a));
    for (const m of order) {
      const c = L.cells.find((n) => n.leaf.id === m.p); if (!c || !layers[layerOf(m)]) continue;
      if (m.k === "stamp") { const g = grips(m, c), r = -m.a * Math.PI / 180, dx = x - g.x, dy = y - g.y; if (Math.abs(dx * Math.cos(r) - dy * Math.sin(r)) < Math.max(20, g.w / 2 + 6) && Math.abs(dx * Math.sin(r) + dy * Math.cos(r)) < Math.max(20, g.h / 2 + 6)) return m; continue; }
      const p = toPage(m.pts, c.box), r = hits.current.get(m.id);
      if (m.k === "ink") {
        if (inside(c.poly, x, y) && p.length === 2 && near(x, y, [p[0], p[1]], m.z / 2 + 8)) return m;
        if (!inside(c.poly, x, y)) continue;
      }
      if (WORDS.includes(m.k) && r && x > r[0] - 6 && x < r[0] + r[2] + 6 && y > r[1] - 6 && y < r[1] + r[3] + 6) return m;
      if (m.k !== "balloon" && m.k !== "focus") for (let i = 0; i + 3 < p.length; i += 2) if (segDist(x, y, [p[i], p[i + 1]], [p[i + 2], p[i + 3]]) < 14) return m;
      if (m.k === "focus" && near(x, y, [p[0], p[1]], 24)) return m;
    }
    return null;
  };
  const followNib = ([x, y]: P2): void => {
    const el = brushCursor.current;
    if (!el) return;
    el.hidden = x < 0 || x > PW || y < 0 || y > PH;
    el.style.left = x / PW * 100 + "%"; el.style.top = y / PH * 100 + "%";
  };
  // Preview all fragments in memory until pointerup. A long drag, including
  // several strokes crossed by an eraser, becomes a single undo operation.
  const sampleNib = (h: SketchDrag, point: P2, final = false): void => {
    const { poly, box, leaf } = h.panel;
    const onPanel = inside(poly, point[0], point[1]);
    if (!onPanel && !h.last) return;
    const to = !onPanel && h.last ? atEdge(poly, h.last, point) : point;
    if (h.erase) {
      const marks: Mark[] = [];
      let changed = false;
      for (const m of h.marks) {
        const parts = m.p === leaf.id && m.k === "ink"
          ? eraseStroke(toPage(m.pts, box), h.last || to, to, (rubber + m.z) / 2)
          : null;
        if (!parts) marks.push(m);
        else {
          changed = true;
          for (const part of parts) marks.push({ ...m, id: uid(), pts: toLocal(part, box) });
        }
      }
      if (changed) h.marks = marks;
    } else if (!h.stroke) {
      h.stroke = { id: uid(), p: leaf.id, k: "ink", pts: toLocal(to, box), s: "", z: nib, a: 0, v: "", w: lightInk, l: 1, f: false };
      h.marks = [...h.marks, h.stroke];
    } else {
      const [x, y] = toPage(h.stroke.pts.slice(-2), box);
      if (Math.hypot(x - to[0], y - to[1]) > (final || !onPanel ? 0.01 : 2)) h.stroke.pts.push(...toLocal(to, box));
    }
    if (!onPanel) h.stroke = undefined;
    h.last = onPanel ? point : null;
  };
  const begin = (e: PtrEvt<HTMLCanvasElement>): void => {
    if (e.button || !e.isPrimary || hold.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = spotOf(e), c = cellAt(L, x, y);
    if (mode === "align") {
      const g = L.cuts.filter((k) => segDist(x, y, k.p, k.q) < Math.max(10, pg.gut * 0.6)).pop();
      if (g && !inside(c.poly, x, y)) { setCut(g.id); hold.current = { k: "cut", id: g.id }; return; }
      setSel(c.leaf.id); setCut(""); if (c.leaf.img) hold.current = { k: "pan", id: c.leaf.id, x, y, ox: c.leaf.ox, oy: c.leaf.oy };
      return;
    }
    if (tool === "ink" || tool === "eraser") {
      if (!inside(c.poly, x, y)) return;
      const h: SketchDrag = { k: "sketch", pointer: e.pointerId, original: pg, panel: c, last: null, erase: tool === "eraser", marks: pg.marks };
      setSel(c.leaf.id); setMark(""); setLayers(l => l.sketch ? l : { ...l, sketch: true });
      hold.current = h; followNib([x, y]); sampleNib(h, [x, y]); paint.current();
      return;
    }
    const ac = active && L.cells.find((n) => n.leaf.id === active.p);
    if (active && ac && layers[layerOf(active)]) {
      if (active.k === "stamp") {
        const g = grips(active, ac);
        if (near(x, y, g.turn)) { hold.current = { k: "turn", id: active.id, under: g.under }; return; }
        if (g.box.some((v) => near(x, y, v, 18))) { hold.current = { k: "scale", id: active.id, d: Math.max(8, Math.hypot(x - g.x, y - g.y)), z: active.z }; return; }
        if (g.pull && near(x, y, g.pull, 18)) { hold.current = { k: "pull", id: active.id }; return; }
      } else if (active.pts.length === 4) { const p = toPage(active.pts, ac.box); if (near(x, y, [p[2], p[3]], 20)) { hold.current = { k: "end", id: active.id }; return; } }
    }
    const h = tool === "focus" || tool === "speed" ? null : ((m) => (tool !== "select" && m?.k === "stamp" ? null : m))(hitMark(x, y));
    if (h) { const hc = L.cells.find((n) => n.leaf.id === h.p) as PCell; setMark(h.id); setSel(h.p); hold.current = { k: "mark", id: h.id, x, y, pts: toPage(h.pts, hc.box) }; return; }
    setSel(c.leaf.id); setMark(""); if (tool === "select") return;
    setLayers((l) => ({ ...l, text: true }));
    const make = (pts: number[], s: string, z: number, d: Partial<Mark> = {}): Mark => ({ id: uid(), p: c.leaf.id, k: tool, pts: toLocal(pts, c.box), s, z, a: 0, v: "", w: false, l: 1, f: false, ...d });
    if (tool === "balloon" || tool === "box" || tool === "sfx") { focusText.current = true; const side = x > PW / 2 ? -1 : 1; addMark(tool === "balloon" ? make([x, y, x + side * 60, y + 120], "Say it here", 23, { v: shape }) : tool === "box" ? make([x, y], q.cap && c.leaf.id === q.id ? q.cap : "Later that night", 21) : make([x, y], sfx || "DON!", 92, { a: -8, w: white })); setTool("select"); return; }
    draft.current = make([x, y, x + 0.5, y], "", 5, { w: white }); hold.current = { k: "draw" };
  };
  const drag = (e: PtrEvt<HTMLCanvasElement>): void => {
    const h = hold.current;
    if (!e.isPrimary || (!h && !sketching)) return;
    const [x, y] = spotOf(e);
    if (sketching) followNib([x, y]);
    if (!h) return;
    if (h.k === "sketch") {
      if (h.pointer !== e.pointerId) return;
      for (const point of e.nativeEvent.getCoalescedEvents?.() || []) sampleNib(h, spotOf(point));
      sampleNib(h, [x, y]); paint.current(); return;
    }
    if (h.k === "pan") { const c = L.cells.find((n) => n.leaf.id === h.id); rush(); if (c) setLeaf(h.id, { ox: clamp(h.ox + (x - h.x) / c.box[2], -2, 2), oy: clamp(h.oy + (y - h.y) / c.box[3], -2, 2) }, "pan"); return; }
    if (h.k === "cut") { const g = L.cuts.find((n) => n.id === h.id); if (g) { const v = g.dir === "h" ? (y - g.box[1]) / g.box[3] : ((rtl ? PW - x : x) - g.box[0]) / g.box[2]; rush(); page("cut" + h.id, (p) => ({ ...p, tree: mapNode(p.tree, h.id, (n) => ({ ...n, at: clamp(v, 0.1, 0.9) }) as Cut) })); } return; }
    if (h.k === "draw") { const d = draft.current; if (!d) return; const c = L.cells.find((n) => n.leaf.id === d.p) as PCell; d.pts = [d.pts[0], d.pts[1], ...toLocal([x, y], c.box)]; paint.current(); return; }
    const m = pg.marks.find((n) => n.id === h.id), c = m && L.cells.find((n) => n.leaf.id === m.p); if (!m || !c) return;
    if (m.k === "stamp") did("handle");
    if (h.k === "mark") { setM(h.id, { pts: toLocal(h.pts.map((v, i) => v + (i % 2 ? y - h.y : x - h.x)), c.box) }, "drag"); return; }
    if (h.k === "end") { setM(h.id, { pts: [m.pts[0], m.pts[1], ...toLocal([x, y], c.box)] }, "end"); return; }
    const g = grips(m, c), dx = x - g.x, dy = y - g.y, r = m.a * Math.PI / 180, s = STAMP[m.v];
    if (h.k === "scale") setM(h.id, { z: clamp(h.z * Math.hypot(dx, dy) / h.d, 40, 900) }, "scale");
    else if (h.k === "pull") { const far = s.ax === "x" ? Math.abs(dx * Math.cos(r) + dy * Math.sin(r)) : Math.abs(-dx * Math.sin(r) + dy * Math.cos(r)); setM(h.id, { l: clamp(2 * (far - 12) / (s.ax === "x" ? m.z : m.z * s.r), 0.5, 5) }, "pull"); }
    else { let a = Math.atan2(dy, dx) * 180 / Math.PI + (h.under ? -90 : 90); const snap = Math.round(a / 45) * 45; if (Math.abs(a - snap) < 4) a = snap; setM(h.id, { a: Math.round(((a + 540) % 360) - 180) }, "turn"); }
  };
  const finish = (e: PtrEvt<HTMLCanvasElement>): void => {
    if (!e.isPrimary) return;
    if (hold.current?.k === "sketch") {
      const h = hold.current;
      if (h.pointer !== e.pointerId) return;
      hold.current = null;
      if (e.type === "pointerup" && cur.current.pages[idx] === h.original) {
        sampleNib(h, spotOf(e), true);
        if (h.marks !== h.original.marks) page("", p => ({ ...p, marks: h.marks }));
      }
      if (brushCursor.current && e.pointerType === "touch") brushCursor.current.hidden = true;
      paint.current();
      return;
    }
    const h = hold.current, d = draft.current; hold.current = null; draft.current = null;
    /* A mark moved onto another panel belongs to that panel's cut. */
    if (h?.k === "mark") { const m = pg.marks.find((n) => n.id === h.id), c = m && L.cells.find((n) => n.leaf.id === m.p); if (m && c && m.k !== "ink") { const w = toPage(m.pts, c.box), to = cellAt(L, w[0], w[1]); if (to !== c) { setM(m.id, { p: to.leaf.id, pts: toLocal(w, to.box) }, "drag"); setSel(to.leaf.id); } } }
    last.current = { k: "", t: 0 };
    /* New lettering goes straight to typing, once the press has finished. */
    if (focusText.current) { focusText.current = false; setTimeout(() => { words.current?.focus(); words.current?.select(); }, 30); }
    if (h?.k !== "draw" || !d) return;
    const c = L.cells.find((n) => n.leaf.id === d.p) as PCell, w = toPage(d.pts, c.box), tiny = Math.hypot(w[w.length - 2] - w[0], w[w.length - 1] - w[1]) < 14 && w.length < 12;
    if (tiny && d.k === "focus") d.pts = toLocal([w[0], w[1], w[0] + Math.min(c.box[2], c.box[3]) * 0.28, w[1]], c.box);
    else if (tiny && d.k === "speed") d.pts = toLocal([w[0], w[1], w[0] + 160, w[1]], c.box);
    else if (tiny) { paint.current(); return; }
    addMark(d);
  };
  /* Tray arrows ride the pointer, so the drop lands exactly where it is let go, on touch too. */
  const overPage = (e: { clientX: number; clientY: number }): P2 | null => { if (!canvas.current) return null; const [x, y] = spotOf(e); return x >= 0 && y >= 0 && x <= PW && y <= PH ? [x, y] : null; };
  const trayDown = (id: string, e: PtrEvt<HTMLButtonElement>): void => { if (e.button) return; pulled.current = false; pull.current = { id, x: e.clientX, y: e.clientY, on: false }; e.currentTarget.setPointerCapture((e.nativeEvent as unknown as { pointerId: number }).pointerId); };
  const trayMove = (e: PtrEvt<HTMLButtonElement>): void => { const p = pull.current; if (!p) return; if (!p.on && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) return; p.on = true; setGhost({ id: p.id, x: e.clientX, y: e.clientY }); const s = overPage(e); setHot(s ? cellAt(L, s[0], s[1]).leaf.id : ""); if (e.clientY > window.innerHeight - 36) window.scrollBy(0, 18); else if (e.clientY < 36) window.scrollBy(0, -18); };
  const trayUp = (e: PtrEvt<HTMLButtonElement>): void => { const p = pull.current; pull.current = null; setGhost(null); setHot(""); if (!p?.on) return; pulled.current = true; setTimeout(() => { pulled.current = false; }, 50); const s = overPage(e); if (s) placeStamp(p.id, s); else setMsg("Let the arrow go on a panel to place it."); };
  const trayStop = (): void => { pull.current = null; setGhost(null); setHot(""); };

  /* Native listeners: wheel must be able to stop scrolling, and drops need the raw event. */
  const now = useRef({ take, setLeaf, rush, L, q, mode, view, spotOf, load: (s: string) => { void s; } });
  const resetTools=():void=>{go("pages");setTour(false);setLesson(0);setDone({});setAdding(false);setPicker("seq");setShowPicker(false);setMode("align");setTool("select");setPath(false);setLayers(ALL);setZoomPage(false);setKept("");};
  const accept = async (text: string): Promise<void> => { try { setMsg("Opening the storyboard."); const { deck: d, lost } = await fromFile(text, setMsg); update("", () => d); open(0); resetTools(); setMsg("Storyboard loaded. " + (lost ? missingNotice(lost) + " " : "") + "Undo brings the last one back."); } catch (e) { setMsg((e as Error).message); } };
  now.current = { take, setLeaf, rush, L, q, mode, view, spotOf, load: (s) => { void accept(s); } };
  const keys = useRef<(e: KeyboardEvent) => void>(() => undefined);
  keys.current = (e) => {
    if (takeChoice) return;
    if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName || "")) return;
    if (choosing) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) step(next.current, past.current); else step(past.current, next.current); }
    else if (view !== "pages") return;
    else if ((e.key === "Delete" || e.key === "Backspace") && mode === "direct" && active) { e.preventDefault(); dropMark(); }
    else if (e.key === "Escape") { if (hold.current?.k === "sketch") hold.current = null; setMark(""); setTool("select"); }
  };
  useEffect(() => {
    const stop = (e: DragEvent): void => e.preventDefault(), key = (e: KeyboardEvent): void => keys.current(e);
    const paste = (e: ClipboardEvent): void => { const v = now.current, f = [...(e.clipboardData?.files || [])].filter((n) => n.type.startsWith("image/")), s = e.clipboardData?.getData("text/plain") || ""; if (f.length && v.view === "pages") { e.preventDefault(); void v.take(f, v.q.id); } else if (s.startsWith('{"format":"' + FAMILY)) { e.preventDefault(); v.load(s); } };
    window.addEventListener("dragover", stop); window.addEventListener("drop", stop); window.addEventListener("keydown", key); window.addEventListener("paste", paste);
    return () => { window.removeEventListener("dragover", stop); window.removeEventListener("drop", stop); window.removeEventListener("keydown", key); window.removeEventListener("paste", paste); };
  }, []);
  useEffect(() => {
    const el = desk.current; if (!el) return; const over = (x: number, y: number): PCell | undefined => now.current.L.cells.find((c) => inside(c.poly, x, y));
    const wheel = (e: WheelEvent): void => { const v = now.current; if (e.target !== canvas.current || v.mode !== "align" || !v.q.img) return; const [x, y] = v.spotOf(e), c = over(x, y); if (!c || c.leaf.id !== v.q.id) return; e.preventDefault(); const z = clamp(v.q.z * Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -120, 120) * 0.0018), 0.5, 3), k = z / v.q.z, ux = (x - c.box[0]) / c.box[2] - 0.5, uy = (y - c.box[1]) / c.box[3] - 0.5; v.rush(); v.setLeaf(v.q.id, { z, ox: ux - (ux - v.q.ox) * k, oy: uy - (uy - v.q.oy) * k }, "zoom"); };
    const dragover = (e: DragEvent): void => { e.preventDefault(); const p = now.current.spotOf(e); setHot(over(p[0], p[1])?.leaf.id || ""); };
    const drop = (e: DragEvent): void => { e.preventDefault(); setHot(""); const p = now.current.spotOf(e), f = [...(e.dataTransfer?.files || [])]; void now.current.take(f, cellAt(now.current.L, p[0], p[1]).leaf.id); };
    const leave = (): void => setHot("");
    el.addEventListener("wheel", wheel, { passive: false }); el.addEventListener("dragover", dragover); el.addEventListener("drop", drop); el.addEventListener("dragleave", leave);
    return () => { el.removeEventListener("wheel", wheel); el.removeEventListener("dragover", dragover); el.removeEventListener("drop", drop); el.removeEventListener("dragleave", leave); };
  }, [view]);

  const slug = deck.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "manga-storyboard";
  const send = async (c: HTMLCanvasElement, name: string): Promise<void> => { const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/png")); if (!b) { setMsg("The PNG could not be made. This device may be out of memory. Save JSON, then reload."); return; } download(b, name); setOut({ c, name }); setMsg(""); did("save"); };
  const png = async (i: number, board: boolean): Promise<void> => { setMsg("Making the PNG."); await wakeAll(picturesOf(cur.current.pages[i])); await breathe(); const g = sheet((board ? 1560 : PW) * 2.48, PH * 2.48); if (board) drawBoard(g, 2.48, cur.current, i); else drawPage(g, 2.48, cur.current.pages[i], { ...PLAIN, layers: LETTERS }); await send(g.canvas, slug + "-page-" + (i + 1) + (board ? "-directors-board" : "-clean") + ".png"); };
  const frame=readFrame(deck.frame);
  const setFrame=(v:FrameMode)=>update("frame",d=>({...d,frame:v}));
  const [printing,setPrinting]=useState(false);
  async function print(cuts:boolean) {
    if(printing) return;
    setPrinting(true);
    try {
      await printProject(deck.title,cuts?live.length:deck.pages.length,cuts,async i=>{
        await breathe();
        if(cuts) {
          const s=live[i], w=960, h=Math.round(w/formats[frame]), g=sheet(w,h);
          if(s.leaf.img) await wake(s.leaf.img);
          drawCut(g,0,0,w,h,s,{frame,layers,words:layers.text,fill:false,bg:"#ececef",cache:null});
          return printCard(rowOf(s),i+1,g.canvas);
        }
        const pg=deck.pages[i], g=sheet(PW*1.6,PH*1.6);
        await wakeAll(picturesOf(pg));
        drawPage(g,1.6,pg,{...PLAIN,layers:LETTERS});
        return g.canvas;
      },setMsg);
    } catch { setMsg("Could not prepare the print sheets. Try downloading PNGs."); }
    finally {setPrinting(false);}
  }
  const sheets = async (): Promise<void> => { const n = Math.ceil(live.length / SHEET); for (let i = 0; i < n; i++) { setMsg("Making sheet " + (i + 1) + " of " + n + "."); await wakeAll(live.slice(i * SHEET, i * SHEET + SHEET).flatMap((s) => (s.leaf.img && ART[s.leaf.img] ? [s.leaf.img] : []))); await breathe(); await send(drawSheet(live, i, deck.title, layers, frame), slug + "-storyboard" + (n > 1 ? "-" + (i + 1) : "") + ".png"); if (i < n - 1) await new Promise((ok) => setTimeout(ok, 400)); } };
  const save = async (): Promise<void> => { setMsg("Packing the file."); try { const s = await toFile(cur.current); download(new Blob([s], { type: "application/json" }), slug + ".json"); setMsg("Saved " + slug + ".json, " + (s.length / 1048576).toFixed(1) + " MB with images."); did("save"); } catch { setMsg("The file could not be made. This device may be out of memory. Close other tabs and try again."); } };
  const copy = async (): Promise<void> => { try { await navigator.clipboard.writeText(await toFile(cur.current)); setMsg("Project copied. Paste it onto this page to load it again."); did("save"); } catch { setMsg("Copying is blocked in this browser. Use Save JSON."); } };
  const whole = (): void => { const im = ART[q.img]; if (im) setLeaf(q.id, { z: clamp(Math.min(cell.box[2] / im.w, cell.box[3] / im.h) / Math.max(cell.box[2] / im.w, cell.box[3] / im.h), 0.5, 1), ox: 0, oy: 0, rot: 0 }); };
  const shift = (i: number, by: number): void => { did("order"); update("", (d) => { const l = shots.map((s) => s.id); [l[i], l[i + by]] = [l[i + by], l[i]]; return { ...d, order: l }; }); };
  const go = (v: View): void => {
    setView(v); setOut(null); setMsg(""); setMark("");
    if (choosing || v === "sequences") requestAnimationFrame(() => {
      root.current?.scrollIntoView({block:"start"});
      root.current?.querySelector<HTMLElement>(v==="sequences" ? "#sequence-title" : ".views [aria-pressed=true]")?.focus({preventScroll:true});
    });
  };
  const startBoard = (pattern?: Pattern): void => {
    const tree = pattern ? pattern.make() : grid(1,1);
    const first = newPage(tree, pattern?.notes ?? false, 20, true, pattern?.id ?? "own");
    const previous = cur.current !== START, previousDraft = boardToSave();
    const nextDeck = {title:"",pages:[first],order:[],templates:cur.current.templates};
    if(previous) update("",()=>nextDeck); else put(nextDeck);
    boardBeforePreview.current = previousDraft;
    open(0); resetTools();
    if(pattern) did("layout");
    else { setPicker("own"); setShowPicker(true); }
    if(previous) setMsg("New storyboard. Undo brings the last one back.");
  };
  const example = (): void => {
    const before=cur.current;
    setOpening(true);
    void examplePage().then(d=>{
      if(cur.current!==before)return;
      const previousDraft = boardToSave();
      if(before===START) put(d);
      else update("",()=>({...d,templates:before.templates}));
      boardBeforePreview.current = previousDraft;
      open(0); resetTools();
      if(before!==START) setMsg("Example opened. Undo restores your previous storyboard.");
    }).catch(()=>setMsg("The example could not load.")).finally(()=>setOpening(false));
  };
  const visit = (i: number): void => { setLesson(i); go(i < 4 ? "pages" : i === 4 ? "cuts" : "play"); setShowPicker(i < 1 || i > 3); if (i === 1) setMode("align"); if (i === 2 || i === 3) { setMode("direct"); setTool("select"); } };
  const quit = (): void => { setTour(false); setShowPicker(false); };
  const placed = lesson === 0 ? view === "pages" && showPicker : lesson === 1 ? view === "pages" && mode === "align" : lesson < 4 ? view === "pages" && mode === "direct" : view === (lesson === 4 ? "cuts" : "play");
  const glow = (k: Spot): CSSProperties => (tour && LESSONS[lesson].spot === k ? { outline: "2px solid " + accent, outlineOffset: 3, borderRadius: t.radius.md } : {});
  useEffect(() => { const a = side.current, s = spot.current; if (tour && wide && a && s) a.scrollTop += s.getBoundingClientRect().top - a.getBoundingClientRect().top - 12; }, [tour, lesson, mode, view, wide]);
  const blank = occupied(q) ? L.cells.find(c => !occupied(c.leaf)) : cell;
  const dropSample = (): void => {
    if (blank) {
      setSel(blank.leaf.id);
      setLeaf(blank.leaf.id, { img: sample((blank.n - 1) % 3), z: 1, ox: 0, oy: 0, rot: 0, flip: false });
    } else {
      // Keep all existing art and notes. Adding this practice page is one undo action.
      insertPage(newPage({ ...open1(), img: sample(1) }, false, 20, rtl, "own"));
    }
  };
  const every = deck.pages.flatMap((p) => leaves(p.tree)), signs = deck.pages.flatMap((p) => p.marks);
  const ticks: [string, boolean][] = [
    [["Layout chosen", !!done.layout]],
    [["Image in a panel", every.some((n) => n.img)], ["Framing changed", every.some((n) => n.img && (n.z !== 1 || n.ox !== 0 || n.oy !== 0 || n.rot !== 0))]],
    [["Arrow on a panel", signs.some((m) => m.k === "stamp")], ["Arrow moved, sized or turned", !!done.handle]],
    [["Text or lines added", signs.some((m) => m.k !== "stamp")], ["Two pages or more", deck.pages.length > 1]],
    [["Seconds changed", !!done.secs], ["Cut moved or skipped", !!done.order]],
    [["Animatic played", !!done.play], ["PNG or JSON saved", !!done.save]],
  ][lesson] as [string, boolean][];
  const guide = tour ? (
    <section aria-label="Tutorial" style={{ border: "1px solid " + t.border.strong, borderLeft: "5px solid " + accent, borderRadius: t.radius.md, padding: "10px 12px", marginBottom: 14, display: "grid", gap: 8 }}>
      <div style={{ ...line, gap: "6px 10px" }}><b style={{ fontSize: 15, fontWeight: 600, flex: "1 1 220px" }}><span style={{ color: t.text.secondary, fontWeight: 500, fontVariantNumeric: "tabular-nums", marginRight: 8 }}>{lesson + 1} / {LESSONS.length}</span>{LESSONS[lesson].title}</b>
        <span style={{ ...line, flexWrap: "nowrap" }}><Btn off={!lesson} onClick={() => visit(lesson - 1)}>Back</Btn>{lesson < LESSONS.length - 1 ? <Btn solid onClick={() => visit(lesson + 1)}>Next</Btn> : <Btn solid onClick={() => { quit(); setLesson(0); }}>Finish</Btn>}<Btn label="Close tutorial" onClick={quit}>Close</Btn></span></div>
      <p aria-live="polite" style={{ margin: 0, fontSize: 14, lineHeight: "20px", maxWidth: 900 }}>{LESSONS[lesson].say}</p>
      <div style={{ ...line, gap: "6px 16px", fontSize: 14 }}>
        {ticks.map(([s, y]) => <span key={s} data-done={y} style={{ color: y ? t.text.primary : t.text.secondary }}><span aria-hidden="true" style={{ display: "inline-block", width: 18, color: y ? t.text.success : t.text.secondary }}>{y ? "✓" : "○"}</span>{s}<span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>{y ? " done" : " not done yet"}</span></span>)}
        {!placed ? <Btn onClick={() => visit(lesson)}>{LESSONS[lesson].to}</Btn> : null}
        {placed && lesson === 0 ? <Btn onClick={() => { setPicker(picker === "own" ? "seq" : "own"); setMode("align"); }}>{picker === "own" ? "Show the shot sequences" : "Try Build Your Own"}</Btn> : null}
        {placed && keepTutorialPage && <span>Choosing a layout adds a new page and keeps this one intact.</span>}
        {placed && lesson === 1 && <>
          <Btn onClick={dropSample}>Drop sample still</Btn>
          {!blank && <span>This page is full. The sample will go on a new page.</span>}
        </>}
      </div>
    </section>
  ) : null;
  const simOk = q.link.startsWith(SIM) && q.link.includes("#s="), pat = PATTERNS.find((p) => p.id === pg.pat), help = tool === "ink" ? "Sketch directly on a panel. Each stroke stays inside its frame." : tool === "eraser" ? "Drag to erase part of a sketch. Images, lettering and arrows stay intact." : TOOLS.find((n) => n.v === tool)?.help || "Drag an arrow onto a panel, or click it to place it in panel " + cell.n + ".";
  const chips = (list: string[], v: string, fn: (s: string) => void): ReactNode => <div style={line}>{list.map((s) => <Btn key={s} on={v === s} onClick={() => fn(s)}>{s}</Btn>)}</div>;
  const legend = (
    <div role="group" aria-label="Color key" style={{ ...line, gap: 6 }}><b style={{ fontSize: 14, fontWeight: 600, marginRight: 4 }}>Color key</b>
      {KEYS.map((l) => <button key={l.v} type="button" aria-pressed={layers[l.v]} aria-label={(layers[l.v] ? "Hide " : "Show ") + l.l} title={(layers[l.v] ? "Hide: " : "Show: ") + l.name} onClick={() => setLayers({ ...layers, [l.v]: !layers[l.v] })} style={{ font: "inherit", fontSize: 13, lineHeight: "18px", display: "inline-flex", gap: 6, alignItems: "center", padding: "4px 8px", border: 0, borderRadius: t.radius.md, cursor: "pointer", background: layers[l.v] ? t.fill.secondary : "transparent", color: layers[l.v] ? t.text.primary : t.text.secondary, textDecoration: layers[l.v] ? "none" : "line-through" }}><span style={{ width: 14, height: 14, borderRadius: 3, background: layers[l.v] ? l.c : "transparent", border: "1.5px solid " + (l.v === "text" ? t.text.secondary : l.c), boxSizing: "border-box" }} />{l.l}</button>)}
    </div>
  );
  const card = (key: string, name: string, note: string, mini: { tree: PNode; gut: number; notes: boolean }, on: boolean, fn: () => void): ReactNode => <button className="layoutOption" key={key} type="button" aria-pressed={on} onClick={fn} style={{ flex: "0 0 250px", display: "flex", gap: 10, textAlign: "left", alignItems: "flex-start", font: "inherit", color: t.text.primary, background: adding || on ? t.fill.secondary : "transparent", border: "1px solid " + (on ? t.text.primary : t.border.default), borderRadius: t.radius.md, padding: 8, cursor: "pointer", minWidth: 0 }}><Mini pg={mini} rtl={rtl} /><span style={{ minWidth: 0 }}><b style={{ display: "block", fontSize: 14, lineHeight: "18px", fontWeight: 600 }}>{name}</b>{note ? <span style={{ display: "block", fontSize: 13, lineHeight: "17px", color: t.text.secondary, marginTop: 3 }}>{note}</span> : null}</span></button>;
  const strip: CSSProperties = wide ? { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(236px, 1fr))", gap: 8 } : { display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 };
  const numIn = (label: string, v: number, fn: (n: number) => void): ReactNode => <label style={{ ...line, fontSize: 14 }}>{label}<input type="number" aria-label={label} min={1} max={5} value={v} onChange={(e: ChangeEvent<HTMLInputElement>) => fn(clamp(Math.round(Number(e.target.value)) || 1, 1, 5))} style={{ ...field(t), width: 54 }} /></label>;
  const pickerBox = (
    <section className="layouts" aria-label="Panel layouts" style={{ ...glow("layouts"), borderTop: "1px solid " + t.border.default, borderBottom: "1px solid " + t.border.default, padding: "10px 0 12px", marginBottom: 16 }}>
      <div style={{ ...line, gap: 10 }}>
        <Seg label="Layout source" value={picker} onChange={(v) => { setPicker(v); setShowPicker(true); if (v === "own") setMode("align"); }} options={[{ v: "seq", l: "Shot Sequences" }, { v: "own", l: "Build Your Own" }]} />
        <span className="layoutInfo" style={{ ...dim, flex: "1 1 230px" }}>{adding ? "Choose a layout for the new page." : picker === "own" ? "Start from a grid, then split, slant and drag the gutters into your own page." : pat ? <><strong style={{color:t.text.primary}}>{pat.name}</strong> &nbsp; / &nbsp; <a href={pat.url} target="_blank" rel="noopener noreferrer" style={{ color: t.text.primary }}>{pat.src}</a></> : "Choosing a sequence keeps your images, in reading order."}</span>
        {adding ? <Btn onClick={() => setAdding(false)}>Cancel</Btn> : <Btn onClick={() => setShowPicker(!showPicker)}>{showPicker ? "Hide layouts" : "Show layouts"}</Btn>}
      </div>
      {!showPicker ? null : picker === "seq" ? <div style={{ ...strip, marginTop: 10 }}>{PATTERNS.map((p) => card(p.id, p.name, p.why, MINIS[p.id], !adding && pg.pat === p.id, () => lay(p.make(), p.notes, 20, p.id)))}</div> : (
        <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
          <div style={{ ...line, gap: 8 }}><b style={{ fontSize: 14, fontWeight: 600 }}>Start from</b><Btn onClick={() => lay(open1(), false, 20, "own")}>Blank panel</Btn>{([[1, 2], [2, 2], [2, 3], [3, 2]] as P2[]).map(([r, c]) => <Btn key={r + "x" + c} label={r + " rows by " + c + " columns"} onClick={() => lay(grid(r, c), false, 20, "own")}>{r}x{c}</Btn>)}<span style={{ width: 8 }} />{numIn("Rows", rows, setRows)}{numIn("Columns", cols, setCols)}<Btn onClick={() => lay(grid(rows, cols), false, 20, "own")}>Make grid</Btn></div>
          <div style={{ ...line, gap: 8 }}><b style={{ fontSize: 14, fontWeight: 600 }}>Keep this layout</b><input aria-label="Layout name" placeholder={"My layout " + (deck.templates.length + 1)} maxLength={40} value={layName} onChange={(e: ChangeEvent<HTMLInputElement>) => setLayName(e.target.value)} style={{ ...field(t), width: 190 }} /><Btn solid onClick={saveLayout}>Save as Custom Template</Btn></div>
          {deck.templates.length ? <div style={strip}>{deck.templates.map((p) => <div key={p.id} style={{ display: "grid", gap: 4, flex: "0 0 250px" }}>{card(p.id, p.name, leaves(p.tree).length + (leaves(p.tree).length === 1 ? " panel" : " panels"), p, !adding && pg.pat === p.id, () => lay(bare(p.tree), p.notes, p.gut, p.id))}<button type="button" aria-label={"Delete template " + p.name} onClick={() => update("", (d) => ({ ...d, templates: d.templates.filter((z) => z.id !== p.id) }))} style={{ font: "inherit", fontSize: 13, justifySelf: "start", border: 0, background: "none", padding: "2px 0", color: t.text.secondary, textDecoration: "underline", cursor: "pointer" }}>Delete template</button></div>)}</div> : null}
        </div>
      )}
    </section>
  );
  const thumbs = (
    <nav className="pages" aria-label="Pages" style={{ display: "flex", flexDirection: wide ? "column" : "row", gap: 10, overflowX: wide ? "visible" : "auto", paddingBottom: 4 }}>
      <h2>Pages <em>{deck.pages.length}</em></h2><div className="pageStrip">{deck.pages.map((p, i) => <button key={p.id} type="button" aria-label={"Page " + (i + 1)} aria-current={i === idx} onClick={() => open(i)} style={{ flex: "none", width: 104, padding: 3, border: "2px solid " + (i === idx ? t.text.primary : t.border.default), borderRadius: t.radius.sm, background: t.bg.base, cursor: "pointer", font: "inherit", fontSize: 13, color: t.text.primary }}><PageThumb pg={p} /><span style={{ display: "block", paddingTop: 3 }}>Page {i + 1}</span></button>)}</div>
      <div className={deck.pages.length>1?"pageActions":"pageActions solo"}>
        <Btn solid on={adding} onClick={() => { setAdding(!adding); setShowPicker(true); root.current?.scrollIntoView({ block: "start" }); }}>+ Add Page</Btn><Btn onClick={() => { update("", (d) => ({ ...d, pages: [...d.pages.slice(0, idx + 1), copyPage(pg), ...d.pages.slice(idx + 1)] })); open(idx + 1); }}>Duplicate</Btn>
        <div className="movePages">{[-1, 1].map((s) => <Btn key={s} label={s < 0 ? "Move page earlier" : "Move page later"} off={!deck.pages[idx + s]} onClick={() => { update("", (d) => { const l = d.pages.slice(); [l[idx], l[idx + s]] = [l[idx + s], l[idx]]; return { ...d, pages: l }; }); setAt(idx + s); }}>{s < 0 ? "←" : "→"}</Btn>)}</div>
        <Btn off={deck.pages.length < 2} onClick={() => { update("", (d) => ({ ...d, pages: d.pages.filter((_p, i) => i !== idx) })); open(Math.max(0, idx - 1)); }}>Delete Page</Btn>
        <Btn onClick={() => { boardBeforePreview.current = null; void persist(); setMsg(""); }}>Save Pages</Btn>
      </div>
    </nav>
  );
  const shapeTools = (
    <Group title={"Panel shape, panel " + cell.n}>
      <div style={line}><Btn onClick={() => split("h")}>Split Horizontal</Btn><Btn onClick={() => split("v")}>Split Vertical</Btn><Btn off={L.cells.length < 2} onClick={remove}>Delete Panel</Btn><Btn on={q.bleed} onClick={() => setLeaf(q.id, { bleed: !q.bleed })}>Full-Bleed</Btn></div>
      <Slide label="Slant of the dotted gutter" min={-30} max={30} step={1} value={gutter ? gutter.slant : 0} show={(gutter ? gutter.slant : 0) + "°"} off={!gutter} onChange={(v) => { rush(); if (gutter) page("slant" + gutter.id, (p) => ({ ...p, tree: mapNode(p.tree, gutter.id, (n) => ({ ...n, slant: v }) as Cut) })); }} />
      <Slide label="Gutter width" min={4} max={60} step={1} value={pg.gut} show={String(pg.gut)} onChange={(v) => { rush(); page("gut", (p) => ({ ...p, gut: v })); }} />
      <div style={line}><Btn on={pg.notes} onClick={() => page("", (p) => ({ ...p, notes: !p.notes }))}>Margin notes</Btn></div>
      <div style={dim}>Drag any gutter on the page to resize panels. Click one to choose it for slanting.</div>
      {picker === "own" ? <><input aria-label="Panel label" placeholder="Panel label, such as Reaction" maxLength={40} value={q.beat} onChange={(e: ChangeEvent<HTMLInputElement>) => setLeaf(q.id, { beat: e.target.value }, "beat")} style={field(t)} /><input aria-label="Framing cue" placeholder="Framing cue" maxLength={90} value={q.hint} onChange={(e: ChangeEvent<HTMLInputElement>) => setLeaf(q.id, { hint: e.target.value }, "hint")} style={field(t)} /></> : null}
    </Group>
  );
  const bar = active?.k === "stamp" && mode === "direct" && layers[layerOf(active)] ? (() => { const c = L.cells.find((n) => n.leaf.id === active.p); if (!c) return null; const g = grips(active, c), below = g.turn[1] < g.y ? g.low + 22 : g.high - 62, y = below > PH - 60 ? g.high - 62 : below < 6 ? g.low + 22 : below; return { x: clamp(g.x, 130, PW - 130), y: clamp(y, 6, PH - 50) }; })() : null;
  const small = { font: "inherit", fontSize: 13, lineHeight: "18px", fontWeight: 600, padding: "3px 9px", border: 0, background: "#111", color: "#fff", cursor: "pointer" };
  const builder = (
    <>
      {pickerBox}
      <div className={wide?"work wide":"work narrow"}>
        {thumbs}
        <main className="stage">
          <div className="stagebar">
            <Seg label="Mode" value={mode} onChange={(v) => { setMode(v); setMark(""); }} options={[{ v: "align", l: "Align Image" }, { v: "direct", l: "Annotate / Direct" }]} />
            <label><input type="checkbox" checked={path} onChange={() => setPath(!path)} /> Reading path</label>
            <button className="flow" type="button" onClick={() => page("", (p) => ({ ...p, rtl: !p.rtl }))} title="Switch this page's reading direction">{rtl?"Right to left":"Left to right"}</button>
            {!wide&&<button className="editPanel" onClick={()=>side.current?.scrollIntoView({block:"start"})} type="button">{mode==="align"?"Panel tools":"Mark tools"}</button>}
            <button className="zoomPage" type="button" title={zoomPage?"Fit page":"Fit width"} aria-label={zoomPage?"Fit page":"Fit width"} onClick={()=>setZoomPage(!zoomPage)}><Icon name="fit"/><span>{zoomPage?"Fit page":"Fit width"}</span></button>
          </div>
          {mode === "direct" && <div role="group" aria-label="Sketch tools" className="sketch-tools">
            <div className="sketch-mode">
              <Btn on={tool === "select"} onClick={() => chooseNib("select")}>Select</Btn>
              <Btn on={tool === "ink"} onClick={() => chooseNib("ink")}><Icon name="annotate"/> Ink pen</Btn>
              <Btn on={tool === "eraser"} onClick={() => chooseNib("eraser")}>Eraser</Btn>
            </div>
            {sketching && <>
              {tool === "ink" && <Seg label="Pen color" value={lightInk ? "w" : "k"} onChange={v => setLightInk(v === "w")} options={[{v:"k",l:"Black"},{v:"w",l:"White"}]}/>}
              {tool === "ink" ? <Slide label="Pen size" value={nib} min={2} max={24} step={1} show={String(nib)} onChange={setNib}/>
                : <Slide label="Eraser size" value={rubber} min={14} max={130} step={2} show={String(rubber)} onChange={setRubber}/>}
              <Btn label="Clear sketch" off={!hasSketch(pg.marks, q.id)} onClick={() => page("", p => ({ ...p, marks: p.marks.filter(m => m.p !== q.id || m.k !== "ink") }))}><span>Clear<span className="sketch-detail"> sketch</span></span></Btn>
            </>}
          </div>}
          <div className="mat">
          <div ref={desk} style={{ position: "relative" }}>
            <div style={{ position: "relative", width, margin: "0 auto", boxShadow: "0 0 0 1px " + t.border.strong + ", 0 10px 30px #0003" }}>
              <canvas ref={canvas} width={Math.round(PW * S)} height={Math.round(PH * S)} role="img" aria-label={"Manga page " + (idx + 1) + " with " + L.cells.length + " panels"} onPointerDown={begin} onPointerMove={drag} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish} onPointerLeave={() => { if (brushCursor.current) brushCursor.current.hidden = true; }} style={{ display: "block", width: "100%", background: "#fff", cursor: sketching ? "none" : mode === "direct" ? (tool === "select" ? "default" : "crosshair") : q.img ? "grab" : "default", touchAction: mode === "direct" || q.img ? "none" : "pan-y" }} />
              {sketching && <span hidden ref={brushCursor} aria-hidden="true" className="sketch-nib" style={{width: Math.max(4, width / PW * (tool === "eraser" ? rubber : nib)), background: tool === "eraser" ? "transparent" : lightInk ? "#fff" : "#0b0b0c"}}/>}
              {L.cells.filter((c) => !c.leaf.img && !sketching && !hasSketch(pg.marks, c.leaf.id)).map((c) => { const mx = c.poly.reduce((a, v) => a + clamp(v[0], 0, PW), 0) / c.poly.length, top = clamp(Math.min(...c.poly.map((v) => v[1])), 0, PH), my = mode === "align" ? c.poly.reduce((a, v) => a + clamp(v[1], 0, PH), 0) / c.poly.length : top + 14, plate: CSSProperties = { background: "#fff", padding: "1px 5px", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }; return <div key={c.leaf.id} style={{ position: "absolute", left: mx / 10 + "%", top: my / PH * 100 + "%", transform: mode === "align" ? "translate(-50%, -50%)" : "translateX(-50%)", width: Math.min(250, c.box[2] * width / PW - 40), textAlign: "center", pointerEvents: "none", color: "#111", fontSize: 13, lineHeight: "17px" }}><b style={plate}>{c.leaf.beat || c.leaf.role}</b>{mode === "align" ? <>{c.box[3] * width / PW > 100 && c.leaf.hint ? <div><span style={plate}>{c.leaf.hint}</span></div> : null}<div><button type="button" aria-label={"Add image to panel " + c.n} onClick={() => ask(c.leaf.id)} style={{ pointerEvents: "auto", font: "inherit", fontSize: 13, fontWeight: 600, marginTop: 6, padding: "5px 11px", border: "2px solid #111", background: "#fff", color: "#111", cursor: "pointer" }}>Add image</button></div></> : null}</div>; })}
              {bar && active ? <div role="group" aria-label={moveName(active)} style={{ position: "absolute", left: bar.x / 10 + "%", top: bar.y / PH * 100 + "%", transform: "translateX(-50%)", display: "flex", gap: 1, borderRadius: 6, overflow: "hidden", whiteSpace: "nowrap" }}><span style={{ ...small, cursor: "default", background: INK[layerOf(active)].c }}>{moveName(active)}</span>{active.v === "mark" || active.v === "axis" ? null : <button type="button" onClick={() => flipMark(active)} style={small}>Flip</button>}<button type="button" onClick={dropMark} style={small}>Delete</button></div> : null}
            </div>
          </div>
          </div>
          <div className="legend">{legend}
          </div>
          {exported()}
        </main>
        <aside className="inspector" ref={side} style={{ minWidth: 0, ...(wide ? { position: "sticky", top: 8, maxHeight: "calc(100vh - 16px)", overflowY: "auto", padding: "5px 6px 5px 6px" } : {}) }}>
          <div className="inspectorTitle"><h2>{mode==="direct"?"Direction":"Panel inspector"}</h2><span>Panel {cell.n} / {L.cells.length}</span>{!wide&&<Btn onClick={()=>desk.current?.closest("main")?.scrollIntoView({block:"start"})}>Back to page</Btn>}</div>
          {mode === "direct" ? (
            <>
              <div style={{ display: "grid", gap: 14, paddingBottom: 14 }}>
                <div style={dim}>{help}</div>
                {active?.k === "stamp" ? <div style={{ display: "grid", gap: 8, borderLeft: "5px solid " + INK[layerOf(active)].c, paddingLeft: 10 }}><b style={{ fontSize: 14, fontWeight: 600 }}>{moveName(active)}</b>
                  {active.v in LETTERED ? <input aria-label="Arrow label" maxLength={14} value={active.s} onChange={(e: ChangeEvent<HTMLInputElement>) => setM(active.id, { s: e.target.value }, "text")} style={field(t)} /> : null}
                  <Slide label="Size" min={40} max={900} step={5} value={active.z} show={String(Math.round(active.z))} onChange={(v) => setM(active.id, { z: v }, "z")} />
                  {STAMP[active.v].st ? <Slide label="Length" min={0.5} max={5} step={0.05} value={active.l} show={Math.round(active.l * 100) + "%"} onChange={(v) => setM(active.id, { l: v }, "l")} /> : null}
                  <Slide label="Rotation" min={-180} max={180} step={1} value={active.a} show={active.a + "°"} onChange={(v) => setM(active.id, { a: v }, "a")} />
                </div> : null}
                <div ref={lesson === 2 ? spot : undefined} style={{ display: "grid", gap: 14, ...glow("arrows") }}>{KEYS.slice(0, 4).map((g) => <div key={g.v} role="group" aria-label={g.name} style={{ borderLeft: "5px solid " + g.c, paddingLeft: 10, display: "grid", gap: 6 }}><b style={{ fontSize: 14, fontWeight: 600 }}>{g.name}</b><div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6 }}>{STAMPS.filter((s) => s.key === g.v).map((s) => <button key={s.id} type="button" aria-label={s.name} title={s.means} onPointerDown={(e: PtrEvt<HTMLButtonElement>) => trayDown(s.id, e)} onPointerMove={trayMove} onPointerUp={trayUp} onPointerCancel={trayStop} onClick={() => { if (pulled.current) { pulled.current = false; return; } placeStamp(s.id, null); }} style={{ font: "inherit", fontSize: 12, lineHeight: "15px", color: "#111", background: "#fff", border: "1px solid " + t.border.default, borderRadius: t.radius.md, padding: "4px 3px 6px", display: "grid", justifyItems: "center", alignContent: "start", gap: 2, cursor: "grab", touchAction: wide ? "none" : "pan-y", userSelect: "none", WebkitUserSelect: "none" }}><StampIcon id={s.id} size={52} />{s.name}</button>)}</div></div>)}</div>
                <div ref={lesson === 3 ? spot : undefined} style={{ ...glow("text"), order: tour && lesson === 3 ? -1 : 0, borderLeft: "5px solid " + t.text.primary, paddingLeft: 10, display: "grid", gap: 6 }}><b style={{ fontSize: 14, fontWeight: 600 }}>Manga text and lines</b><div style={line}>{TOOLS.map((n) => <Btn key={n.v} on={tool === n.v} onClick={() => { setTool(n.v); setMark(""); }}>{n.l}</Btn>)}</div>
                  {tool === "balloon" ? chips(["speech", "shout", "thought", "whisper"], shape, setShape) : null}
                  {tool === "sfx" ? <>{chips(["DON!", "WHOOSH", "CLICK", "ドン"], sfx, setSfx)}<input aria-label="SFX to place" value={sfx} maxLength={20} onChange={(e: ChangeEvent<HTMLInputElement>) => setSfx(e.target.value)} style={field(t)} /></> : null}
                  {["sfx", "focus", "speed"].includes(tool) ? <Seg label="Ink color" value={white ? "w" : "k"} onChange={(v) => setWhite(v === "w")} options={[{ v: "k", l: "Black" }, { v: "w", l: "White" }]} /> : null}
                  {active && active.k !== "stamp" ? <div style={{ display: "grid", gap: 8, paddingTop: 6 }}>
                    {WORDS.includes(active.k) ? <textarea ref={words} aria-label="Mark text" rows={active.k === "sfx" ? 1 : 3} value={active.s} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setM(active.id, { s: e.target.value }, "text")} style={{ ...field(t), resize: "vertical" }} /> : null}
                    {active.k === "balloon" ? chips(["speech", "shout", "thought", "whisper"], active.v || "speech", (v) => setM(active.id, { v }, "v")) : null}
                    {active.k !== "focus" && active.k !== "speed" ? <Slide label="Size" min={active.k === "sfx" ? 30 : active.k === "ink" ? 2 : 14} max={active.k === "sfx" ? 240 : active.k === "ink" ? 24 : 54} step={1} value={active.z} show={String(Math.round(active.z))} onChange={(v) => setM(active.id, { z: v }, "z")} /> : null}
                    {active.k === "sfx" ? <Slide label="Angle" min={-90} max={90} step={1} value={active.a} show={active.a + "°"} onChange={(v) => setM(active.id, { a: v }, "a")} /> : null}
                    {active.k !== "balloon" && active.k !== "box" ? <Seg label="Mark color" value={active.w ? "w" : "k"} onChange={(v) => setM(active.id, { w: v === "w" }, "w")} options={[{ v: "k", l: "Black" }, { v: "w", l: "White" }]} /> : null}
                    <div style={line}><Btn onClick={dropMark}>Delete mark</Btn></div>
                  </div> : null}
                </div>
                <div style={line}><Btn off={!pg.marks.some((m) => m.p === q.id && m.k !== "ink")} onClick={() => { page("", (p) => ({ ...p, marks: p.marks.filter((m) => m.p !== q.id || m.k === "ink") })); setMark(""); }}>Clear Panel Overlays</Btn></div>
              </div>
            </>
          ) : (
            <>
              <div style={{ display: "grid", gap: 10, paddingBottom: 14 }}>
                <div className="panelSelect" style={line}>{L.cells.map((c) => <Btn key={c.leaf.id} label={"Select panel " + c.n} on={c.leaf.id === q.id} onClick={() => { setSel(c.leaf.id); setCut(""); }}>{c.n}</Btn>)}</div>
                <div style={{ fontSize: 14, lineHeight: "20px" }}><b style={{ fontWeight: 600 }}>{q.beat || q.role}</b>{q.hint ? <span style={{ color: t.text.secondary }}> {q.hint}</span> : null}</div>
                <label className="propLabel">Shot size<select aria-label="Shot size" value={q.role} onChange={(e: ChangeEvent<HTMLSelectElement>) => { const r = e.target.value as Role, mine = pg.pat === "own" && q.hint && !Object.values(CUES).includes(q.hint); setLeaf(q.id, { role: r, hint: mine ? q.hint : CUES[r], beat: ROLES.some((n) => n.toLowerCase() === q.beat.toLowerCase()) ? "" : q.beat, dur: q.dur === SECS[q.role] ? SECS[r] : q.dur }); }} style={field(t)}>{ROLES.map((r) => <option key={r} value={r} style={{ background: t.bg.elevated, color: t.text.primary }}>{r}</option>)}</select></label>
                <label className="propLabel">Action<textarea aria-label="Script or beat" placeholder="Script or beat for this panel" rows={2} value={q.cap} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setLeaf(q.id, { cap: e.target.value }, "cap")} style={{ ...field(t), resize: "vertical" }} /></label>
                {q.cap ? <div style={line}><Btn onClick={() => { const b = cell.box; setLayers({ ...layers, text: true }); addMark({ id: uid(), p: q.id, k: "box", pts: toLocal([b[0] + b[2] / 2, b[1] + b[3] - 60], b), s: q.cap, z: 21, a: 0, v: "", w: false, l: 1, f: false }); setTool("select"); setMode("direct"); }}>Letter it as a caption</Btn></div> : null}
              </div>
              {picker === "own" ? shapeTools : null}
              <div ref={lesson === 1 ? spot : undefined} style={glow("image")}><Group title="Image">
                <div style={line}><Btn solid={!q.img} onClick={() => ask(q.id)}>{q.img ? "Replace image" : "Upload image"}</Btn>{q.img ? <Btn onClick={() => setLeaf(q.id, { img: "" })}>Remove</Btn> : null}</div>
                <div className="shotImport">
                  <Btn onClick={() => ask(q.id)}>Import Film Simulator shot</Btn>
                  <small>Choose or drop a shot or Set JSON. Include a matching PNG to add the still.</small>
                </div>
                {q.img ? <>
                  <Slide label="Zoom" min={50} max={300} step={1} value={q.z * 100} show={Math.round(q.z * 100) + "%"} onChange={(v) => { rush(); setLeaf(q.id, { z: v / 100, ox: q.ox * v / 100 / q.z, oy: q.oy * v / 100 / q.z }, "zoom"); }} />
                  <Slide label="Rotate" min={-15} max={15} step={0.5} value={q.rot} show={q.rot + "°"} onChange={(v) => { rush(); setLeaf(q.id, { rot: v }, "rot"); }} />
                  <div style={line}><Btn on={q.flip} onClick={() => setLeaf(q.id, { flip: !q.flip })}>Flip Horizontal</Btn><Btn onClick={whole}>Show whole image</Btn><Btn onClick={() => setLeaf(q.id, { z: 1, ox: 0, oy: 0, rot: 0, flip: false })}>Reset Crop</Btn></div>
                  <Seg label="Manga finish" value={q.fx} onChange={(v) => setLeaf(q.id, { fx: v })} options={[{ v: "tone", l: "Screentone" }, { v: "ink", l: "Ink" }, { v: "none", l: "Original" }]} />
                  <Slide label="Lightness" min={-0.4} max={0.4} step={0.01} value={q.lev} show={(q.lev > 0 ? "+" : "") + Math.round(q.lev * 100)} off={q.fx === "none"} onChange={(v) => { rush(); setLeaf(q.id, { lev: v }, "lev"); }} />
                  <div style={line}><Btn onClick={() => page("", (p) => ({ ...p, tree: leaves(p.tree).reduce((n, z) => mapNode(n, z.id, (y) => ({ ...y, fx: q.fx, lev: q.lev }) as Leaf), p.tree) }))}>Use this finish on the whole page</Btn></div>
                </> : <>
                  <div style={dim}>Drop or paste works too. Drop several files to fill the page in order.</div>
                  {L.cells.some((c) => c.leaf.img) ? <div style={{ ...line, fontSize: 14 }}>Same shot as panel {L.cells.filter((c) => c.leaf.img).map((c) => <Btn key={c.leaf.id} label={"Copy the image from panel " + c.n} onClick={() => { const { img, z, ox, oy, rot, flip, fx, lev } = c.leaf; setLeaf(q.id, { img, z, ox, oy, rot, flip, fx, lev }); }}>{c.n}</Btn>)}</div> : null}
                  <div style={{ ...line, fontSize: 14 }}>Quick Sample Still {["Hall", "Figure", "Head"].map((n, i) => <Btn key={n} onClick={() => setLeaf(q.id, { img: sample(i), z: 1, ox: 0, oy: 0, rot: 0, flip: false })}>{n}</Btn>)}</div>
                </>}
                <details className="refs" open={q.link || q.camn ? true : undefined}><summary>Camera reference</summary>
                <label className="propLabel">Camera<textarea aria-label="Panel camera notes" value={q.camn} rows={3} onChange={e => setLeaf(q.id, { camn: e.target.value }, "camn")} style={{ ...field(t), resize: "vertical" }} /></label>
                <a href={SIM} target="_blank" rel="noopener noreferrer">Open Film Simulator to capture stills</a>
                <input aria-label="Simulator link" placeholder="Paste a simulator link with #s=" value={q.link} onChange={(e: ChangeEvent<HTMLInputElement>) => { const v = e.target.value.trim(); setLeaf(q.id, { link: v.startsWith("#s=") ? SIM + v : v }, "link"); }} style={field(t)} />
                {simOk && <Btn onClick={() => applyLink(q.link)}>Use linked camera settings</Btn>}
                {q.link ? <div style={{ fontSize: 14 }}>{simOk ? <a href={q.link} target="_blank" rel="noopener noreferrer" style={{ color: t.text.primary }}>Reopen this camera in the simulator</a> : <span style={{ color: t.text.danger }}>This should start with filmsimulation.tokyoinfilm.com and contain #s=.</span>}</div> : null}</details>
              </Group></div>
              {picker === "own" ? null : shapeTools}
            </>
          )}
          <Group title="Export this page">
            <Btn solid onClick={() => void png(idx, false)}>Download Page PNG (Clean Manga)</Btn>
            <Btn off={printing} onClick={()=>void print(false)}>Print pages / Save as PDF</Btn>
            <Btn onClick={() => void png(idx, true)}>Download Page PNG (Director's Board)</Btn>
            {deck.pages.length > 1 ? <Btn onClick={() => void (async () => { for (let i = 0; i < cur.current.pages.length; i++) { await png(i, false); await new Promise((ok) => setTimeout(ok, 400)); } })()}>Download all {deck.pages.length} clean pages</Btn> : null}
            <Btn onClick={() => void copy()}>Copy project instead of saving</Btn>
            <div style={dim}>Your images stay in this browser. Save JSON for a full-size copy you can move or share.</div>
          </Group>
        </aside>
      </div>
      {ghost ? <div style={{ position: "fixed", left: ghost.x - 48, top: ghost.y - 48, zIndex: 50, pointerEvents: "none", opacity: 0.85 }}><StampIcon id={ghost.id} size={96} /></div> : null}
    </>
  );
  function exported(): ReactNode { return out ? <div style={{ borderTop: "1px solid " + t.border.default, paddingTop: 12, maxWidth: 820, margin: "16px auto 0" }}><div style={{ ...line, justifyContent: "space-between", marginBottom: 8 }}><b style={{ fontWeight: 600 }}>{out.name}</b><Btn onClick={() => setOut(null)}>Close</Btn></div><p style={{ margin: "0 0 8px", fontSize: 14, color: t.text.secondary }}>Sent to your downloads. If nothing arrived, right-click this full-size copy and save it.</p><div ref={shown} /></div> : null; }
  const note = (s: Shot, k: "cap" | "aud" | "camn", label: string, i: number): ReactNode => <label style={{ display: "grid", gridTemplateColumns: "58px minmax(0, 1fr)", gap: 6, fontSize: 13, lineHeight: "20px", color: t.text.secondary, alignItems: "start" }}><span style={{ paddingTop: 7 }}>{label}</span><textarea aria-label={label + ", cut " + (i + 1)} rows={k === "cap" ? 2 : 1} value={s.leaf[k]} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setLeaf(s.id, { [k]: e.target.value }, k)} style={{ ...field(t), resize: "vertical" }} /></label>;
  const board = (
    <>
      <div style={{ ...line, gap: 10, marginBottom: 12 }}>
        <span style={{ fontWeight: 600 }}>{live.length} {live.length === 1 ? "cut" : "cuts"}, {total.toFixed(1)} s, from {deck.pages.length} {deck.pages.length === 1 ? "page" : "pages"}</span><span style={{ flex: 1 }} />
        {deck.order.length ? <Btn onClick={() => update("", (d) => ({ ...d, order: [] }))}>Back to page order</Btn> : null}{wide ? <Seg label="Cards across" value={across4} onChange={setAcross4} options={[{ v: "2", l: "2 across" }, { v: "3", l: "3" }, { v: "4", l: "4" }]} /> : null}<Btn solid onClick={() => go("play")}>Play Wordless Animatic</Btn>
      </div>
      <div className="productionBar">
        <FramePicker frame={frame} setFrame={setFrame}/>
        <div className="exportTools">
          <Btn off={!live.length} onClick={()=>void sheets()}>Download Storyboard PNG</Btn>
          <Btn off={!live.length||printing} onClick={()=>void print(true)}>Print / Save as PDF</Btn>
          <Btn off={!live.length} onClick={()=>download(shotList(live.map(rowOf)),slug+"-shot-list.csv")}>Shot list CSV</Btn>
        </div>
      </div>
      <div style={{ marginBottom: 14 }}>{legend}</div>
      <div className="cutGrid" style={{ display: "grid", gridTemplateColumns: wide ? "repeat(" + across4 + ", minmax(0, 1fr))" : "repeat(auto-fill, minmax(min(100%, 280px), 1fr))", gap: "24px 18px" }}>
        {shots.map((s, i) => { const mv = movesOf(s.pg, s.id); return (
          <article key={s.id} aria-label={"Page " + (s.pi + 1) + " · Panel " + s.cell.n} style={{ minWidth: 0, display: "grid", gap: 7, alignContent: "start" }}>
            <div style={{ ...line, justifyContent: "space-between" }}><b style={{ fontSize: 14, fontWeight: 600 }}>Page {s.pi + 1} · Panel {s.cell.n}</b><span style={{ fontSize: 14, color: t.text.secondary }}>{s.leaf.skip ? "Skipped" : "Cut " + (live.indexOf(s) + 1)}</span></div>
            <div style={{ opacity: s.leaf.skip ? 0.3 : 1 }}><CutThumb shot={s} layers={layers} frame={frame} /></div>
            <div style={{ ...line, justifyContent: "space-between", flexWrap: "nowrap" }}><span style={{ fontSize: 14, lineHeight: "19px", minWidth: 0 }}><b style={{ fontWeight: 600 }}>{s.leaf.beat || s.leaf.role}</b>{s.leaf.beat && s.leaf.beat !== s.leaf.role ? <span style={{ color: t.text.secondary }}>, {s.leaf.role}</span> : null}</span><Secs value={s.leaf.dur} label={"Seconds, cut " + (i + 1)} onSet={(v) => { setLeaf(s.id, { dur: v }, "dur"); did("secs"); }} /></div>
            {mv.length ? <div style={{ fontSize: 13, lineHeight: "18px", color: t.text.secondary }}>{mv.join(", ")}</div> : null}
            {note(s, "cap", "Action", i)}{note(s, "aud", "Audio", i)}{note(s, "camn", "Camera", i)}
            <div style={line}><Btn label={"Move cut " + (i + 1) + " earlier"} off={!i} onClick={() => shift(i, -1)}>←</Btn><Btn label={"Move cut " + (i + 1) + " later"} off={i === shots.length - 1} onClick={() => shift(i, 1)}>→</Btn><Btn on={s.leaf.skip} onClick={() => { setLeaf(s.id, { skip: !s.leaf.skip }); did("order"); }}>{s.leaf.skip ? "Bring back" : "Skip"}</Btn><Btn onClick={() => { go("pages"); open(s.pi, s.id); }}>Edit panel</Btn></div>
          </article>); })}
      </div>
      {exported()}
    </>
  );
  const gallery = choosing && (
    <main className="gallery" aria-labelledby="sequence-title">
      {deck!==START && <section className="resume" aria-label="Current storyboard">
        <Icon name="pages"/><span><b>{deck.title.trim() || "Untitled storyboard"}</b> · {deck.pages.length} {deck.pages.length===1?"page":"pages"}
          <small>Save a copy before editing a different storyboard.</small>
        </span>
        <Btn onClick={()=>void save()}><Icon name="save"/>Save JSON</Btn>
        <Btn solid onClick={()=>go("pages")}>Continue</Btn>
      </section>}
      <div className="intro">
        <div>
          <h2 id="sequence-title" tabIndex={-1}>Shot Sequences</h2>
          <p>Use the magnifier to preview a sequence. Choose a layout to add your own images.</p>
          <button type="button" className="customStart" disabled={opening} onClick={()=>startBoard()}><Icon name="panel"/>Build Your Own</button>
        </div>
        <button type="button" className="demoBanner" aria-label="Open Last Train example" onClick={example} disabled={opening}>
          <span className="stripArt" aria-hidden="true" style={{"--art":"url("+exampleArt+")"} as CSSProperties}><i/><i/><i/></span>
          <span className="demoLabel"><b>Last Train</b><span>Open example <span aria-hidden="true">→</span></span></span>
        </button>
      </div>
      <div className="galleryGrid">
        {PATTERNS.map((p,i)=>{
          const {cells}=layout(MINIS[p.id],true);
          return <div className="sequenceTile" key={p.id}>
          <button className="sequenceCard" onClick={()=>startBoard(p)} type="button" disabled={opening}
            aria-labelledby={"seq-"+p.id} aria-describedby={"desc-"+p.id}>
            <span className="miniStage">
              <span className="sequenceNo" aria-hidden="true">{String(i+1).padStart(2,"0")}</span>
              <img className="storySheet" src={sequenceArt[p.id]} alt="" width="640" height="905" decoding="async"/>
              <span className="panelCount">{cells.length} panels</span>
            </span>
            <span className="cardText">
              <strong id={"seq-"+p.id}>{p.name}</strong>
              <span id={"desc-"+p.id}>{p.why}</span>
            </span>
          </button>
          <button type="button" aria-label={"Preview "+p.name} title={"Preview "+p.name} aria-haspopup="dialog"
            className="artZoom" onClick={()=>setIllustration(p)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M10 7v6M7 10h6"/>
            </svg>
          </button>
          </div>;
        })}
      </div>
      {illustration && <SequencePreview example={{...illustration,cells:layout(MINIS[illustration.id],true).cells}}
        close={()=>setIllustration(null)} useLayout={()=>{setIllustration(null);startBoard(illustration)}}/>}
    </main>
  );
  return (
    <div className={"studio "+t.kind+(choosing?" choosing":"")} style={{colorScheme:t.kind}}>
      <div ref={root} className="studioWidth">
        <header className="mast">
          <Brand/>
          {!choosing && <div className="projectTitle">
            <label><Icon name="title"/><input aria-label="Storyboard title" placeholder="Name your storyboard" value={deck.title} onChange={(e: ChangeEvent<HTMLInputElement>) => { const v = e.target.value; update("title", (d) => ({ ...d, title: v })); }} /></label>
            <Btn label="Undo" off={!hist[0]} onClick={() => step(past.current, next.current)}><Icon name="undo"/></Btn><Btn label="Redo" off={!hist[1]} onClick={() => step(next.current, past.current)}><Icon name="redo"/></Btn>
          </div>}
          <div className="files">
            <Btn on={tour} off={opening} onClick={() => { if (tour) quit(); else { setTour(true); visit(choosing?0:lesson); } }}><Icon name="tutorial"/>Tutorial</Btn>
            {!choosing&&<Btn off={opening} onClick={example}>Example</Btn>}
            {!choosing&&<Btn onClick={() => {setTour(false);setAdding(false);go("sequences");}}><Icon name="new"/>New</Btn>}
            <Btn off={opening} onClick={() => load.current?.click()}><Icon name="project"/>Load JSON</Btn>
            {!choosing&&<Btn solid onClick={() => void save()}><Icon name="save"/>Save JSON</Btn>}
          </div>
        </header>
        {!choosing && <div className="workflow">
          <div className="views" role="group" aria-label="Workspace" style={glow("tabs")}>
            {([["pages","Page Builder","1. Page Builder"],["cuts","Cut List","2. Full Storyboard (Cut List)"],["play","Animatic","3. Wordless Animatic"]] as const).map(([id,name,label],i)=>
              <button type="button" key={id} aria-label={label} title={label} aria-pressed={view===id} onClick={()=>go(id)}>
                <span aria-hidden="true" className="stepNumber">{i+1}</span>
                <span className="stepName">{name}</span>
                <Icon name={id}/>
              </button>)}
          </div>
          <span className="summary"><Icon name="time"/>{live.length} {live.length===1?"cut":"cuts"} &nbsp;/&nbsp; {total.toFixed(1)} s</span>
          {view === "pages" ? <Btn label="Cut into Storyboard" solid onClick={() => go("cuts")}>Cut into Storyboard</Btn> : null}
        </div>}
        <div role="status" className="notice">{msg ? msg + " " : ""}{kept&&<span>{kept}</span>}</div>
        {storageIssue && <div role="alert" style={{ padding: "8px 12px", margin: "10px 0", borderLeft: "4px solid " + accent, fontSize: 14 }}>
          {storageIssue} Use <strong>Save JSON</strong> to keep a copy with images before leaving.
        </div>}
        {guide}
        {takeChoice && <TakeDialog choice={takeChoice} cancel={() => setTakeChoice(null)} />}
        <input ref={file} type="file" accept="image/*,.json,application/json" multiple aria-label="Choose images" style={{ display: "none" }} onChange={(e: ChangeEvent<HTMLInputElement>) => { const f = [...(e.target.files || [])]; e.target.value = ""; if (f.length) void take(f, target.current || q.id); }} />
        <input ref={load} type="file" accept=".json,application/json" aria-label="Choose a storyboard file" style={{ display: "none" }} onChange={(e: ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void f.text().then(accept); }} />
        {choosing ? gallery : view === "pages" ? builder : view === "cuts" ? board : <Animatic shots={live} frame={frame} setFrame={setFrame} slug={slug} report={setMsg} onPlay={() => did("play")} setDur={(id, v) => { setLeaf(id, { dur: v }, "dur"); did("secs"); }} />}
      </div>
    </div>
  );
}
const MINIS: Record<string, { tree: PNode; gut: number; notes: boolean }> = Object.fromEntries(PATTERNS.map((p) => [p.id, { tree: p.make(), gut: 34, notes: p.notes }]));
