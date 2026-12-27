// CSV fields are quoted even when empty. A leading apostrophe prevents a
// spreadsheet interpreting an uploaded project note as an executable formula.
export interface ShotRow {
  page: number; panel: number; role: string; seconds: number;
  action: string; audio: string; camera: string; arrows: string[];
}
export function shotList(rows: ShotRow[]): Blob {
  const quote = (input: string | number) => {
    let s = String(input);
    if (/^[\s\uFEFF]*[=+@-]|^[\r\n\t]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const fields = [
    ["Cut","Page","Panel","Shot Size","Seconds","Action","Audio","Camera","Arrows"],
    ...rows.map((r,i)=>[i+1,r.page,r.panel,r.role,r.seconds,r.action,r.audio,r.camera,r.arrows.join("; ")])
  ];
  return new Blob(["\uFEFF",fields.map(row=>row.map(quote).join(",")).join("\r\n"),"\r\n"],
    { type: "text/csv;charset=utf-8" });
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = "", name = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = name;
  return el;
}
export function printCard(row: ShotRow, number: number, canvas: HTMLCanvasElement) {
  const card = element("article");
  const head = element("header");
  head.append(element("b","Cut " + number + "  /  " + row.role),
    element("span","P" + row.page + " · " + row.panel + "   " + row.seconds.toFixed(1) + " s"));
  card.append(head,canvas);
  for(const [label,value] of [["Action",row.action],["Audio",row.audio],["Camera",row.camera],["Moves",row.arrows.join(", ")]]) {
    if(!value.trim()) continue;
    const line = element("p");
    line.append(element("strong",label + "  "),document.createTextNode(value));
    card.append(line);
  }
  return card;
}

// Build a temporary private print surface from the same rendered cuts as the
// viewer. Keep it mounted until afterprint for browsers with async print dialogs.
export async function printProject(title: string, count: number, cuts: boolean,
    draw: (i:number) => Promise<HTMLElement>, progress: (msg:string)=>void) {
  if (!count) return;
  const batch = cuts ? 6 : 1, total = Math.ceil(count/batch);
  const root = element("div","","printProject");
  for(let page=0;page<total;page++) {
    progress("Preparing print sheet " + (page+1) + " of " + total + ".");
    const section = element("section"), header = element("header");
    header.append(element("h1",title.trim() || "Untitled storyboard"),
      element("span",(cuts?"Cut list":"Storyboard") + "   /   " + (page+1) + " of " + total));
    const body = element("div","",cuts?"printGrid":"printBoard");
    for(let i=page*batch;i<Math.min((page+1)*batch,count);i++) body.append(await draw(i));
    section.append(header,body);
    root.append(section);
  }
  await document.fonts.ready;
  document.querySelector(".printProject")?.remove();
  document.body.append(root);
  function clean() {
    window.removeEventListener("afterprint",clean);
    root.remove();
  }
  window.addEventListener("afterprint",clean,{once:true});
  progress("");
  try { window.print(); }
  catch { clean(); throw new Error("The print dialog could not open. Try the PNG export."); }
}
