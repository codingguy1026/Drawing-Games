import test from "node:test";
import assert from "node:assert/strict";
import {initial,fromFEN,index,legalMoves,play,inCheck,status,positionKey} from "./engine.mjs";
const move=(s,a,b,promotion)=>play(s,{from:index(a),to:index(b),promotion});
function perft(s,depth) {
  if (!depth) return 1;
  return legalMoves(s).reduce((sum,m)=>sum+perft(play(s,m),depth-1),0);
}
test("initial move counts and illegal moves",()=>{
  assert.equal(perft(initial(),1),20); assert.equal(perft(initial(),2),400); assert.equal(perft(initial(),3),8902);
  assert.equal(move(initial(),"e2","e5"),null);
});
test("checkmate and immutability",()=>{
  const original=initial(); let s=original;
  for(const [a,b] of [["f2","f3"],["e7","e5"],["g2","g4"],["d8","h4"]]) s=move(s,a,b);
  assert.equal(inCheck(s),true); assert.match(status(s).result,/흑 승리/); assert.equal(original.board[index("f2")],"wp");
});
test("castling, rights and attacked transit",()=>{
  const s=fromFEN("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
  const n=move(s,"e1","g1"); assert.equal(n.board[index("f1")],"wr"); assert.equal(n.board[index("h1")],null); assert.equal(n.rights,"kq");
  const bad=fromFEN("r3kr1r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
  assert.equal(move(bad,"e1","g1"),null);
});
test("en passant expires and cannot expose own king",()=>{
  let s=fromFEN("4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1");
  const n=move(s,"e5","d6"); assert.equal(n.board[index("d5")],null); assert.equal(n.board[index("d6")],"wp");
  const expired=move(move(s,"e1","f1"),"e8","f8"); assert.equal(move(expired,"e5","d6"),null);
  s=fromFEN("k3r3/8/8/3pP3/8/8/8/4K3 w - d6 0 1"); assert.equal(move(s,"e5","d6"),null);
});
test("promotion provides all choices",()=>{
  const s=fromFEN("7k/P7/8/8/8/8/8/7K w - - 0 1");
  assert.equal(legalMoves(s).filter(m=>m.from===index("a7")).length,4);
  assert.equal(move(s,"a7","a8","n").board[0],"wn"); assert.equal(move(s,"a7","a8"),null);
});
test("stalemate, insufficient material, repetition and halfmove rules",()=>{
  assert.match(status(fromFEN("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1")).result,/스테일메이트/);
  assert.match(status(fromFEN("7k/8/8/8/8/8/8/7K w - - 0 1")).result,/기물 부족/);
  const s=initial(); assert.equal(status(s,[s,s,s]).claim,true); assert.match(status(s,[s,s,s,s,s]).result,/5회/);
  assert.equal(status({...s,halfmove:100}).claim,true); assert.match(status({...s,halfmove:150}).result,/75수/);
  assert.equal(positionKey({...s,ep:index("a3")}),positionKey(s));
});
