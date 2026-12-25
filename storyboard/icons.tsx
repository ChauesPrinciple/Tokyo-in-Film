const paths={
  undo:"M9 5 3 11l6 6M4 11h10a7 7 0 0 1 7 7",
  redo:"M15 5l6 6-6 6m5-6H10a7 7 0 0 0-7 7",
  project:"M3 7V4a1 1 0 0 1 1-1h6l3 4h7a1 1 0 0 1 1 1v2M3 7v13h16l3-10H6L3 20",
  save:"M4 3h13l4 4v13H3V3h1m3 0v6h9V3M7 20v-7h10v7",
  tutorial:"M12 21c-3-2-6-2-10-2V4c4 0 7 0 10 2 3-2 6-2 10-2v15c-4 0-7 0-10 2Zm0-15v15",
  new:"M12 4v16M4 12h16",
  pages:"M3 3h18v18H3zM3 11h18m-9 0-2 10",
  cuts:"M3 4h5v5H3zM3 15h5v5H3zM12 5h9m-9 4h6m-6 7h9m-9 4h6",
  play:"M7 4v16l13-8Z",
  fit:"M3 9V3h6M15 3h6v6m0 6v6h-6m-6 0H3v-6",
  title:"m15 5 4 4M4 16 17 3a2.8 2.8 0 0 1 4 4L8 20l-5 1Z",
  photo:"M3 4h18v16H3zM3 17l5-5 4 4 4-6 5 7M9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
  panel:"M4 4h16v16H4zM4 10h16m-7 0v10",
  time:"M12 7v5l4 2m5-2a9 9 0 1 1-18 0 9 9 0 1 1 18 0",
  annotate:"m3 21 3-10 7-5 5 5-5 7-10 3Zm0 0 7-7m4-9 3-3 5 5-3 3"
};
export function Icon({name}:{name:keyof typeof paths}){
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinejoin="round" strokeLinecap="round" width="17" height="17"><path d={paths[name]}/></svg>;
}
export function Brand(){
  return <div className="brand"><svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true"><path fill="white" d="M2 2H38L32 15H2ZM2 19H17L9 38H2Z"/><path fill="#f52849" d="M21 19H38V38H13Z"/></svg><div><span>Tokyo in Film</span><h1>Manga Storyboard Builder</h1></div></div>;
}
