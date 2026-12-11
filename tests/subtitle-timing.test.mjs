import test from "node:test";
import assert from "node:assert/strict";
import { buildTimedSubtitles, toSrt } from "../subtitle-timing.mjs";

test("preserves all source text and creates multiple sentence cues",()=>{
 const source="雨が降りました。猫が歩きました。空が晴れました。";
 const cues=buildTimedSubtitles(source,30,0,{maxChars:8});
 assert.equal(cues.map(c=>c.text).join(""),source);
 assert.ok(cues.length>=3);
});

test("keeps each short source sentence in its own cue at the default limit",()=>{
 const source="雨が降りました。猫が歩きました。空が晴れました。";
 const cues=buildTimedSubtitles(source,30);
 assert.deepEqual(cues.map(c=>c.text),["雨が降りました。","猫が歩きました。","空が晴れました。"]);
 assert.equal(cues.map(c=>c.text).join(""),source);
});
test("cue timing is contiguous and ends at clip boundary",()=>{
 const cues=buildTimedSubtitles("最初です。次です。最後です。",12,5);
 assert.equal(cues[0].start,5);
 for(let i=1;i<cues.length;i++)assert.equal(cues[i].start,cues[i-1].end);
 assert.equal(cues.at(-1).end,17);
});
test("preserves a title on its own cue instead of merging it with body text",()=>{
 const source="小さな図書館と、雨上がりの約束\n\n町の中心から少し離れた場所に、古い小さな図書館がありました。";
 const cues=buildTimedSubtitles(source,12);
 assert.equal(cues[0].text,"小さな図書館と、雨上がりの約束");
 assert.equal(cues.map(c=>c.text).join(""),"小さな図書館と、雨上がりの約束町の中心から少し離れた場所に、古い小さな図書館がありました。");
});
test("splits long Japanese sentences at clause punctuation and stays within preferred cue length",()=>{
 const source="建物は決して新しくありませんでしたが、大きな窓から差し込む光と、木の本棚に囲まれた静かな空間を、近所の人たちは気に入っていました。";
 const cues=buildTimedSubtitles(source,18);
 assert.ok(cues.length>1);
 assert.ok(cues.every(c=>Array.from(c.text).length<=42));
 assert.equal(cues.map(c=>c.text).join(""),source);
});
test("splits overlong indivisible text without breaking Unicode code points",()=>{
 const source="😀".repeat(95)+"。";
 const cues=buildTimedSubtitles(source,10);
 assert.ok(cues.every(c=>Array.from(c.text).length<=42));
 assert.equal(cues.map(c=>c.text).join(""),source);
});
test("normalizes blank paragraph lines and never emits empty cues",()=>{
 const source="タイトル\n\n本文です。\n\n次の段落です。";
 const cues=buildTimedSubtitles(source,8);
 assert.ok(cues.every(c=>c.text.trim().length>0));
 assert.equal(cues.map(c=>c.text).join(""),"タイトル本文です。次の段落です。");
 const srt=toSrt(cues);
 assert.doesNotMatch(srt,/\n\d+\n[^\n]+ --> [^\n]+\n\n/);
});
test("SRT uses sequential cue numbers and millisecond timestamps",()=>{
 const srt=toSrt(buildTimedSubtitles("こんにちは。さようなら。",4,0,{maxChars:8}));
 assert.match(srt,/^1\n00:00:00,000 -->/);
 assert.match(srt,/\n\n2\n/);
});
test("rejects invalid durations and cue limits",()=>{
 assert.throws(()=>buildTimedSubtitles("text",0),RangeError);
 assert.throws(()=>buildTimedSubtitles("text",1,0,{maxChars:2}),RangeError);
});

test("keeps English words intact when a long clause exceeds the cue limit",()=>{
 const source="Won't you please bring my baby to me quickly";
 const cues=buildTimedSubtitles(source,5);
 assert.ok(cues.length>1);
 assert.ok(cues.every(c=>Array.from(c.text).length<=42));
 assert.equal(cues.map(c=>c.text).join(""),source);
 assert.ok(cues.some(c=>c.text.trim().endsWith("quickly")));
 assert.ok(!cues.some(c=>c.text.trim().endsWith("quick")));
 assert.ok(!cues.some(c=>c.text.trim()==="ly"));
});
test("writes the formerly split final word as one complete subtitle cue",()=>{
 const source="Won't you please bring my baby to me quickly";
 const srt=toSrt(buildTimedSubtitles(source,5));
 assert.match(srt,/quickly\n/);
 assert.doesNotMatch(srt,/\nquick\n|\nly\n/);
});
