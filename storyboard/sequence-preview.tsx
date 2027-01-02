import { useEffect, useRef } from "react";

declare const __SEQUENCE_ART__: Record<string,string>;
export const sequenceArt = __SEQUENCE_ART__;

const illustrations: Record<string,string> = {
  estab: "Railway tracks lead to a waiting passenger. Each cut moves closer until only her eyes fill the frame.",
  srs: "Two people face each other over tea. The view alternates over each shoulder, moves in on their faces and ends on the cups.",
  kule: "A man looks ahead, a bowl of ramen fills the middle panel, then the identical face returns.",
  koma: "A photographer aims at a cat on a wall. Its nose fills the lens, then it nestles beside him on the camera.",
  slash: "Two boxers square off. A diagonal panel catches the punch, then the camera cuts to a grimace and pulls back to the ring.",
  ozu: "An older woman speaks and a man looks away. Steam curls from a kettle before we see her sitting alone.",
  match: "The circular face of a station clock becomes a full moon in the same position. The station returns after dark.",
  push: "A camera on a cluttered desk grows larger with each panel until its lens fills the last one.",
  walk: "Two people walk to the right through Tokyo. Three wide views follow their progress before the last two panels move in close.",
  talk: "A woman and a man face each other in a café. A cut to their hands and an envelope interrupts the exchange of glances."
};

type Frame = {leaf:{beat:string}};
type Example = {id:string;name:string;why:string;cells:Frame[]};
type Props = {example:Example; close:()=>void; useLayout:()=>void};

export function SequencePreview({example,close,useLayout}:Props){
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el = dialog.current!;
    el.querySelector('details')!.open = matchMedia('(min-width:661px)').matches;
    el.showModal();
    return ()=>el.close();
  },[]);
  return <dialog ref={dialog} className="artPreview" aria-labelledby="artPreviewTitle"
    onClose={close} onClick={event=>{if(event.target===dialog.current)dialog.current.close()}}>
    <div className="artSpread">
      <button type="button" onClick={()=>dialog.current?.close()} aria-label="Close preview" className="artClose">
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M5 19L19 5" stroke="currentColor" strokeWidth="2" /></svg>
      </button>
      <div className="artPaper"><img src={sequenceArt[example.id]} alt={illustrations[example.id]} /></div>
      <div className="artCopy">
        <span className="artKicker">Shot sequence</span>
        <h2 id="artPreviewTitle">{example.name}</h2>
        <p>{example.why}</p>
        <details className="artOrder">
          <summary className="artHint">Panel order · Read right to left</summary>
          <ol className="shotOrder">
            {example.cells.map(({leaf},n)=><li key={n}><b>{n+1}</b>{leaf.beat}</li>)}
          </ol>
        </details>
        <button className="artStart" onClick={useLayout} type="button">Use this sequence <span aria-hidden="true">→</span></button>
        <small>Starts with empty panels for your images.</small>
      </div>
    </div>
  </dialog>;
}
