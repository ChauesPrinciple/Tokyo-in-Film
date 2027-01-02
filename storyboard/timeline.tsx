import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";

type Cue = {id:string; leaf:{dur:number}};
interface Props {
  shots:Cue[]; starts:number[]; total:number; now:number; index:number;
  seek:(seconds:number)=>void; pause:()=>void;
  setDur:(id:string,seconds:number)=>void;
}

export function Timeline({shots,starts,total,now,index,seek,pause,setDur}:Props) {
  const track=useRef<HTMLDivElement>(null), rail=useRef<HTMLDivElement>(null);
  const drag=useRef<{id:string; x:number; pointer:number; scale:number; start:number; value:number} | null>(null);
  const [draft,setDraft]=useState<{id:string; seconds:number} | null>(null);
  const seconds=shots.map(s=>s.id===draft?.id?draft.seconds:s.leaf.dur);
  const length=seconds.reduce((a,d)=>a+d,0);
  // The scrubber always fits. The detailed edit strip can scroll to keep
  // short inserts selectable without distorting their share of the runtime.
  const pxPerSecond=Math.min(320,64/Math.min(...shots.map(s=>s.leaf.dur)));
  useEffect(()=>{
    const view=rail.current, el=track.current?.children[index] as HTMLElement | undefined;
    if(!view||!el||drag.current) return;
    if(el.offsetLeft<view.scrollLeft || el.offsetLeft>=view.scrollLeft+view.clientWidth-16)
      view.scrollLeft=Math.max(0,el.offsetLeft-12);
  },[index]);
  function resize(e:PointerEvent,id:string) {
    const d=drag.current;
    if (!d || d.id!==id || d.pointer!==e.pointerId) return;
    d.value=Math.min(60,Math.max(.1,Math.round((d.start+(e.clientX-d.x)/d.scale)*10)/10));
    setDraft({id,seconds:d.value});
  }
  function finish(e:PointerEvent,commit:boolean) {
    const d=drag.current;
    if(!d || d.pointer!==e.pointerId) return;
    if(commit && d.value!==d.start) setDur(d.id,d.value);
    drag.current=null;
    setDraft(null);
  }
  return <div className="timing">
    <input type="range" aria-label="Timeline" min={0} max={total} step={0.01} value={now} onChange={e=>seek(Number(e.target.value))}/>
    <div className="timeRail" ref={rail}>
      <div className="timeTrack" ref={track} style={{width:drag.current?length*drag.current.scale:undefined,minWidth:drag.current?0:Math.max(shots.length*64,pxPerSecond*total)}}>
        {shots.map(({id,leaf},n)=><div className="timeCut" key={id} style={{flex:seconds[n]+" 1 0"}} data-active={n===index}>
          <button type="button" aria-label={"Go to cut "+(n+1)} aria-current={n===index}
            onClick={()=>seek(starts[n])}><b>{n+1}</b><span>{seconds[n].toFixed(1)}s</span></button>
          <div role="slider" tabIndex={0} className="timeEdge" aria-label={"Duration of cut "+(n+1)}
            aria-valuemin={0.1} aria-valuemax={60} aria-valuenow={seconds[n]} aria-valuetext={seconds[n].toFixed(1)+" seconds"}
            title="Drag to change duration. Arrow keys adjust by 0.1 seconds."
            onKeyDown={e=>{
              const delta=({ArrowLeft:-.1,ArrowDown:-.1,ArrowRight:.1,ArrowUp:.1,PageUp:1,PageDown:-1} as Record<string,number>)[e.key];
              if(delta===undefined && e.key!=="Home" && e.key!=="End") return;
              e.preventDefault(); pause(); seek(starts[n]);
              setDur(id,e.key==="Home"?.1:e.key==="End"?60:Math.max(.1,Math.min(60,Math.round((leaf.dur+delta)*10)/10)));
            }}
            onPointerDown={e=>{
              if(e.button!==0 || drag.current || !track.current) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              pause(); seek(starts[n]);
              drag.current={id,x:e.clientX,pointer:e.pointerId,scale:track.current.getBoundingClientRect().width/total,start:leaf.dur,value:leaf.dur};
              setDraft({id,seconds:leaf.dur});
            }}
            onPointerMove={e=>resize(e,id)}
            onPointerUp={e=>{resize(e,id);finish(e,true);}}
            onPointerCancel={e=>finish(e,false)} onLostPointerCapture={e=>finish(e,false)}/>
        </div>)}
        <i aria-hidden="true" style={{left:Math.min(100,100*now/length)+"%"}}/>
      </div>
    </div>
    <small>{draft ? "Cut " + (index+1) + " · " + draft.seconds.toFixed(1) + " s" :
      "Drag a cut’s right edge to change its length. Use the arrow keys for tenths of a second."}</small>
  </div>;
}

// The click is an editing aid. No audio is ever mixed into the exported movie.
export function useCutClick() {
  const ctx=useRef<AudioContext|null>(null);
  const [enabled,setEnabled]=useState(false);
  const [failed,setFailed]=useState(false);
  useEffect(()=>()=>{ void ctx.current?.close().catch(()=>{}); },[]);
  function toggle(){
    if(enabled){setEnabled(false);return;}
    const fail=()=>{setFailed(true);setEnabled(false);};
    try {
      const audio=ctx.current ??= new AudioContext();
      void audio.resume().catch(fail);
      setEnabled(true);
    } catch {fail();}
  }
  function click(){
    const audio=ctx.current;
    if(!enabled || !audio || audio.state!=="running") return;
    const osc=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime;
    osc.frequency.value=800;
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.10,t+.002);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.025);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t+.026);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
  }
  return {enabled,failed,toggle,click};
}
