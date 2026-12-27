// Every cut is rasterised once. Encode against cumulative frame numbers so
// slow image decoding or a busy tab cannot change the timing of a cut.
const FPS = 24;
const codec = "vp8";
const webCodec = () => typeof VideoEncoder !== "undefined" && typeof VideoFrame !== "undefined";
const recorderType = () => typeof MediaRecorder !== "undefined" && typeof HTMLCanvasElement.prototype.captureStream === "function" &&
  ["video/webm;codecs=vp8","video/webm;codecs=vp9","video/webm"].find(type=>MediaRecorder.isTypeSupported(type));
export const videoAvailable = () => webCodec() || !!recorderType();
type Draw = (index:number, g:CanvasRenderingContext2D)=>Promise<void>;
type Progress = (fraction:number)=>void;

// Single-track, silent WebM. Each cluster starts on an independently decodable
// frame, with cue offsets relative to the start of the segment.
function uint(n:number, width = 1) {
  while(n >= 256 ** width) width++;
  const out = new Uint8Array(width);
  for(let i=width-1;i>=0;i--) { out[i] = n % 256; n = Math.floor(n / 256); }
  return out;
}
function element(id:number, ...parts:BlobPart[]):Blob {
  const data = new Blob(parts);
  let bytes = 1;
  while(data.size >= 2 ** (7*bytes)-1) bytes++;
  return new Blob([uint(id),uint(data.size + 2 ** (7*bytes),bytes),data]);
}
const number = (id:number,value:number) => element(id,uint(value));
function webm(width:number,height:number,frames:number) {
  const header = element(0x1a45dfa3,number(0x4286,1),number(0x42f7,1),number(0x42f2,4),
    number(0x42f3,8),element(0x4282,"webm"),number(0x4287,2),number(0x4285,2));
  const duration = new ArrayBuffer(8);
  new DataView(duration).setFloat64(0,frames*1000/FPS);
  const info = element(0x1549a966,number(0x2ad7b1,1_000_000),element(0x4489,duration),
    element(0x4d80,"Tokyo in Film"),element(0x5741,"Storyboard"));
  const tracks = element(0x1654ae6b,element(0xae,number(0xd7,1),number(0x73c5,1),number(0x83,1),
    element(0x86,"V_VP8"),number(0x23e383,Math.round(1e9/FPS)),element(0xe0,number(0xb0,width),number(0xba,height))));
  const clusters:Blob[] = [], cues:Blob[] = [];
  let blocks:BlobPart[] = [], base = 0, offset = info.size+tracks.size;
  function flush() {
    if(!blocks.length) return;
    const cluster = element(0x1f43b675,number(0xe7,base),...blocks);
    cues.push(element(0xbb,number(0xb3,base),element(0xb7,number(0xf7,1),number(0xf1,offset))));
    clusters.push(cluster);
    offset+=cluster.size;
    blocks=[];
  }
  return {
    write(chunk:EncodedVideoChunk) {
      const ms = Math.round(chunk.timestamp/1000), key = chunk.type === "key";
      if(key) { flush(); base=ms; }
      const payload = new Uint8Array(chunk.byteLength+4);
      payload[0]=0x81;
      new DataView(payload.buffer).setInt16(1,ms-base);
      payload[3]=key?128:0;
      chunk.copyTo(payload.subarray(4));
      blocks.push(element(0xa3,payload));
    },
    finish() {
      flush();
      if (!clusters.length) throw new Error("The encoder produced no frames.");
      return new Blob([header,element(0x18538067,info,tracks,...clusters,element(0x1c53bb6b,...cues))],{type:"video/webm"});
    }
  };
}

export async function renderVideo(width:number,height:number,durations:number[],draw:Draw,progress:Progress,signal:AbortSignal) {
  if(!durations.length) throw new Error("Include at least one cut to export.");
  const c = document.createElement("canvas");
  c.width=width; c.height=height;
  const g=c.getContext("2d",{alpha:false})!;
  const config:VideoEncoderConfig = {codec,width,height,framerate:FPS,bitrate:5_000_000,latencyMode:"realtime"};
  let time=0;
  const ends=durations.map(d=>Math.round((time+=d)*FPS)), total=ends[ends.length-1];
  if(!webCodec() || !await VideoEncoder.isConfigSupported(config).then(r=>r.supported).catch(()=>false)) {
    return record(g,ends,draw,progress,signal);
  }
  const mux=webm(width,height,total);
  let error: Error | undefined;
  const encoder=new VideoEncoder({output:mux.write,error:e=>{error=e;}});
  try {
    encoder.configure(config);
    const stamp=(i:number)=>Math.round(i*1e6/FPS);
    let i=0;
    for(let n=0;n<ends.length;n++){
      signal.throwIfAborted();
      await draw(n,g);
      const first=i;
      for(;i<ends[n];i++){
        signal.throwIfAborted();
        if(error) throw error;
        const v=new VideoFrame(c,{timestamp:stamp(i),duration:stamp(i+1)-stamp(i)});
        try { encoder.encode(v,{keyFrame:(i-first)%(FPS*5)===0}); } finally { v.close(); }
        if(encoder.encodeQueueSize>5 || i%FPS===FPS-1) {
          await encoder.flush();
          progress((i+1)/total);
          await new Promise(ok=>setTimeout(ok,0));
        }
      }
    }
    await encoder.flush();
    signal.throwIfAborted();
    if (error) throw error;
    return mux.finish();
  } finally {
    if(encoder.state!=="closed") encoder.close();
    c.width=c.height=1;
  }
}

// Real-time fallback for browsers with MediaRecorder but no VP8 VideoEncoder.
// Prepare stills first, so an image decode or screentone pass cannot eat a cut.
async function record(g:CanvasRenderingContext2D,ends:number[],draw:Draw,progress:Progress,signal:AbortSignal) {
  const mimeType=recorderType();
  if(!mimeType) throw new Error("This browser cannot export WebM. Try a recent Chrome or Edge.");
  const stills:Blob[] = [], canvas=g.canvas;
  for(let n=0;n<ends.length;n++) {
    signal.throwIfAborted();
    await draw(n,g);
    stills.push(await new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(new Error("Could not prepare the frames.")),"image/png")));
    progress((n+1)/ends.length*.1);
  }
  const stream=canvas.captureStream(FPS);
  let rec:MediaRecorder|undefined, timer=0, current:ImageBitmap|undefined, next:Promise<ImageBitmap>|undefined;
  const chunks:Blob[]=[];
  try {
    const r=rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:5_000_000});
    current=await createImageBitmap(stills[0]);
    signal.throwIfAborted();
    await new Promise<void>((resolve,reject)=>{
      let n=0, start=0;
      const stop=()=>reject(new DOMException("Export cancelled","AbortError"));
      const hidden=()=>{ if(document.hidden) reject(new Error("Keep this tab visible while recording WebM.")); };
      signal.addEventListener("abort",stop,{once:true});
      document.addEventListener("visibilitychange",hidden);
      r.onerror=()=>reject(new Error("Recording failed. Try another browser."));
      r.ondataavailable=e=>{if(e.data.size) chunks.push(e.data);};
      r.onstop=()=>{
        signal.removeEventListener("abort",stop);
        document.removeEventListener("visibilitychange",hidden);
        resolve();
      };
      function queue() {
        next=n+1<stills.length?createImageBitmap(stills[n+1]):undefined;
        next?.catch(reject);
      }
      async function paint() {
        const frame=(performance.now()-start)*FPS/1000;
        if(frame>=ends[ends.length-1]) { r.stop(); return; }
        if(frame>=ends[n] && next) {
          const im=await next;
          if(r.state!=="recording"){ im.close(); return; }
          current?.close(); current=im; n++; queue();
        }
        g.drawImage(current!,0,0);
        progress(.1+.9*frame/ends[ends.length-1]);
        timer=window.setTimeout(()=>void paint().catch(reject),1000/FPS);
      }
      queue();
      r.start();
      start=performance.now();
      hidden();
      void paint().catch(reject);
    });
    if(!chunks.length) throw new Error("The recording is empty. Try another browser.");
    return new Blob(chunks,{type:"video/webm"});
  } finally {
    clearTimeout(timer);
    if(rec && rec.state!=="inactive") rec.stop();
    stream.getTracks().forEach(t=>t.stop());
    current?.close();
    void next?.then(im=>im.close(),()=>{});
  }
}
