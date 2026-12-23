// Local chess rules. Board indices run from a8 (0) to h1 (63).
const files = "abcdefgh";
const knight = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
const diagonal = [[-1,-1],[-1,1],[1,-1],[1,1]];
const straight = [[-1,0],[1,0],[0,-1],[0,1]];
const king = [...diagonal,...straight];
const other = c => c === "w" ? "b" : "w";
const row = i => Math.floor(i / 8);
const col = i => i % 8;
const inside = (r,c) => r >= 0 && r < 8 && c >= 0 && c < 8;
export const square = i => files[col(i)] + (8-row(i));
export const index = s => files.indexOf(s[0]) + (8-Number(s[1]))*8;
const home = { w: 60, b: 4 };
const rightsAt = {0:"q",7:"k",56:"Q",63:"K"};

export function fromFEN(fen) {
  const [placement, turn, rights, ep, half = "0", full = "1"] = fen.split(" ");
  const board = placement.split("/").flatMap(rank => [...rank].flatMap(c =>
    /[1-8]/.test(c) ? Array(Number(c)).fill(null) : [(c === c.toUpperCase() ? "w" : "b") + c.toLowerCase()]));
  return { board, turn, rights: rights === "-" ? "" : rights, ep: ep === "-" ? null : index(ep), halfmove: Number(half), fullmove: Number(full) };
}
export function initial() {
  return fromFEN("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
}
export function attacked(board, target, by) {
  const r = row(target), c = col(target);
  const pawnRow = r + (by === "w" ? 1 : -1);
  for (const dc of [-1,1]) if (inside(pawnRow,c+dc) && board[pawnRow*8+c+dc] === by+"p") return true;
  for (const [dr,dc] of knight) if (inside(r+dr,c+dc) && board[(r+dr)*8+c+dc] === by+"n") return true;
  for (const [dr,dc] of king) {
    for (let d=1; inside(r+dr*d,c+dc*d); d++) {
      const p = board[(r+dr*d)*8+c+dc*d];
      if (!p) continue;
      if (p[0] === by && (p[1] === "q" || (p[1] === "b" && dr && dc) || (p[1] === "r" && (!dr || !dc)) || (p[1] === "k" && d === 1))) return true;
      break;
    }
  }
  return false;
}
export function inCheck(state, color = state.turn) {
  return attacked(state.board, state.board.indexOf(color+"k"), other(color));
}
function pseudo(state) {
  const {board,turn,rights,ep} = state;
  const moves = [];
  const enemy = other(turn);
  for (let from=0;from<64;from++) {
    const piece = board[from];
    if (!piece || piece[0] !== turn) continue;
    const r=row(from), c=col(from), type=piece[1];
    function add(to, extra={}) {
      if (board[to]?.[0] === turn || board[to]?.[1] === "k") return;
      if (type === "p" && (row(to) === 0 || row(to) === 7)) {
        for (const promotion of ["q","r","b","n"]) moves.push({from,to,promotion,...extra});
      } else moves.push({from,to,...extra});
    }
    if (type === "p") {
      const dir=turn==="w"?-1:1, nr=r+dir;
      if (!inside(nr,c)) continue;
      if (!board[nr*8+c]) {
        add(nr*8+c);
        if (r === (turn==="w"?6:1) && !board[(r+2*dir)*8+c]) add((r+2*dir)*8+c,{double:true});
      }
      for (const dc of [-1,1]) if (inside(nr,c+dc)) {
        const to=nr*8+c+dc;
        if (board[to]?.[0]===enemy) add(to);
        else if (!board[to] && to===ep && board[r*8+c+dc]===enemy+"p") add(to,{enPassant:true});
      }
      continue;
    }
    const dirs = type==="n"?knight:type==="b"?diagonal:type==="r"?straight:king;
    const limit = type==="n"||type==="k"?1:7;
    for (const [dr,dc] of dirs) for (let d=1;d<=limit;d++) {
      const nr=r+dr*d,nc=c+dc*d;
      if (!inside(nr,nc)) break;
      const to=nr*8+nc;
      add(to);
      if (board[to]) break;
    }
    if (type==="k" && from===home[turn] && !inCheck(state)) {
      for (const side of ["k","q"]) {
        const right=turn==="w"?side.toUpperCase():side;
        const step=side==="k"?1:-1;
        const rook=from+(side==="k"?3:-4);
        if (!rights.includes(right)||board[rook]!==turn+"r") continue;
        if ((side==="k"?[1,2]:[-1,-2,-3]).some(d=>board[from+d])) continue;
        const transit=board.slice();
        transit[from]=null; transit[from+step]=piece;
        if (!attacked(transit,from+step,enemy)) add(from+2*step,{castle:side});
      }
    }
  }
  return moves;
}
// Internal transition; external callers must use play() to validate.
function transition(state, move) {
  const {from,to,promotion,enPassant,castle} = move;
  const board=state.board.slice(), piece=board[from], type=piece[1], turn=state.turn;
  const capture=board[to]||enPassant;
  board[from]=null; board[to]=promotion?turn+promotion:piece;
  if (enPassant) board[row(from)*8+col(to)]=null;
  if (castle) {
    const rook=from+(castle==="k"?3:-4);
    board[from+(castle==="k"?1:-1)]=board[rook]; board[rook]=null;
  }
  let rights=state.rights;
  if (type==="k") rights=rights.replace(turn==="w"?/[KQ]/g:/[kq]/g,"");
  for (const i of [from,to]) if (rightsAt[i]) rights=rights.replace(rightsAt[i],"");
  return {board,turn:other(turn),rights,ep:move.double?(from+to)/2:null,halfmove:type==="p"||capture?0:state.halfmove+1,fullmove:state.fullmove+(turn==="b"?1:0)};
}
export function legalMoves(state) {
  return pseudo(state).filter(m=>!inCheck(transition(state,m),state.turn));
}
export function play(state, request) {
  const move=legalMoves(state).find(m=>m.from===request.from&&m.to===request.to&&m.promotion===request.promotion);
  if (!move) return null;
  return transition(state,move);
}
export function positionKey(state) {
  // En passant affects repetition only if a legal capture actually exists.
  const ep=state.ep!==null&&legalMoves(state).some(m=>m.enPassant)?state.ep:"-";
  return [state.board.map(p=>p||"--").join(""),state.turn,state.rights,ep].join("|");
}
export function insufficient(state) {
  const pieces=state.board.map((p,i)=>({p,i})).filter(({p})=>p&&p[1]!=="k");
  if (!pieces.length) return true;
  if (pieces.length===1 && "bn".includes(pieces[0].p[1])) return true;
  return pieces.every(({p})=>p[1]==="b") && pieces.every(({i})=>(row(i)+col(i))%2===(row(pieces[0].i)+col(pieces[0].i))%2);
}
export function status(state, history=[state]) {
  const check=inCheck(state);
  const moves=legalMoves(state);
  if (!moves.length) return {check, result:check?(state.turn==="w"?"흑 승리 — 체크메이트":"백 승리 — 체크메이트"):"무승부 — 스테일메이트"};
  if (insufficient(state)) return {check,result:"무승부 — 기물 부족"};
  const key=positionKey(state);
  const occurrences=history.filter(s=>positionKey(s)===key).length;
  if (occurrences>=5 || state.halfmove>=150) return {check,result:"무승부 — "+(occurrences>=5?"5회 반복":"75수 규칙")};
  return {check,result:null,claim:occurrences>=3||state.halfmove>=100};
}
export function notation(state, move, next) {
  const capture=Boolean(state.board[move.to]||move.enPassant);
  const type=state.board[move.from][1];
  let label=move.castle?(move.castle==="k"?"O-O":"O-O-O"): (type==="p"?"":type.toUpperCase())+square(move.from)+(capture?"×":"–")+square(move.to)+(move.promotion?"="+move.promotion.toUpperCase():"");
  if (inCheck(next)) label+=legalMoves(next).length?"+":"#";
  return label;
}
