"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { initial, legalMoves, play, status, notation, square } from "../../../games/chess-park/engine.mjs";
import styles from "./chess.module.css";

const glyph = {k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
const names = {k:"킹",q:"퀸",r:"룩",b:"비숍",n:"나이트",p:"폰"};
const side = c => c === "w" ? "백" : "흑";
const order = Array.from({length:64},(_,i)=>i);
const fresh = () => [{state:initial(),label:"",move:null}];

export default function ChessPark() {
  const [history,setHistory] = useState(fresh);
  const [selected,setSelected] = useState(null);
  const [promotion,setPromotion] = useState(null);
  const [flipped,setFlipped] = useState(false);
  const [declared,setDeclared] = useState(null);
  const state = history.at(-1).state;
  const verdict = useMemo(()=>status(state,history.map(h=>h.state)),[state,history]);
  const result = declared || verdict.result;
  const moves = useMemo(()=>result?[]:legalMoves(state),[state,result]);
  const destinations = moves.filter(m=>m.from===selected);
  const last = history.at(-1).move;

  function commit(move) {
    const next = play(state,move);
    if (!next || result) return;
    setHistory(h=>[...h,{state:next,label:notation(state,move,next),move}]);
    setSelected(null); setPromotion(null);
  }
  function clickSquare(i) {
    if (result || promotion) return;
    const choices = destinations.filter(m=>m.to===i);
    if (choices.length>1) setPromotion(choices);
    else if (choices.length===1) commit(choices[0]);
    else setSelected(state.board[i]?.[0]===state.turn&&selected!==i?i:null);
  }
  function undo() {
    if (declared) {setDeclared(null);return;}
    setHistory(h=>h.length>1?h.slice(0,-1):h);
    setSelected(null);setPromotion(null);
  }
  function reset() {
    if (history.length>1&&!window.confirm("현재 대국을 초기화할까요?")) return;
    setHistory(fresh());setSelected(null);setPromotion(null);setDeclared(null);
  }
  function resign() {
    if(window.confirm(side(state.turn)+"이 기권할까요?")) {
      setDeclared(side(state.turn==="w"?"b":"w")+" 승리 — 기권");
      setSelected(null);
    }
  }
  return (
    <div className={styles.park}>
      <header className={styles.header}>
        <div>
          <Link href="/games" className={styles.back}>← 게임 목록</Link>
          <h1>체스공원 <span>Chess Park</span></h1>
          <p>로컬 2인 대국 · 같은 기기에서 번갈아 플레이</p>
        </div>
        <button className={styles.control} onClick={reset}>새 대국</button>
      </header>
      <div className={styles.layout}>
        <section className={styles.boardPanel} aria-label="체스판">
          <div className={styles.player}><span className={flipped?styles.pieceWhite:styles.pieceBlack}>{glyph.k}</span><strong>{flipped?"백":"흑"}</strong><span className={styles.turnMark}>{!result&&state.turn===(flipped?"w":"b")?"● 차례":""}</span></div>
          <div className={styles.board} aria-label="8×8 체스판">
            {(flipped?[...order].reverse():order).map((i,display)=>{
              const p=state.board[i], dark=(Math.floor(i/8)+i%8)%2===1;
              const target=destinations.some(m=>m.to===i);
              const current=selected===i;
              const recent=last&&(last.to===i||last.from===i);
              const checked=verdict.check&&p===state.turn+"k";
              const cls=[styles.cell,dark?styles.dark:styles.light,current?styles.selected:"",recent?styles.recent:"",checked?styles.checked:""].join(" ");
              return <button type="button" key={i} className={cls} aria-label={square(i)+(p?" "+side(p[0])+" "+names[p[1]]:" 빈 칸")+(target?" 이동 가능":"")} aria-pressed={current} onClick={()=>clickSquare(i)} disabled={!!result||!!promotion}>
                {display%8===0&&<span aria-hidden="true" className={styles.rank}>{square(i)[1]}</span>}
                {display>=56&&<span aria-hidden="true" className={styles.file}>{square(i)[0]}</span>}
                {p&&<span aria-hidden="true" className={p[0]==="w"?styles.pieceWhite:styles.pieceBlack}>{glyph[p[1]]}</span>}
                {target&&<span aria-hidden="true" className={p?styles.capture:styles.dot}/>}
              </button>;
            })}
          </div>
          <div className={styles.player}><span className={flipped?styles.pieceBlack:styles.pieceWhite}>{glyph.k}</span><strong>{flipped?"흑":"백"}</strong><span className={styles.turnMark}>{!result&&state.turn===(flipped?"b":"w")?"● 차례":""}</span></div>
        </section>
        <aside className={styles.panel}>
          <div className={styles.status} role="status">
            <span>{result?"대국 종료":"진행 중"}</span>
            <h2>{result||side(state.turn)+" 차례"}</h2>
            {!result&&verdict.check&&<p className={styles.warning}>체크! 킹을 안전하게 지키세요.</p>}
            {promotion&&<div className={styles.promotion}>
              <p>승격할 기물을 고르세요.</p>
              <div>{promotion.map(m=><button className={styles.control} key={m.promotion} onClick={()=>commit(m)}>{glyph[m.promotion]} {names[m.promotion]}</button>)}</div>
              <button className={styles.control} onClick={()=>setPromotion(null)}>취소</button>
            </div>}
          </div>
          <div className={styles.actions}>
            <button className={styles.control} onClick={()=>setFlipped(v=>!v)}>판 뒤집기</button>
            <button className={styles.control} onClick={undo} disabled={history.length===1&&!declared||!!promotion}>한 수 되돌리기</button>
            <button className={styles.control} onClick={resign} disabled={!!result||!!promotion}>기권</button>
            <button className={styles.control} disabled={!!result||!!promotion} onClick={()=>{if(window.confirm("두 플레이어 모두 무승부에 동의하나요?"))setDeclared("무승부 — 합의");}}>합의 무승부</button>
            {!result&&verdict.claim&&<button className={styles.control} onClick={()=>setDeclared("무승부 — 규칙에 따른 선언")}>무승부 선언</button>}
          </div>
          <section className={styles.moves} aria-label="기보">
            <h3>기보 <small>{history.length-1}수</small></h3>
            {history.length===1?<p>첫 수를 두어 대국을 시작하세요.</p>:<ol>{Array.from({length:Math.ceil((history.length-1)/2)},(_,i)=><li key={i}><span>{i+1}.</span><span>{history[i*2+1]?.label}</span><span>{history[i*2+2]?.label||"—"}</span></li>)}</ol>}
          </section>
          <p className={styles.note}>기물을 선택한 후 표시된 칸을 누르세요. 로컬 연습 대국이며, 새로고침 시 기록이 초기화됩니다.</p>
        </aside>
      </div>
    </div>
  );
}
