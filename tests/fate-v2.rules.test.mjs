import {initializeTestEnvironment,assertSucceeds as yes,assertFails as no} from '@firebase/rules-unit-testing';
import {ref,set,get,serverTimestamp} from 'firebase/database';
import fs from 'node:fs';
const env=await initializeTestEnvironment({projectId:'demo-fate-uid',database:{host:'127.0.0.1',port:Number(process.env.FATE_EMULATOR_PORT||19149),rules:fs.readFileSync(process.env.FATE_FULL_RULES||'database.rules.json','utf8')}});
const H=env.authenticatedContext('host').database(),G=env.authenticatedContext('guest').database(),X=env.authenticatedContext('outsider').database(),U=env.unauthenticatedContext().database();const p='fateRoomsV2/1234';const h={uid:'host',name:'Host'},g={uid:'guest',name:'Guest'};let init={meta:{host:'host',status:'lobby',round:0,createdAt:serverTimestamp()},slots:{s0:h}};
try {
await no(set(ref(U,p),init));await yes(set(ref(H,p),init));await no(set(ref(X,p),init));
await yes(get(ref(G,p)));await no(set(ref(G,p+'/slots/s1'),{uid:'outsider',name:'Bad'}));await yes(set(ref(G,p+'/slots/s1'),g));await no(set(ref(G,p+'/slots/s2'),g));await no(set(ref(H,p+'/slots/s1'),{uid:'host',name:'Bad'}));await no(set(ref(H,p+'/slots/s5/score'),1));
let meta=(await get(ref(H,p+'/meta'))).val();let start={...meta,status:'playing',round:1};await no(set(ref(G,p+'/meta'),start));await yes(set(ref(H,p+'/meta'),start));await no(get(ref(X,p)));await yes(get(ref(G,p)));await no(set(ref(X,p+'/slots/s2'),{uid:'outsider',name:'Outside'}));
await no(set(ref(H,p+'/meta'),{...start,round:2}));await no(set(ref(G,p+'/choices/1/host'),'safe'));await no(set(ref(H,p+'/choices/2/host'),'safe'));await yes(set(ref(H,p+'/choices/1/host'),'safe'));await no(set(ref(H,p+'/choices/1/host'),'greed'));await no(set(ref(G,p+'/choices/1/guest'),'fake'));await yes(set(ref(G,p+'/choices/1/guest'),'chaos'));await no(set(ref(H,p+'/score'),100));await yes(set(ref(H,p+'/meta'),{...start,round:2}));
for(let n=2;n<=6;n++){await yes(set(ref(H,p+'/choices/'+n+'/host'),'safe'));await yes(set(ref(G,p+'/choices/'+n+'/guest'),'greed'));await yes(set(ref(H,p+'/meta'),{...start,round:Math.min(6,n+1),status:n===6?'result':'playing'}))}
await no(set(ref(H,p+'/choices/6/host'),'greed'));await no(set(ref(H,p),null));await no(set(ref(H,p+'/slots/s0'),null));await no(set(ref(H,'globalStats/choiceCounts/safe'),999));console.log('FATE live-candidate isolated permissions passed');
}finally{await env.cleanup()}
