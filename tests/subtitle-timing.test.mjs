import test from "node:test";
import assert from "node:assert/strict";
import { buildTimedSubtitles, toSrt } from "../subtitle-timing.mjs";

test("preserves all source text and creates multiple sentence cues",()=>{
 const source="雨が降りました。猫が歩きました。空が晴れました。";
 const cues=buildTimedSubtitles(source,30,0,{maxChars:8});
 assert.equal(cues.length,3);
 assert.equal(cues.map(c=>c.text).join(""),source);
});
test("cue timing is contiguous and ends at clip boundary",()=>{
 const cues=buildTimedSubtitles("最初です。次です。最後です。",12,5);
 assert.equal(cues[0].start,5);
 for(let i=1;i<cues.length;i++)assert.equal(cues[i].start,cues[i-1].end);
 assert.equal(cues.at(-1).end,17);
});
test("never cuts a sentence mid-way just to satisfy the preferred cue length",()=>{
 const source="あ".repeat(95)+"。";
 const cues=buildTimedSubtitles(source,10,0,{maxChars:20});
 assert.equal(cues.length,1);
 assert.equal(cues[0].text,source);
});
test("normalizes paragraph whitespace and never emits empty cues",()=>{
 const source="タイトル\n\n本文です。\n\n次の段落です。";
 const cues=buildTimedSubtitles(source,8);
 assert.ok(cues.every(c=>c.text.trim().length>0));
 assert.equal(cues.map(c=>c.text).join(""),"タイトル 本文です。 次の段落です。");
 const srt=toSrt(cues);
 assert.doesNotMatch(srt,/\n\d+\n[^\n]+ --> [^\n]+\n\n/);
});
test("SRT uses sequential cue numbers and millisecond timestamps",()=>{
 const srt=toSrt(buildTimedSubtitles("こんにちは。さようなら。",4));
 assert.match(srt,/^1\n00:00:00,000 -->/);
 assert.match(srt,/\n\n2\n/);
});
test("rejects invalid durations and cue limits",()=>{
 assert.throws(()=>buildTimedSubtitles("text",0),RangeError);
 assert.throws(()=>buildTimedSubtitles("text",1,0,{maxChars:2}),RangeError);
});
