// JP Narrator Studio subtitle timing helper v1.3.8.
// Preserve headings and sentence boundaries; split long text at clause punctuation and word boundaries.
function codePoints(text){return Array.from(text);}
function splitAtPreferredPunctuation(text,maxChars){
  if(codePoints(text).length<=maxChars)return [text];
  const clauses=text.match(/[^、，,]+[、，,]?|[、，,]/gu)||[text];
  const out=[];let pending="";
  for(const clause of clauses){
    if(!clause)continue;
    if(codePoints(clause).length>maxChars){
      if(pending){out.push(pending);pending="";}
      let rest=clause;
      while(codePoints(rest).length>maxChars){
        const chars=codePoints(rest);
        let splitAt=0;
        // Prefer a whitespace boundary so ordinary words stay intact.
        for(let i=0;i<Math.min(maxChars,chars.length);i++)if(/\s/u.test(chars[i]))splitAt=i+1;
        // If there is no word boundary, prefer punctuation before falling back
        // to a code-point split for genuinely unbroken text (URLs/long tokens).
        if(!splitAt)for(let i=0;i<Math.min(maxChars,chars.length);i++)if(/[、，,;:：。！？!?]/u.test(chars[i]))splitAt=i+1;
        if(!splitAt)splitAt=maxChars;
        out.push(chars.slice(0,splitAt).join(""));
        rest=chars.slice(splitAt).join("");
      }
      if(rest)pending=rest;
      continue;
    }
    const candidate=pending+clause;
    if(pending&&codePoints(candidate).length>maxChars){out.push(pending);pending=clause;}
    else pending=candidate;
  }
  if(pending)out.push(pending);
  return out;
}
function splitParagraph(paragraph,maxChars){
  const sentences=paragraph.match(/[^。！？!?．.]+[。！？!?．.]?|[。！？!?．.]/gu)||[];
  const out=[];
  for(const sentence of sentences){
    if(!sentence.trim())continue;
    // Do not pack adjacent short sentences into one cue: sentence boundaries are meaningful.
    out.push(...splitAtPreferredPunctuation(sentence,maxChars));
  }
  return out;
}
function splitCueText(text,maxChars=42){
  const normalized=text.replace(/\r\n?/gu,"\n");
  const paragraphs=normalized.split(/\n+/gu).map(part=>part.trim()).filter(Boolean);
  return paragraphs.flatMap(paragraph=>splitParagraph(paragraph,maxChars));
}
export function buildTimedSubtitles(text,duration,offset=0,{maxChars=42}={}){
  if(typeof text!=="string")throw new TypeError("text must be a string");
  if(!Number.isFinite(duration)||duration<=0)throw new RangeError("duration must be positive");
  if(!Number.isFinite(offset)||offset<0)throw new RangeError("offset must be non-negative");
  if(!Number.isInteger(maxChars)||maxChars<8||maxChars>120)throw new RangeError("maxChars must be 8..120");
  const parts=splitCueText(text,maxChars);if(!parts.length)return [];
  const total=parts.reduce((n,s)=>n+codePoints(s).length,0);let used=0;
  return parts.map((content,index)=>{
    const start=offset+duration*used/total;used+=codePoints(content).length;
    const end=index===parts.length-1?offset+duration:offset+duration*used/total;
    return {start,end,text:content};
  });
}
function stamp(seconds){let ms=Math.max(0,Math.round(seconds*1000));const h=Math.floor(ms/3600000);ms%=3600000;const m=Math.floor(ms/60000);ms%=60000;const s=Math.floor(ms/1000);ms%=1000;return String(h).padStart(2,"0")+":"+String(m).padStart(2,"0")+":"+String(s).padStart(2,"0")+","+String(ms).padStart(3,"0");}
export function toSrt(cues){const valid=cues.filter(c=>typeof c.text==="string"&&c.text.trim());return valid.map((cue,i)=>(i+1)+"\n"+stamp(cue.start)+" --> "+stamp(cue.end)+"\n"+cue.text.trim()).join("\n\n")+"\n";}
