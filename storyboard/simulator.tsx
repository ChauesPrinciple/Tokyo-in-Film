import { useEffect, useRef, useState } from "react";

export const SIM = "https://filmsimulation.tokyoinfilm.com/";

// Simulator v35 and v36 save a map version and a zero-based view, with no view name.
// A Set take has a live label, which is more precise when the camera has moved.
const locations: Record<string, [string, string[]]> = {
  "ginza-01": ["Ginza", ["District map", "Laser scan", "Down Harumi-dori", "Through the wires", "Above Mullion", "Wako clock tower", "Sukiyabashi", "Mullion", "Railway underpass", "Wako to the railway", "Railway to Wako", "Fujiya corner", "Ginza Five", "West roof", "Across from Wako", "Beyond the tracks", "Sony Park corner", "Ginza 4-chome", "Across to Mullion", "Fujiya to Sony Park", "West pavement", "Reporters at Mazda"]],
  "onnazaka-01": ["Chiyoda", ["Map", "Orbit", "Onnazaka foot", "Lower", "Turn", "Middle", "Marker", "Top", "Church", "Alley", "Café", "Door", "Table", "Reverse", "Crossing", "Booth", "Rain shelter", "Through the glass", "Alley approach", "Coffee by the window"]],
  "suga-walk-01": ["Suga Shrine", ["Map", "Laser scan", "Uphill", "Mid-stair", "Downhill", "Torii gate", "Hall", "Top", "Turn toward shrine", "Lantern stairs", "Entrance steps", "Suga Park restroom", "Park bench and shed", "Timber court gate", "Inner court", "Hall steps", "Street marker", "Torii vending machines"]],
  "yotsuya-01": ["Yotsuya Station", ["Map", "Orbit", "Entrance", "Steps", "Skyline", "Plaza", "Reverse", "Street", "JR sign"]],
  "kukyo-01": ["Kukyo Hall", ["Map", "Laser survey", "Seated on the stairs", "Close-up", "Staircase", "Upper gallery", "Reverse landing", "Lobby", "RAMLA entrance", "Arcade north", "Arcade south", "Forecourt", "Glass vault", "Ground floor east", "Ground floor west", "Dining arcade", "Gallery approach", "Return flight", "RAMLA doorway", "Yuji and Choso"]],
  "suzume-01": ["Hijiri Bridge", ["PLATEAU bridge", "Laser scan", "Three train lines", "Tunnel emergence", "Northbound walk", "Southbound walk", "JR platforms", "Metro crossing", "Hijiribashi gate", "Kanda River west", "Station from bridge", "North crossing", "South crossing", "Ticket hall", "Platform stairs", "Island platform", "Platform reverse", "Marunouchi cab", "Push-off", "Above the river", "With the chair", "Chair reverse"]],
  "sky-01": ["Shibuya", ["Tower exterior", "PLATEAU survey", "Sky Edge", "46F gallery", "Glass escalators", "Cloud Hammock", "Mount Fuji", "Tokyo Tower", "The Roof", "Geo Compass", "Sunset terrace", "Lower landing", "North descent", "Helipad", "109 from the roof", "West corridor", "Helipad clash", "Yuji runs", "The leap", "Cable snaps taut", "Awasaka falls", "Shibuya 109", "Down the facade", "Yuji on the line", "Ino stays behind", "Guarding Ogami", "Toji counters", "Ino falls", "Helipad wide", "Scramble at night", "Hammock reverse", "Reverse on Yuji", "Tokyo Tower skyline", "Shinjuku skyline", "Laser survey", "Hikarie and stadium", "Jump to Scramble", "At the crossing", "Behind Yuji", "Look up at Sky", "Fuji from the steps", "109 from Scramble", "Yuji reverse"]]
};

type Data = Record<string, unknown>;
export interface CameraShot {
  label: string;
  camera: string;
  link: string;
  size: string;
  preview: string;
}

const invalid = "Choose a Film Simulator shot or Set JSON. Use Load JSON to open a storyboard.";
const obj = (x: unknown): x is Data => typeof x === "object" && x !== null && !Array.isArray(x);
const clean = (x: unknown, limit = 160): string => typeof x === "string" ? x.trim().slice(0, limit) : "";
const positive = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x > 0;
const rounded = (n: number): number => +n.toFixed(2);

// Keep the simulator's own #s= protocol. Do not forward notes, filenames,
// embedded artwork, or other freeform data to the external camera link.
function cameraLink(s: Data): string {
  if (!Array.isArray(s.origin) || !Array.isArray(s.layers) || !Number.isFinite(s.gridBearing)) return "";
  const fields = ["version", "view", "camera", "layers", "origin", "fields", "gridBearing", "ss5", "iso5", "exposedAt", "aperture", "focusMeters", "sunDate", "tokyoMinute", "guide", "equivalent35mm", "kaiju", "filmLook31", "cast19"];
  const shot: Data = {};
  for (const field of fields) if (Object.hasOwn(s, field)) shot[field] = s[field];
  for (const field of ["filmMode", "castVisible36"]) if (typeof s[field] === "boolean") shot[field] = s[field];
  if (obj(s.flight20)) {
    const {start, t, guided} = s.flight20;
    if (Array.isArray(start) && start.length === 8 && start.every(Number.isFinite) && typeof t === "number" && t >= 0 && t <= 1)
      shot.flight20 = typeof guided === "boolean" ? {start, t, guided} : {start, t};
  }
  // atob() in Film Simulator reads a Latin-1 string. Escape Unicode as JSON.
  const text = JSON.stringify(shot).replace(/[^\x20-\x7e]/g, c => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
  return text.length > 24000 ? "" : SIM + "#s=" + btoa(text);
}

function shotOf(s: unknown, take?: Data): CameraShot {
  if (!obj(s) || typeof s.version !== "string" || !Object.hasOwn(locations, s.version) ||
      typeof s.view !== "number" || !Number.isSafeInteger(s.view) || s.view < 0 ||
      !Array.isArray(s.camera) || s.camera.length !== 8 || !s.camera.every(Number.isFinite) ||
      !positive(s.equivalent35mm)) throw Error(invalid);
  const [place, views] = locations[s.version];
  const label = [place, clean(take?.label) || views[s.view] || "View " + (1 + s.view)].join(" · ");
  const guide = String(s.guide ?? "0");
  const frame = guide === "0" ? "16:9" : guide === "1.85" || guide === "2.39" ? guide + ":1" : "";
  const orbit = s.camera[7], height = s.camera[3];
  const position = orbit > 0 ? rounded(orbit) + " m orbit" : "Height " + rounded(height) + " m";
  const camera = [
    label, rounded(s.equivalent35mm) + " mm", frame, position, positive(s.aperture) ? "f/" + rounded(s.aperture) : "",
    s.focusMeters === "infinity" ? "Focus ∞" : positive(s.focusMeters) ? "Focus " + rounded(s.focusMeters) + " m" : ""
  ].filter(Boolean).join(" · ");
  const preview = take?.jpeg;
  if (preview != null && (typeof preview !== "string" || preview.length > 150000 || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/i.test(preview))) throw Error("The Set contains an invalid monitor preview.");
  const number = take && Number.isSafeInteger(take.n) ? "Take " + take.n + " · " : "";
  const note = clean(s.note, 500);
  return { label: number + label, camera: number + camera + (note ? "\n" + note : ""), link: cameraLink(s),
    size: clean(s.shotSize || take?.shotSize, 50), preview: typeof preview === "string" ? preview : "" };
}

export const shotFile = (b: Blob): boolean => b.type === "application/json" || (b instanceof File && /\.json$/i.test(b.name));

export async function readShots(file: Blob): Promise<CameraShot[]> {
  if (file.size > 12 * 1024 * 1024) throw Error("Choose a shot or Set JSON up to 12 MB.");
  let data: unknown;
  try { data = JSON.parse(await file.text()); } catch { throw Error(invalid); }
  if (!obj(data) || data.version !== "set-01") return [shotOf(data)];
  if (!Array.isArray(data.takes) || !data.takes.length) throw Error("This Set has no approved takes.");
  if (data.takes.length > 500) throw Error("Choose a Set with up to 500 takes.");
  return data.takes.map((take: unknown) => {
    if (!obj(take)) throw Error(invalid);
    return shotOf(take.shot, take);
  });
}

export function readCameraLink(raw: string): CameraShot {
  try {
    const link = new URL(raw, SIM);
    if (link.origin === new URL(SIM).origin && link.hash.startsWith("#s=") && link.hash.length <= 32003)
      return shotOf(JSON.parse(atob(link.hash.slice(3))));
  } catch { /* The field can still be edited. */ }
  throw Error("Copy a camera link from Film Simulator that includes #s=.");
}

export function monitorBlob(preview: string): Blob {
  const bytes = atob(preview.split(",")[1]);
  return new Blob([Uint8Array.from(bytes, c => c.charCodeAt(0))], { type: "image/jpeg" });
}

export interface TakeChoice {
  shots: CameraShot[];
  panel: number;
  paired: boolean;
  hasArt: boolean;
  choose: (s: CameraShot, usePreview: boolean) => void;
}

export function TakeDialog({ choice, cancel }: { choice: TakeChoice; cancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [usePreview, setUsePreview] = useState(!choice.hasArt);
  const shot = choice.shots[index];
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog className="takeDialog" ref={ref} onCancel={cancel} aria-labelledby="takeTitle">
    <div>Film Simulator · Panel {choice.panel}</div>
    <h2 id="takeTitle">Choose an approved take</h2>
    <select aria-label="Approved take" value={index} onChange={e => setIndex(Number(e.target.value))}>
      {choice.shots.map((s, i) => <option key={i} value={i}>{s.label}</option>)}
    </select>
    {shot.preview && <img src={shot.preview} alt="Simulator monitor preview" />}
    <p>{shot.camera}</p>
    {choice.paired ? <p>Your image will be paired with this camera.</p> : shot.preview ?
      <label><input type="checkbox" checked={usePreview} onChange={e => setUsePreview(e.target.checked)} />
        {choice.hasArt ? "Replace this panel’s image with the monitor preview" : "Use the 320 × 180 monitor preview"}</label>
      : <p>Camera settings only. The panel image will stay as it is.</p>}
    <footer>
      <button type="button" className="btn" onClick={cancel}>Cancel</button>
      <button type="button" className="btn primary" onClick={() => choice.choose(shot, !!shot.preview && !choice.paired && usePreview)}>Import take</button>
    </footer>
  </dialog>;
}
