// JP Narrator Studio subtitle timing helper v1.0.
// Cue boundaries preserve source text exactly; timestamps are estimated from text length.
function splitCueText(text,maxChars=42){
  const chars=Array.from(text);if(!chars.length)return [];
  const out=[];let buffer="";
  for(const ch of chars){
    buffer+=ch;
    if(/[。！？!?．.\n]/u.test(ch)||Array.from(buffer).length>=maxChars){out.push(buffer);buffer="";}
  }
  if(buffer)out.push(buffer);
  return out;
}
export function buildTimedSubtitles(text,duration,offset=0,{maxChars=42}={}){
  if(typeof text!=="string")throw new TypeError("text must be a string");
  if(!Number.isFinite(duration)||duration<=0)throw new RangeError("duration must be positive");
  if(!Number.isFinite(offset)||offset<0)throw new RangeError("offset must be non-negative");
  if(!Number.isInteger(maxChars)||maxChars<8||maxChars>120)throw new RangeError("maxChars must be 8..120");
  const parts=splitCueText(text,maxChars);if(!parts.length)return [];
  const total=parts.reduce((n,s)=>n+Array.from(s).length,0);let used=0;
  return parts.map((content,index)=>{
    const start=offset+duration*used/total;used+=Array.from(content).length;
    const end=index===parts.length-1?offset+duration:offset+duration*used/total;
    return {start,end,text:content};
  });
}
function stamp(seconds){let ms=Math.max(0,Math.round(seconds*1000));const h=Math.floor(ms/3600000);ms%=3600000;const m=Math.floor(ms/60000);ms%=60000;const s=Math.floor(ms/1000);ms%=1000;return String(h).padStart(2,"0")+":"+String(m).padStart(2,"0")+":"+String(s).padStart(2,"0")+","+String(ms).padStart(3,"0");}
export function toSrt(cues){return cues.map((cue,i)=>(i+1)+"\n"+stamp(cue.start)+" --> "+stamp(cue.end)+"\n"+cue.text).join("\n\n")+"\n";}
