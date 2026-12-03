// Renders the web game's synthesized music and effects to mp3 for the mini game (InnerAudioContext).
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const ROOT=path.resolve(__dirname,'../..');const OUT=path.join(ROOT,'MiniGame/audio');fs.mkdirSync(OUT,{recursive:true});
const TMP='/tmp/luckybags-audio';fs.mkdirSync(TMP,{recursive:true});
const src=fs.readFileSync(path.join(ROOT,'Game/sound.js'),'utf8').replace('return {engine,demo};','return {engine,demo,musicStep,effect,beat,steps,musicLevel,effectsLevel};');
const names=['scoop','beads','bell','book','ceramic','clip','cloth','full','gift','land-hard','land-soft','miss','paper','pen','restock','reveal','seal','soft-restock','tape','tear','zip','tick',
  ...[0,1,2,3,4,5].map(i=>'bead-hit'+i),...[0,1,2,3].map(i=>'match'+i)];
(async()=>{
  const b=await chromium.launch();const p=await b.newPage();await p.goto('about:blank');
  await p.addScriptTag({content:src.replace("window.LuckySound","window.LuckySound")});
  async function render(code,seconds){
    return p.evaluate(async([code,seconds])=>{
      const rate=32000,ctx=new OfflineAudioContext(1,Math.ceil(rate*seconds),rate);
      const S=window.LuckySound;new Function('S','ctx',code)(S,ctx);
      const buf=await ctx.startRendering();return Array.from(buf.getChannelData(0));
    },[code,seconds]);
  }
  function wav(file,data,rate=32000){
    const n=data.length,buf=Buffer.alloc(44+n*2);
    buf.write('RIFF',0);buf.writeUInt32LE(36+n*2,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);
    buf.writeUInt32LE(rate,24);buf.writeUInt32LE(rate*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(n*2,40);
    for(let i=0;i<n;i++)buf.writeInt16LE(Math.max(-32767,Math.min(32767,Math.round(data[i]*32767))),44+i*2);
    fs.writeFileSync(file,buf);
  }
  for(const name of names){
    const data=await render(`const out=ctx.createGain();out.gain.value=2*S.effectsLevel;out.connect(ctx.destination);S.effect(ctx,out,${JSON.stringify(name)},0.005);`,1.1);
    let end=data.length;while(end>0&&Math.abs(data[end-1])<0.0008)end--;
    wav(`${TMP}/${name}.wav`,data.slice(0,Math.min(data.length,end+400)));
    execFileSync('ffmpeg',['-y','-loglevel','error','-i',`${TMP}/${name}.wav`,'-ac','1','-b:a','64k',`${OUT}/${name}.mp3`]);
  }
  // Music: render two passes, keep the second so the loop point carries the first pass's tails.
  const loop=await p.evaluate(()=>LuckySound.beat/2*LuckySound.steps);
  const data=await render(`const out=ctx.createGain();out.gain.value=2*S.musicLevel;out.connect(ctx.destination);
    const half=S.beat/2;for(let i=0;i<S.steps*2;i++)S.musicStep(ctx,out,i*half,i);`,loop*2);
  const rate=32000,start=Math.round(loop*rate);wav(`${TMP}/music.wav`,data.slice(start,start+Math.round(loop*rate)));
  execFileSync('ffmpeg',['-y','-loglevel','error','-i',`${TMP}/music.wav`,'-ac','1','-b:a','56k',`${OUT}/music.mp3`]);
  await b.close();console.log('audio done');
})();
