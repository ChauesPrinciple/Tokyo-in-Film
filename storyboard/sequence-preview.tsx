/* Use the editor's real clipped polygons, including bleeds and slanted gutters.
   These ink sketches are guides only. The student's new panels start empty. */
type Cell = { box:number[]; poly:number[][]; leaf:{role:string; beat:string} };

function Subject({role, beat, index, width:w, height:h}:{role:string;beat:string;index:number;width:number;height:number}) {
  const ink="#161619", grey="#a0a0a3";
  const profile=(x:number, size:number, flip=false, fill=ink)=>(
    <g transform={`translate(${x} ${Math.max(h-size,0)}) scale(${(flip?-1:1)*size/100} ${size/100})`} fill={fill}>
      <path d="M-38 111L-34 78Q-32 69-9 62L-10 47Q-24 33-19 17C-15-1 9-3 17 10Q21 15 19 26L24 34L19 35L17 48L7 49L7 60Q29 67 30 76L36 111Z"/>
      <path d="M-17 20Q-8 5 15 13L10 20L6 16L-1 27L-5 22L-14 32Z" fill="#fff" opacity=".19"/>
      <path d="M-14 62L8 79L14 63L8 72Z" fill="white" opacity=".8"/>
    </g>);
  if(role==="Eyeline"||role==="Extreme Close-Up")return <g transform={`translate(${w*.5} ${h*.54}) scale(${Math.min(w/192,h/65)})`}>
    <path d="M-90 11Q-6-62 90 3Q-8-39-90 11M-77 10Q-12 52 70 9Q0 45-77 10M-93-18Q-28-61 74-30Q-30-46-93-18" fill={ink}/>
    <circle cy="1" r="25" fill={ink}/><circle cx="-9" cy="-8" r="6" fill="white"/>
  </g>;
  if(role==="Establishing"||role==="Tracking"||role==="Pillow Shot"){
    return <>
      <circle fill={grey} cx={w*.7} cy={h*.3} r={h*.18}/>
      {Array.from({length:15},(_,i)=>{
        const y=h*(.38+((i*37+index*13)%43)/100);
        return <rect key={i} x={i*w/15} width={w/15+1} y={y} height={h-y} fill={i%3===0?"#9f9fa2":"#c3c3c6"}/>;
      })}
      <path d={`M0 ${h}V${h*.78}L${w} ${h*.72}V${h}Z`} fill={ink}/>
      <path stroke={ink} strokeWidth="14" d={`M${w*.16} ${h}V${h*.11} M0 ${h*.14}q${w*.55} ${h*.28} ${w} 0`}/>
      {role==="Tracking"&&<>{profile(w*(.23+.18*index),h*.86)}{profile(w*(.42+.18*index),h*.73,true)}</>}
      {beat==="Anchor"&&<>{profile(w*.34,h*.74)}{profile(w*.66,h*.74,true)}</>}
    </>;
  }
  if(role==="Impact")return <>
    <rect width={w} height={h} fill={ink}/>
    {Array.from({length:25},(_,i)=><path key={i} transform={`translate(${w*.52} ${h*.5}) rotate(${i*14.4})`} d={`M0 0L-52 ${h*(i%2?.4:1.2)}L52 ${h*(i%2?.4:1.2)}Z`} fill="#fff"/>)}
    <circle cx={w*.52} cy={h*.5} r={h*.13} fill="#fff"/>
  </>;
  if(beat==="Hands")return <g transform={`translate(${w*.47} ${h*.54}) scale(${Math.min(w,h)/117}) rotate(-24)`}>
    <path d="M-25 70V32L-48-3Q-48-16-37-9L-24 5V-40Q-19-52-13-40V-6H-9V-51Q-3-60 3-51V-6H7V-40Q13-50 19-40V-6H23V-28Q30-36 35-27V8L25 32V70Z" fill={ink}/>
  </g>;
  if(role==="Match Frame"||role==="Insert"){
    const r=Math.min(w,h)*.32, invert=beat==="Shape B";
    return <g transform={`translate(${w/2} ${h/2})`}>
      {invert&&<rect x={-w/2} y={-h/2} width={w} height={h} fill={ink}/>}
      {role==="Insert"?<g transform={`scale(${r/100})`}>
        <path d="M-164 0H164Q155 74 54 89V103H-54V89Q-155 74-164 0" fill={ink}/>
        <path d="M-42-21C-82-59-20-68-49-106M32-21C-8-59 54-68 25-106" stroke={ink} strokeWidth="16" fill="none"/>
      </g>:
      <circle r={r} fill={invert?"white":ink}/>}
    </g>;
  }
  if(beat==="Both speakers")return <>{profile(w*.25,h*.88)}{profile(w*.75,h*.88,true)}</>;
  if(role==="OTS / Reverse"){
    const reverse=beat==="Over A's shoulder";
    return <>{profile(w*(reverse?.66:.34),h*.83,reverse,"#66666a")}{profile(w*(reverse?.08:.92),h*1.2,!reverse)}</>;
  }
  const flipped=!!(index%2);
  return profile(w*(flipped?.58:.42),Math.min(w*1.84,h*(role==="Medium"?.92:1.82)),flipped);
}

export function SequencePreview({id,cells,notes}:{id:string;cells:Cell[];notes:boolean}){
  return <svg aria-hidden="true" viewBox="0 0 1000 1414" className="storySheet">
    {cells.map(({poly,box:[x,y,w,h],leaf},i)=>{
      const key="panel-"+id+i, pts=poly.map(p=>p.join(",")).join(" ");
      return <g key={key}>
        <clipPath id={key}><polygon points={pts}/></clipPath>
        <g clipPath={`url(#${key})`}><g transform={`translate(${x} ${y})`}>
          <rect width={w} height={h} fill={i%2?"#efeff0":"white"}/>
          <Subject role={leaf.role} beat={leaf.beat} index={i} width={w} height={h}/>
        </g></g>
        <polygon points={pts} stroke="#151516" strokeWidth="16" fill="none"/>
      </g>;
    })}
    {notes&&[0,1,2,3].map(i=><path key={i} d={`M60 ${145+i*331}h205m-205 52h160m-160 52h185`} fill="none" stroke="#555" strokeWidth="12"/>)}
  </svg>;
}
