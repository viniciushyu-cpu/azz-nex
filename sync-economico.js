/* Agenda consultas somente na aba ativa e espaça tentativas após falha. */
(function(root){
'use strict';
function createScheduler({refresh,isActive,now=Date.now,setTimer=setTimeout,clearTimer=clearTimeout,random=Math.random,interval=30000,minGap=10000,maxDelay=120000}){
 let timer=null,running=false,failures=0,lastStarted=-Infinity,enabled=false,generation=0;
 const clear=()=>{if(timer!==null)clearTimer(timer);timer=null;};
 const schedule=delay=>{clear();if(enabled&&isActive())timer=setTimer(()=>{timer=null;void run();},delay);};
 async function run(){
  clear();if(!enabled||!isActive()||running)return;
  const wait=minGap-(now()-lastStarted);if(wait>0){schedule(wait);return;}
  running=true;lastStarted=now();const ticket=generation;
  try{await refresh();failures=0;}catch{failures=Math.min(failures+1,3);}
  finally{running=false;if(ticket===generation)schedule(Math.min(maxDelay,interval*2**failures)+Math.floor(random()*2000));}
 }
 return {start(){enabled=true;generation++;schedule(interval+Math.floor(random()*2000));},pause(){enabled=false;generation++;clear();},resume(){enabled=true;if(!running)void run();else schedule(interval);},stop(){enabled=false;generation++;clear();},state:()=>({running,failures,timerScheduled:timer!==null})};
}
root.AzzSync={createScheduler};
})(globalThis);
