const FATE_BREAK_THRESHOLD=6;
function getEscalation(me,choice){
  const streak=me?.streak;
  const count=(streak && streak.choice===choice) ? (streak.count||0) : 0;
  // 3연속부터 단계적으로 강화, 최대 2.0배까지
  const level=Math.max(0,Math.min(4,count-2));
  const mult=1+level*0.25;
  return {mult,count};
}

export function makeSegments(data,playerId,selectedChoice){
  const me=data?.players?.[playerId];
  const choice=me?.choice||selectedChoice||"safe";
  const debt=me?.debt||0;
  const {mult}=getEscalation(me,choice);
  const leaderMult=1;
  const scale=n=>Math.round(n*mult*leaderMult);

  let segs;

  // 선택한 운명마다 Wheel 자체가 완전히 달라진다.
  // 기본 범위: 안전 +10~-10 / 탐욕 +50~-50 / 복수 +10~-10 + 상대 스틸 ±20 / 혼돈 +30~-30 + 체인지
  // 같은 운명을 반복 선택할수록(streak) 위 숫자가 점점 극단적으로 벌어진다.
  if(choice==="safe"){
    segs=[
      {name:"+"+scale(10),text:"안전한 운명! "+scale(10)+"점을 얻는다.",score:scale(10),debt:0},
      {name:"+"+scale(7),text:"안전한 운명. "+scale(7)+"점을 얻는다.",score:scale(7),debt:0},
      {name:"+"+scale(4),text:"안전한 운명. "+scale(4)+"점을 얻는다.",score:scale(4),debt:0},
      {name:"+"+scale(1),text:"안전하게 "+scale(1)+"점을 얻는다.",score:scale(1),debt:0},
      {name:"0",text:"아무 일도 일어나지 않는다.",score:0,debt:0},
      {name:"-"+scale(1),text:"조금 흔들린다. "+scale(1)+"점을 잃는다.",score:-scale(1),debt:0},
      {name:"-"+scale(4),text:scale(4)+"점을 잃는다.",score:-scale(4),debt:0},
      {name:"-"+scale(7),text:scale(7)+"점을 잃는다.",score:-scale(7),debt:0},
      {name:"-"+scale(10),text:"안전한 운명의 최저 결과! "+scale(10)+"점을 잃는다.",score:-scale(10),debt:0}
    ];
  }else if(choice==="greed"){
    segs=[
      {name:"+"+scale(50),text:"대박! "+scale(50)+"점을 얻는다.",score:scale(50),debt:2},
      {name:"+"+scale(35),text:"탐욕의 큰 보상! "+scale(35)+"점을 얻는다.",score:scale(35),debt:2},
      {name:"+"+scale(20),text:scale(20)+"점을 얻는다.",score:scale(20),debt:1},
      {name:"+"+scale(10),text:scale(10)+"점을 얻는다.",score:scale(10),debt:1},
      {name:"0",text:"아무것도 얻지 못했다.",score:0,debt:1},
      {name:"-"+scale(10),text:"탐욕의 대가로 "+scale(10)+"점을 잃는다.",score:-scale(10),debt:1},
      {name:"-"+scale(20),text:scale(20)+"점을 잃는다.",score:-scale(20),debt:1},
      {name:"-"+scale(35),text:"큰 위험! "+scale(35)+"점을 잃는다.",score:-scale(35),debt:2},
      {name:"-"+scale(50),text:"탐욕의 최악의 결과! "+scale(50)+"점을 잃는다.",score:-scale(50),debt:3}
    ];
  }else if(choice==="revenge"){
    segs=[
      {name:"+"+scale(10),text:"복수 성공! "+scale(10)+"점을 얻는다.",score:scale(10),debt:0},
      {name:"+"+scale(7),text:"복수의 보상으로 "+scale(7)+"점을 얻는다.",score:scale(7),debt:0},
      {name:"+"+scale(4),text:scale(4)+"점을 얻는다.",score:scale(4),debt:0},
      {name:"+"+scale(1),text:scale(1)+"점을 얻는다.",score:scale(1),debt:0},
      {name:"0",text:"복수에 실패했다. 변화가 없다.",score:0,debt:0},
      {name:"-"+scale(1),text:"오히려 "+scale(1)+"점을 잃는다.",score:-scale(1),debt:0},
      {name:"-"+scale(4),text:scale(4)+"점을 잃는다.",score:-scale(4),debt:0},
      {name:"-"+scale(7),text:scale(7)+"점을 잃는다.",score:-scale(7),debt:0},
      {name:"-"+scale(10),text:"복수 실패! "+scale(10)+"점을 잃는다.",score:-scale(10),debt:0},
      {name:"STEAL ±"+scale(20),text:"상대 한 명의 점수를 최대 "+scale(20)+"점 범위에서 빼앗거나 넘겨받는다.",type:"steal",debt:1}
    ];
  }else{
    // chaos
    segs=[
      {name:"+"+scale(30),text:"혼돈의 대박! "+scale(30)+"점을 얻는다.",score:scale(30),debt:2},
      {name:"+"+scale(20),text:scale(20)+"점을 얻는다.",score:scale(20),debt:1},
      {name:"+"+scale(10),text:scale(10)+"점을 얻는다.",score:scale(10),debt:1},
      {name:"0",text:"혼돈 속에서 아무 변화도 없다.",score:0,debt:1},
      {name:"-"+scale(10),text:scale(10)+"점을 잃는다.",score:-scale(10),debt:1},
      {name:"-"+scale(20),text:scale(20)+"점을 잃는다.",score:-scale(20),debt:1},
      {name:"-"+scale(30),text:"혼돈의 최악의 결과! "+scale(30)+"점을 잃는다.",score:-scale(30),debt:2},
      {name:"CHANGE",text:"상대 한 명과 현재 점수를 서로 교체한다.",type:"change",debt:2}
    ];
  }

  // FATE BREAK: 운명의 빚이 임계치를 넘으면 특수 결과 칸이 Wheel에 추가된다.
  if(debt>=FATE_BREAK_THRESHOLD){
    segs=segs.concat([
      {name:"FATE BREAK -"+scale(40),text:"⚠️ FATE BREAK! 쌓인 운명의 빚이 폭발한다. "+scale(40)+"점을 잃는다.",score:-scale(40),debt:-3,type:"break"},
      {name:"STEAL BACK",text:"⚠️ FATE BREAK! 상대에게서 점수를 강제로 되찾아온다.",type:"stealback",debt:-2},
      {name:"DOUBLE LOSS",text:"⚠️ FATE BREAK! 이번 라운드 손실이 두 배가 된다.",type:"doubleloss",debt:-2}
    ]);
  }

  return segs;
}

function resolveOutcome(o,choice,roomData,playerId,rng){
  let score=o.score||0;
  let debt=o.debt||0;
  let special=o.type||"";

  if(special==="steal"){
    const opponents=Object.entries(roomData.players||{}).filter(([id])=>id!==playerId);
    if(!opponents.length){
      return {score:0,debt,special:"none",message:"상대가 없어 스틸 효과가 취소되었어."};
    }
    const [targetId,target]=opponents[Math.floor(rng()*opponents.length)];
    let amount=Math.floor(rng()*41)-20; // -20 ~ +20
    const available=Math.max(0,target.score||0);
    if(amount>available) amount=available;
    // +면 상대에게서 빼앗아 내 점수로, -면 내가 상대에게 넘긴다.
    return {
      score:amount,
      debt,
      special:"steal",
      targetId,
      targetName:target.nickname||"상대",
      transfer:amount,
      message:amount>0
        ? `${target.nickname||"상대"}에게서 ${amount}점을 스틸했어!`
        : amount<0
          ? `${target.nickname||"상대"}에게 ${Math.abs(amount)}점을 빼앗겼어!`
          : `${target.nickname||"상대"}와 점수 이동이 없었어.`
    };
  }

  if(special==="change"){
    const opponents=Object.entries(roomData.players||{}).filter(([id])=>id!==playerId);
    if(!opponents.length){
      return {score:0,debt,special:"none",message:"상대가 없어 체인지 효과가 취소되었어."};
    }
    const [targetId,target]=opponents[Math.floor(rng()*opponents.length)];
    return {
      score:0,
      debt,
      special:"change",
      targetId,
      targetName:target.nickname||"상대",
      swapScore:target.score||0,
      message:`${target.nickname||"상대"}와 점수를 체인지!`
    };
  }

  if(special==="stealback"){
    const opponents=Object.entries(roomData.players||{}).filter(([id])=>id!==playerId);
    if(!opponents.length){
      return {score:0,debt,special:"none",message:"상대가 없어 STEAL BACK 효과가 취소되었어."};
    }
    // 점수가 가장 높은 상대에게서 되찾아온다.
    const [targetId,target]=opponents.sort((a,b)=>(b[1].score||0)-(a[1].score||0))[0];
    return {score:0,debt,special:"stealback",targetId,targetName:target.nickname||"상대",amount:15};
  }

  if(special==="doubleloss"){
    // 이번 라운드 성향(style)에서 가장 많이 선택한 운명 기준으로 손실 폭을 재계산해 2배로 적용.
    const base={safe:10,greed:50,chaos:30,revenge:10}[choice]||10;
    return {score:-base*2,debt,special:"doubleloss",message:`DOUBLE LOSS! ${base*2}점을 잃는다.`};
  }

  if(special==="break"){
    return {score,debt,special:"break",message:`FATE BREAK! ${Math.abs(score)}점을 잃는다.`};
  }

  return {score,debt,special:"score"};
}


export const CHOICES=['safe','greed','chaos','revenge'];
export function newPlayer(nickname){return {nickname,score:0,debt:0,choice:"",spun:false,style:{safe:0,greed:0,chaos:0,revenge:0},streak:{choice:"",count:0}}}
function seeded(key){let n=2166136261;for(const c of key)n=Math.imul(n^c.charCodeAt(0),16777619);return ()=>{n=(Math.imul(n,1664525)+1013904223)|0;return (n>>>0)/4294967296}}
function apply(players,uid,choice,rng){
 const me=players[uid];const segments=makeSegments({players},uid,choice),index=Math.floor(rng()*segments.length),outcome=segments[index],change=resolveOutcome(outcome,choice,{players},uid,rng);
 const target=players[change.targetId];
 if(change.special==="steal"&&target){const n=change.transfer>0?Math.min(change.transfer,target.score):-Math.min(-change.transfer,me.score);me.score+=n;target.score-=n;}
 else if(change.special==="stealback"&&target){const n=Math.min(change.amount,target.score);me.score+=n;target.score-=n;}
 else if(change.special==="change"&&target){[me.score,target.score]=[target.score,me.score]}
 else me.score=Math.max(0,me.score+change.score);
 me.debt=Math.max(0,me.debt+change.debt);me.style[choice]++;me.streak={choice,count:me.streak.choice===choice?me.streak.count+1:1};me.lastOutcome={name:outcome.name,text:outcome.text,index,segments,choice};
}
export function deriveRoom(raw){
 const players={};const ordered=Object.entries(raw.slots||{}).sort(([a],[b])=>a.localeCompare(b));
 for(const [,p] of ordered)players[p.uid]=newPlayer(p.name);
 for(let n=1;n<=raw.meta.round;n++){
 const intents=raw.choices?.[n]||{},all=ordered.every(([,p])=>CHOICES.includes(intents[p.uid]));
 if(all){for(const [,p] of ordered)apply(players,p.uid,intents[p.uid],seeded(raw.meta.host+"|"+raw.meta.createdAt+"|"+n+"|"+p.uid));}
 if(n===raw.meta.round){for(const [,p] of ordered){players[p.uid].choice=intents[p.uid]||"";players[p.uid].spun=!!intents[p.uid]}}
 }
 return {meta:raw.meta,players};
}
