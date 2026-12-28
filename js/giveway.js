/* 길 비켜 주기: 서 있는 병사가 지나가는 아군의 길목에 있으면 옆으로 살짝 비켰다가, 지나간 뒤 제자리로 돌아온다.
   - 비키는 병사: 같은 편, 싸우지도 걷지도 않는 보통 분대. 「진영 유지」·「굳게 버티기」 분대와 적을 상대하는 병사는 자리를 지킨다.
   - 지나가는 병사: 다른 분대에서 옮겨 가는 중인 병사, 직접 조종하는 장수(제 분대도 비켜 준다), 병기.
   - 비키지 않는 아군이 앞을 막으면 지나가는 쪽이 옆으로 돌아가고, 마주 오는 아군끼리는 서로 오른쪽으로 비켜 간다.
   battle.js의 updUnit(제자리로 돌아가는 걸음)과 collide(밀어내는 힘)가 여기를 쓴다. */
const GIVE={hold:.45,min:9};
const gwSize=o=>o.machine?o.size/48:o.mounted?1.55:1;
const gwKeeps=q=>!!(q.keepF||q.kf&&!q.kfOut);
function gwCanYield(o){const q=o.sq;return !o.machine&&!o.ship&&!o.target&&!o.anim&&!o.desert&&!(o.fallT>0)&&o.ctT!==B.time&&!q.routed&&q.tx==null&&q.order!=='retreat'&&!gwKeeps(q)&&!(q.confT>0);}
function gwPasser(u,h){if(u.dead||u.fled||u.ship||u.fallT>0||u.kbx||u.kby||u.gvT>B.time)return false;const q=u.sq,L=Math.hypot(u.ix||0,u.iy||0);
  if(L<GIVE.min*h)return false;return u.ctT===B.time||q.tx!=null||q.routed||q.order==='retreat'||u.desert||!!u.target||!!u.machine;}
// 비키는 병사가 설 곳: 제자리에서 옆으로 몸 하나만큼 (지나가는 병사에게 떠밀려 멀리 끌려가지 않는다)
function gwStep(u){const p=slotPos(u.sq,u);return {x:p.x+u.gvx*u.gvm,y:p.y+u.gvy*u.gvm};}
const gwPass=(u,o)=>u.gwT===B.time&&o.gvT>B.time||o.gwT===B.time&&u.gvT>B.time;
// 버티고 선 분대를 어느 쪽으로 돌까: 한 번 정하면 그 분대를 벗어날 때까지 바꾸지 않는다 (이쪽저쪽 오가며 비비지 않게)
function gwRound(u,q,ex,ey){const g=u.gwS;if(g&&g.q===q&&g.t>B.time){g.t=B.time+1.2;return g.s;}
  const c=squadCenter(q),sd=(c.y-u.y)*ex-(c.x-u.x)*ey,s=(Math.abs(sd)>6?sd>0:u.id%2)?-2:2;u.gwS={q,s,t:B.time+1.2};return s;}
function giveWay(h){
  if(B.sea||B.duel)return;
  const P=[];for(const u of B.units)if(gwPasser(u,h)){u.gwT=B.time;P.push(u);}
  for(const u of P){const L=Math.hypot(u.ix,u.iy),ex=u.ix/L,ey=u.iy/L,su=gwSize(u),mine=u.ctT===B.time||u.machine;let slide=0,near=1e9;
    forNear(u.x,u.y,UNIT_SPACE*(su+1.6)*2,o=>{if(o===u||o.side!==u.side||o.dead||o.fled||o.ship||o.sq===u.sq&&!mine)return;
      const dx=o.x-u.x,dy=o.y-u.y,al=dx*ex+dy*ey,sd=dy*ex-dx*ey,m=UNIT_SPACE*(su+gwSize(o));
      if(al<-m*.35||al>m*1.9||Math.abs(sd)>=m)return;
      if(gwCanYield(o)){// 이미 비키던 쪽이 있으면 그쪽으로 계속
        const old=o.gvT>B.time?Math.sign(o.gvx*-ey+o.gvy*ex):0,s=old||(Math.abs(sd)>1.5?Math.sign(sd):o.id%2?1:-1);
        o.gvT=B.time+GIVE.hold;o.gvx=-ey*s;o.gvy=ex*s;o.gvm=Math.max(m*1.1,20);return;}
      if(u.target||u.machine||u.ctT===B.time||al<=0||al>m*1.25||al>near)return;
      const oL=Math.hypot(o.ix||0,o.iy||0);
      if(o.gwT===B.time){if(oL>0&&(o.ix*ex+o.iy*ey)/oL<-.3){near=al;slide=1;}}// 마주 오는 아군: 서로 오른쪽으로
      else{near=al;slide=gwRound(u,o.sq,ex,ey);}});// 버티고 선 아군: 그 분대의 가까운 끝으로 돌아간다
    if(slide){const k=L*(Math.abs(slide)>1?1.1:.7)*Math.sign(slide);u.x+=-ey*k;u.y+=ex*k;}}
}
