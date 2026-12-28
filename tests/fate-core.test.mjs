import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deriveRoom,makeSegments} from '../assets/fate-core.mjs';
const base={meta:{host:'h',status:'playing',round:1,createdAt:123},slots:{s0:{uid:'h',name:'Host'},s1:{uid:'g',name:'Guest'}}};
test('partial submissions do not change scores, complete rounds derive identically on either client',()=>{const partial=deriveRoom({...base,choices:{1:{h:'greed'}}});assert.equal(partial.players.h.score,0);assert.equal(partial.players.h.spun,true);assert.equal(partial.players.g.spun,false);
const a=deriveRoom({...base,choices:{1:{h:'greed',g:'chaos'}}}),b=deriveRoom({...base,slots:{s1:base.slots.s1,s0:base.slots.s0},choices:{1:{g:'chaos',h:'greed'}}});assert.deepEqual(a,b);assert.equal(a.players.h.style.greed,1);assert.equal(a.players.g.style.chaos,1)});
test('six complete rounds, nonnegative local derived scores and no stored score trust',()=>{let choices={};for(let n=1;n<=6;n++)choices[n]={h:'revenge',g:'chaos'};const d=deriveRoom({...base,meta:{...base.meta,round:6},choices,players:{h:{score:999999}}});for(const p of Object.values(d.players)){assert.ok(p.score>=0&&p.score<999999);assert.equal(p.streak.count,6);assert.ok(p.lastOutcome)};assert.ok(makeSegments(d,'g','chaos').length>0)});
test('actual client offline entry: select, spin, advance and six-round result', async()=>{
 const vm=await import('node:vm'),fs=await import('node:fs');
 const nodes=new Map();
 const stub={beginPath(){},clearRect(){},moveTo(){},arc(){},closePath(){},stroke(){},fill(){},save(){},translate(){},rotate(){},fillText(){},restore(){},lineTo(){}};
 const elem=()=>({value:'Tester',textContent:'',innerHTML:'',disabled:false,style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},getContext:()=>stub,prepend(){},querySelector:()=>null});
 const $=id=>{if(!nodes.has(id))nodes.set(id,elem());return nodes.get(id)};
 const buttons=['safe','greed','chaos','revenge'].map(c=>({...elem(),dataset:{choice:c}}));
 const document={getElementById:$,querySelectorAll:()=>buttons,createElement:elem};
 let source=fs.readFileSync(new URL('../assets/app.js',import.meta.url),'utf8').split('\n').filter(l=>!l.startsWith('import ')).join('\n');
 const c=vm.createContext({initializeApp:()=>({}),getDatabase:()=>({}),getAuth:()=>({}),document,console,deriveRoom,makeSegments,alert:(s)=>{throw Error(s)}});
 vm.runInContext(source,c);
 $('practiceBtn').onclick();
 await $('startBtn').onclick();
 for(let i=1;i<=6;i++){buttons[1].onclick();await $('spinBtn').onclick();assert.match($('spinStatus').textContent,/모두의 결과/);await $('nextBtn').onclick();}
 assert.match($('finalScores').innerHTML,/Tester/);
});
