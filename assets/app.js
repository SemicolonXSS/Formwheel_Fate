const firebaseConfig = {
  apiKey: "AIzaSyBreTSe1m0-xlbF4aupnU5isRZCihR25IE",
  authDomain: "formwheel.firebaseapp.com",
  databaseURL: "https://formwheel-default-rtdb.firebaseio.com",
  projectId: "formwheel",
  storageBucket: "formwheel.firebasestorage.app",
  messagingSenderId: "431583088241",
  appId: "1:431583088241:web:74e0e34ea1e3e1170c55d0",
  measurementId: "G-T372YXDF8D"
};

import {makeSegments,deriveRoom} from "./fate-core.mjs?v=20261228";
let db,auth,signInAnonymously,ref,set,get,onValue,runTransaction,serverTimestamp;
async function ensureFirebase(){if(auth)return;const [a,d,u]=await Promise.all([import("https://www.gstatic.com/firebasejs/12.2.1/firebase-app.js"),import("https://www.gstatic.com/firebasejs/12.2.1/firebase-database.js"),import("https://www.gstatic.com/firebasejs/12.2.1/firebase-auth.js")]);const app=a.getApps().length?a.getApp():a.initializeApp(firebaseConfig);db=d.getDatabase(app);auth=u.getAuth(app);signInAnonymously=u.signInAnonymously;({ref,set,get,onValue,runTransaction,serverTimestamp}=d);}

const $=id=>document.getElementById(id);
const setup=$("setup"), lobby=$("lobby"), game=$("game"), result=$("result");

function show(el){[setup,lobby,game,result].forEach(x=>x.classList.add("hidden"));el.classList.remove("hidden")}
function msg(el,text,danger=false){el.textContent=text;el.classList.remove("hidden");el.classList.toggle("danger",danger)}
function cleanName(s){return String(s||"").trim().replace(/\s+/g," ").slice(0,12)}
function validCode(s){return /^\d{4}$/.test(s)}
function makeCode(){return String(1000+crypto.getRandomValues(new Uint32Array(1))[0]%9000)}

const MAX_PLAYERS=6,MAX_ROUNDS=6,FATE_BREAK_THRESHOLD=6;
let room="",playerId="",nickname="",roomData=null,rawRoom=null,local=false,unsubscribe=null,selectedChoice="",localSpun=false,spinning=false,setupBusy=false;
const roomPath=()=> "fateRoomsV2/"+room;
async function authenticate(){await ensureFirebase();if(typeof auth.authStateReady==="function")await auth.authStateReady();return auth.currentUser?.uid||(await signInAnonymously(auth)).user.uid}
function ingest(raw){if(rawRoom?.meta.round!==raw.meta.round)selectedChoice="";rawRoom=raw;roomData=deriveRoom(raw);renderRoom();}
async function createRoom(){
 nickname=cleanName($("nickname").value);if(!nickname)return msg($("setupMsg"),"닉네임을 입력해줘.",true);
 playerId=await authenticate();local=false;
 for(let i=0;i<10;i++){room=makeCode();const draft={meta:{host:playerId,status:"lobby",round:0,createdAt:serverTimestamp()},slots:{s0:{uid:playerId,name:nickname}}};
 try{const r=await runTransaction(ref(db,roomPath()),d=>d===null?draft:undefined,{applyLocally:false});if(r.committed){enterRoom();return}}catch(e){if(!String(e.code||e.message).toLowerCase().includes("permission"))throw e}
 }
 throw Error("사용 가능한 방 코드가 없거나 권한이 거절됨");
}
async function joinRoom(){
 nickname=cleanName($("nickname").value);room=$("roomCode").value.trim();
 if(!nickname||!validCode(room))return msg($("setupMsg"),"닉네임과 4자리 방 코드를 입력해줘.",true);
 playerId=await authenticate();local=false;
 const raw=(await get(ref(db,roomPath()))).val();if(!raw)return msg($("setupMsg"),"존재하지 않는 방이야.",true);
 if(Object.values(raw.slots||{}).some(p=>p.uid===playerId)){enterRoom();return}
 if(raw.meta.status!=="lobby")throw Error("이미 게임 시작됨");
 for(let i=1;i<6;i++)if(!raw.slots?.["s"+i]){try{const r=await runTransaction(ref(db,roomPath()+"/slots/s"+i),d=>d===null?{uid:playerId,name:nickname}:undefined,{applyLocally:false});if(r.committed){enterRoom();return}}catch(e){if(!String(e.code||e.message).toLowerCase().includes("permission"))throw e}}
 throw Error("방이 가득 찼거나 이미 시작됨");
}
function practice(){nickname=cleanName($("nickname").value)||"연습";playerId="local";room="연습";local=true;selectedChoice="";$("roomDisplay").textContent=room;ingest({meta:{host:playerId,status:"lobby",round:0,createdAt:Date.now()},slots:{s0:{uid:playerId,name:nickname}}});}
async function connectRoom(action){if(setupBusy)return;setupBusy=true;$("createBtn").disabled=$("joinBtn").disabled=true;
 try{await action()}catch(e){console.warn("Fate connection failed",e.code||e.message);leaveLocal();msg($("setupMsg"),"방에 연결하지 못했어. 잠시 후 다시 시도해줘.",true)}finally{setupBusy=false;$("createBtn").disabled=$("joinBtn").disabled=false}}
$("createBtn").onclick=()=>connectRoom(createRoom);$("joinBtn").onclick=()=>connectRoom(joinRoom);$("practiceBtn").onclick=()=>{if(!setupBusy)practice()};
function enterRoom(){selectedChoice="";$("roomDisplay").textContent=room;show(lobby);if(unsubscribe)unsubscribe();unsubscribe=onValue(ref(db,roomPath()),snap=>{if(!snap.exists()){leaveLocal();return}ingest(snap.val())},()=>{leaveLocal();msg($("setupMsg"),"방 접근 권한이 없거나 연결이 끊겼어.",true)})}
function leaveLocal(){if(unsubscribe)unsubscribe();unsubscribe=null;room="";playerId="";roomData=null;rawRoom=null;local=false;selectedChoice="";show(setup)}
async function setMeta(meta){if(local){rawRoom.meta=meta;ingest(rawRoom)}else await set(ref(db,roomPath()+"/meta"),meta)}
async function action(fn){try{await fn()}catch(e){console.warn(e.code||e.message);alert("연결 또는 진행 상태를 확인해 주세요.")}}
$("startBtn").onclick=()=>action(async()=>{if(rawRoom.meta.host!==playerId)return;selectedChoice="";await setMeta({...rawRoom.meta,status:"playing",round:1})});
$("leaveBtn").onclick=leaveLocal;$("againBtn").onclick=leaveLocal;
document.querySelectorAll(".choice").forEach(btn=>{btn.onclick=()=>{if(localSpun||spinning)return;selectedChoice=btn.dataset.choice;document.querySelectorAll(".choice").forEach(b=>b.classList.toggle("selected",b===btn));drawWheel(makeSegments(roomData,playerId,selectedChoice),0,selectedChoice);$("spinBtn").disabled=false}});
$("spinBtn").onclick=()=>action(async()=>{if(spinning||localSpun||!selectedChoice)return;spinning=true;$("spinBtn").disabled=true;
 try{const round=rawRoom.meta.round,choice=selectedChoice;if(local){rawRoom.choices||={};rawRoom.choices[round]||={};rawRoom.choices[round][playerId]=choice;ingest(rawRoom)}else await set(ref(db,roomPath()+"/choices/"+round+"/"+playerId),choice);$("spinStatus").textContent="선택 저장 완료. 모두 선택하면 결과가 계산됩니다.";}finally{spinning=false;if(roomData)showGame()}});
$("nextBtn").onclick=()=>action(async()=>{if(rawRoom.meta.host!==playerId||!Object.values(roomData.players).every(p=>p.spun))return;selectedChoice="";await setMeta({...rawRoom.meta,status:rawRoom.meta.round===6?"result":"playing",round:Math.min(6,rawRoom.meta.round+1)})});
function renderRoom(){
  const players=roomData.players||{};
  const list=Object.entries(players);
  $("playerCount").textContent=list.length;
  $("players").innerHTML=list.map(([id,p])=>`
    <div class="player ${id===playerId?"me":""}">
      <div><span class="dot"></span><b>${escapeHtml(p.nickname||"Player")}</b></div>
      <small>${id===roomData.meta?.host?"👑 호스트":"참가자"}</small>
    </div>`).join("");
  $("startBtn").disabled=roomData.meta?.host!==playerId || list.length<1;
  $("startBtn").textContent=list.length>=2?"게임 시작":"게임 시작 (혼자도 가능)";
  if(roomData.meta?.status==="lobby")show(lobby);
  if(roomData.meta?.status==="playing") showGame();
  if(roomData.meta?.status==="result") showResult();
}

function showGame(){
  show(game);
  const round=roomData.meta.round||1;
  $("roundText").textContent=`ROUND ${round} / ${MAX_ROUNDS}`;
  const me=roomData.players?.[playerId];
  selectedChoice=me?.choice||selectedChoice||"";
  localSpun=!!me?.spun;
  document.querySelectorAll(".choice").forEach(b=>b.classList.toggle("selected",b.dataset.choice===selectedChoice));
  $("spinBtn").disabled=!selectedChoice||localSpun||spinning;
  $("spinBtn").textContent=localSpun?"돌리기 완료":"내 운명 돌리기";
  const debt=me?.debt||0;
  $("debtText").textContent="Fate Debt "+debt;
  $("debtText").className="badge"+(debt>=FATE_BREAK_THRESHOLD?" break":debt>=3?" warn":"");
  const banner=$("fateBreakBanner");
  if(debt>=FATE_BREAK_THRESHOLD && !localSpun){
    banner.classList.remove("hidden");
    banner.textContent="⚠️ FATE BREAK — 운명의 빚이 너무 높습니다. 이번 Wheel에는 특수 결과가 추가됩니다.";
  }else banner.classList.add("hidden");
  renderScores();
  const allDone=Object.values(roomData.players).every(p=>p.spun);const last=me?.lastOutcome;const box=$("eventBox");box.classList.toggle("hidden",!(allDone&&last));if(allDone&&last)box.textContent=last.name+" · "+last.text;
  $("spinStatus").textContent=allDone?"모두의 결과가 계산되었어!":me?.spun?"다른 참가자의 선택을 기다려.":"운명을 선택해.";
  renderStyleBar(me);

  const leader=null;
  document.querySelectorAll(".choice").forEach(b=>{
    b.querySelector(".leaderTag")?.classList.toggle("hidden",!(leader&&leader.choice===b.dataset.choice));
  });
  if(allDone&&last){const step=Math.PI*2/last.segments.length;drawWheel(last.segments,-Math.PI/2-(last.index+0.5)*step,last.choice)}else drawWheel(makeSegments(roomData,playerId,selectedChoice),0,selectedChoice);
  const all=Object.values(roomData.players||{});
  const done=all.length>0&&all.every(p=>p.spun);
  if(roomData.meta.host===playerId){
    $("nextBtn").classList.toggle("hidden",!done);
    $("nextBtn").disabled=!done;
  }else $("nextBtn").classList.add("hidden");
}

function renderScores(){
  $("scoreGrid").innerHTML=Object.entries(roomData.players||{}).map(([id,p])=>`
    <div class="score"><span>${escapeHtml(p.nickname||"Player")}${id===playerId?" ★":""}</span><b>${p.score||0}</b><small>Debt ${p.debt||0}</small></div>`).join("");
}

const STYLE_COLORS={safe:"#2563eb",greed:"#d97706",chaos:"#7c3aed",revenge:"#dc2626"};
const STYLE_LABELS={safe:"안전",greed:"탐욕",chaos:"혼돈",revenge:"복수"};
function renderStyleBar(me){
  const style=me?.style||{safe:0,greed:0,chaos:0,revenge:0};
  const total=Object.values(style).reduce((a,b)=>a+b,0);
  const bar=$("styleBar"), legend=$("styleLegend");
  if(!total){
    bar.innerHTML=`<span style="width:100%;background:#eef0f5"></span>`;
    legend.innerHTML=`<span>아직 기록 없음</span>`;
    return;
  }
  bar.innerHTML=Object.entries(style).map(([k,v])=>{
    const pct=(v/total*100);
    return pct>0?`<span style="width:${pct}%;background:${STYLE_COLORS[k]}"></span>`:"";
  }).join("");
  legend.innerHTML=Object.entries(style).map(([k,v])=>{
    const pct=Math.round(v/total*100);
    return `<span><b style="color:${STYLE_COLORS[k]}">●</b> ${STYLE_LABELS[k]} ${pct}%</span>`;
  }).join("");
}

function getChoiceTheme(choice){
  if(choice==="safe") return {fills:["#dbeafe","#eff6ff","#bfdbfe","#f8fbff"],accent:"#2563eb"};
  if(choice==="greed") return {fills:["#fef3c7","#fffbeb","#fde68a","#fffdf5"],accent:"#d97706"};
  if(choice==="chaos") return {fills:["#ede9fe","#faf5ff","#ddd6fe","#fcfaff"],accent:"#7c3aed"};
  if(choice==="revenge") return {fills:["#fee2e2","#fff1f2","#fecaca","#fff7f7"],accent:"#dc2626"};
  return {fills:["#ffffff","#eef0f5"],accent:"#171923"};
}

function drawWheel(segments,angle=0,choice=selectedChoice){
  const c=$("wheel"),ctx=c.getContext("2d"),w=c.width,h=c.height,r=170,cx=w/2,cy=h/2;
  ctx.clearRect(0,0,w,h);
  const n=segments.length,step=Math.PI*2/n;
  segments.forEach((s,i)=>{
    const a=angle+i*step;
    ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,r,a,a+step);ctx.closePath();
    const theme=getChoiceTheme(choice);
    const isBreak=s.type==="break"||s.type==="stealback"||s.type==="doubleloss";
    ctx.fillStyle=isBreak?"#3a1010":theme.fills[i%theme.fills.length];ctx.fill();
    ctx.strokeStyle=isBreak?"#ff5555":theme.accent;ctx.globalAlpha=.42;ctx.stroke();ctx.globalAlpha=1;
    ctx.save();ctx.translate(cx,cy);ctx.rotate(a+step/2);ctx.textAlign="right";
    ctx.fillStyle=isBreak?"#ffdddd":"#171923";ctx.font=(isBreak?"900 12px":"800 15px")+" system-ui";
    ctx.fillText(s.name,r-12,5);ctx.restore();
  });
  const theme=getChoiceTheme(choice);
  ctx.beginPath();ctx.arc(cx,cy,39,0,Math.PI*2);ctx.fillStyle=theme.accent;ctx.fill();
  ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="900 14px system-ui";ctx.fillText("FATE",cx,cy+5);
  ctx.beginPath();ctx.moveTo(cx,cy-r-17);ctx.lineTo(cx-12,cy-r+5);ctx.lineTo(cx+12,cy-r+5);ctx.closePath();ctx.fillStyle=theme.accent;ctx.fill();
}
async function animateWheelToIndex(segments, idx){
  const start=performance.now(), duration=1800;
  const step=(Math.PI*2)/segments.length;

  // 화면 위쪽의 포인터(-90도)가 결과 칸의 정확한 중앙을 가리키도록
  // 최종 회전각을 계산한다.
  const startAngle=Math.random()*Math.PI*2;
  const finalBase=-Math.PI/2-(idx+0.5)*step;
  const turns=6+Math.floor(Math.random()*3);
  const finalAngle=finalBase+turns*Math.PI*2;

  return new Promise(resolve=>{
    function frame(now){
      const p=Math.min(1,(now-start)/duration);
      const e=1-Math.pow(1-p,4);
      const angle=startAngle+(finalAngle-startAngle)*e;
      drawWheel(segments,angle,selectedChoice);
      if(p<1){
        requestAnimationFrame(frame);
      }else{
        // 마지막 프레임을 다시 그려 결과 칸과 포인터가 정확히 일치하게 한다.
        drawWheel(segments,finalAngle,selectedChoice);
        resolve();
      }
    }
    requestAnimationFrame(frame);
  });
}
function showResult(){
  show(result);
  const list=Object.values(roomData.players||{}).sort((a,b)=>(b.score||0)-(a.score||0));
  $("finalScores").innerHTML=list.map(p=>{
    const style=p.style||{safe:0,greed:0,chaos:0,revenge:0};
    const total=Object.values(style).reduce((a,b)=>a+b,0);
    const top=total?Object.entries(style).sort((a,b)=>b[1]-a[1])[0]:null;
    const styleNote=top&&top[1]>0?`<br><small>${STYLE_LABELS[top[0]]} 성향 ${Math.round(top[1]/total*100)}%</small>`:"";
    return `<div class="score"><span>${escapeHtml(p.nickname||"Player")}</span><b>${p.score||0}</b><small>Fate Debt ${p.debt||0}</small>${styleNote}</div>`;
  }).join("");
  const champion=list[0];
  if(champion){const winner=document.createElement("p");winner.className="fate-champion";winner.textContent=`🏆 이번 판 1위: ${champion.nickname||"Player"} · ${champion.score||0}점`;winner.style.cssText="font-weight:800;text-align:center;padding:10px";$("finalScores").prepend(winner);}
  $("globalLeaderboard").textContent="이 친선 게임 기록은 공개 리더보드에 등록되지 않습니다.";
}

function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
