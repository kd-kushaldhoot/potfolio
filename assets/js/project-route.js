(() => {
 'use strict';

 const layout = document.getElementById('feature-review-layout');
 const lane = document.getElementById('feature-sequence');
 const layer = document.getElementById('project-route-layer');
 const rail = document.getElementById('project-progress-rail');
 const current = document.getElementById('rail-current');
 if (!layout || !lane || !layer || !rail || !current) return;

 const projects = [...lane.querySelectorAll('.feature')].map(element => ({
   element,
   label: element.querySelector('.project-text .eyebrow'),
   text: element.querySelector('.project-text'),
   shot: element.querySelector('.shot'),
 }));
 const stops = [...layer.querySelectorAll('.route-stations a')];
 const svg = layer.querySelector('svg');
 const bed = svg.querySelector('.route-bed');
 const ink = svg.querySelector('.route-ink');
 const vehicle = svg.querySelector('.route-vehicle');
 const quiet = matchMedia('(prefers-reduced-motion: reduce)');
 const stacked = matchMedia('(max-width: 39rem)');
 const compact = matchMedia('(max-width: 47rem)');
 const ns = 'http://www.w3.org/2000/svg';

 let points = [], samples = [], length = 0, laneTop = 0, probe = 0, routeEnd = 0;
 let active = -1, frame = 0, measurement = 0, dirty = true, nearby = false;
 let shown = null, lastFrame = 0, lastInk = -Infinity, lastTrain = -Infinity;
 let lastDustPaint = 0, lastPuff = 0, previous = null, cursor = 0;
 const dust = document.createElementNS(ns, 'g');
 dust.setAttribute('class', 'route-dust');
 svg.insertBefore(dust, vehicle);
 const motes = Array.from({length:12}, (_,i) => {
   const el = document.createElementNS(ns, 'circle');
   el.setAttribute('fill', ['#885335','#ab784e','#c19a70'][i % 3]);
   el.setAttribute('opacity', '0');
   dust.append(el);
   return {el, life:0};
 });
 const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));

 // Sample the geometry only when the layout changes. Scrolling never asks SVG or layout for geometry.
 function shape() {
   const area = lane.getBoundingClientRect();
   const pad = parseFloat(getComputedStyle(lane).paddingLeft);
   const onPhone = stacked.matches;
   laneTop = area.top + scrollY;
   probe = innerHeight * .42;
   points = projects.map(({element,label,text,shot}, i) => {
     const box = element.getBoundingClientRect();
     const eyebrow = label.getBoundingClientRect();
     const copy = text.getBoundingClientRect();
     const media = shot.getBoundingClientRect();
     const right = i % 2 === 0;
     const x = onPhone ? (right ? area.width-pad/2 : pad/2)
       : (right ? (media.right+copy.left)/2 : (copy.right+media.left)/2)-area.left;
     return {x, y:eyebrow.top+eyebrow.height/2-area.top, top:box.top-area.top, bottom:box.bottom-area.top};
   });
   routeEnd = Math.max(points.at(-1).y, area.height-4);
   const first = points[0];
   samples = [{x:first.x,y:Math.max(2,first.y-40),d:0}];
   let path = 'M '+first.x+' '+samples[0].y;
   function sample(x,y) {
     const p = samples.at(-1);
     const distance = Math.hypot(x-p.x,y-p.y);
     if(distance>.0001)samples.push({x,y,d:p.d+distance});
   }
   function line(x,y) {
     path+=' L '+x+' '+y;
     sample(x,y);
   }
   function curve(x1,y1,x2,y2,x,y) {
     const p=samples.at(-1);
     path+=' C '+x1+' '+y1+' '+x2+' '+y2+' '+x+' '+y;
     for(let step=1;step<=24;step++){
       const t=step/24,u=1-t;
       sample(u*u*u*p.x+3*u*u*t*x1+3*u*t*t*x2+t*t*t*x,
              u*u*u*p.y+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y);
     }
   }
   line(first.x,first.y);
   for(let i=1;i<points.length;i++){
     const prev=points[i-1], next=points[i];
     const lo=prev.bottom+3, hi=next.top-3, mid=(lo+hi)/2;
     const dir=Math.sign(next.x-prev.x), radius=Math.min(57,(hi-lo)*.48);
     const spread=Math.min(148,Math.abs(next.x-prev.x)*.25);
     const enter=prev.x+dir*spread, leave=next.x-dir*spread;
     line(prev.x,lo);
     curve(prev.x,lo+radius,enter-dir*spread*.58,mid,enter,mid);
     line(leave,mid);
     curve(leave+dir*spread*.58,mid,next.x,hi-radius,next.x,hi);
     line(next.x,next.y);
   }
   line(points.at(-1).x,routeEnd);
   const before=length;
   length=samples.at(-1).d;
   if(shown!==null&&before>0)shown=shown*length/before;
   svg.setAttribute('viewBox','0 0 '+area.width+' '+area.height);
   bed.setAttribute('d',path);
   ink.setAttribute('d',path);
   ink.setAttribute('pathLength','1');
   ink.style.strokeDasharray='1 1';
   stops.forEach((stop,i)=>{stop.style.left=points[i].x+'px';stop.style.top=points[i].y+'px';});
   dirty=false;
   lastTrain=lastInk=-Infinity;
 }

 function around(key,value){
   let a=0,b=samples.length-1;
   while(b-a>1){const mid=(a+b)>>1;if(samples[mid][key]<value)a=mid;else b=mid;}
   const low=samples[a],high=samples[b];
   return [low,high,clamp((value-low[key])/(high[key]-low[key]||1),0,1)];
 }
 function distanceAt(y){
   const [a,b,t]=around('y',y);
   return a.d+(b.d-a.d)*t;
 }
 function positionAt(distance){
   const [a,b,t]=around('d',distance);
   return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
 }

 function clearDust(){
   for(const p of motes){if(p.life){p.life=0;p.el.setAttribute('opacity','0');}}
   previous=null;
 }
 function drift(now,pos,along){
   if(quiet.matches){clearDust();return false;}
   if(previous!==null&&Math.abs(along-previous)>.5&&now-lastPuff>68){
     const p=motes[cursor++%motes.length];
     const back=positionAt(clamp(along-Math.sign(along-previous)*10,0,length));
     p.x=back.x+(Math.random()-.5)*3;
     p.y=back.y+4;
     p.dx=(back.x-pos.x)*.95+(Math.random()-.5)*7;
     p.dy=(back.y-pos.y)*.35-3-Math.random()*9;
     p.el.setAttribute('r',String(1+Math.random()*1.4));
     p.life=360+Math.random()*210;
     p.born=now;
     lastPuff=now;
   }
   previous=along;
   let live=false;
   const paintDust=now-lastDustPaint>=30;
   if(paintDust)lastDustPaint=now;
   for(const p of motes){
     if(!p.life)continue;
     const t=(now-p.born)/p.life;
     if(t>=1){p.life=0;p.el.setAttribute('opacity','0');continue;}
     live=true;
     if(paintDust){
       p.el.setAttribute('cx',String(p.x+p.dx*t));
       p.el.setAttribute('cy',String(p.y+p.dy*t));
       p.el.setAttribute('opacity',String(.57*(1-t)*(1-t)));
     }
   }
   return live;
 }

 function paint(now){
   frame=0;
   if(!nearby||document.hidden||dirty)return;
   const target=scrollY+probe-laneTop;
   let next=0;
   for(let i=1;i<points.length;i++)if(target>=points[i].y)next=i;
   if(next!==active){
     if(active>=0)stops[active].removeAttribute('aria-current');
     active=next;
     current.textContent=String(active+1).padStart(2,'0');
     stops[active].setAttribute('aria-current','location');
   }
   const desired=target>=routeEnd?length:distanceAt(Math.max(points[0].y,quiet.matches?points[active].y:target));
   if(shown===null||quiet.matches||!lastFrame)shown=desired;
   if(Math.abs(desired-shown)>1200)shown=desired-Math.sign(desired-shown)*350;
   const elapsed=clamp(now-lastFrame,0,45);
   lastFrame=now;
   const before=positionAt(Math.max(0,shown-12)), after=positionAt(Math.min(length,shown+12));
   const maxStep=elapsed*(Math.abs(after.x-before.x)>6?.55:1.5);
   const delta=desired-shown;
   if(Math.abs(delta)>1.2)shown+=Math.sign(delta)*Math.min(Math.abs(delta)*(1-Math.exp(-elapsed/160)),maxStep);
   else shown=desired;
   const pos=positionAt(shown);
   const side=Math.abs(after.x-before.x)>1?Math.sign(after.x-before.x):active%2?-1:1;
   if(Math.abs(shown-lastTrain)>=.35){
     vehicle.setAttribute('transform','translate('+pos.x.toFixed(2)+' '+pos.y.toFixed(2)+') scale('+side+' 1)');
     lastTrain=shown;
   }
   if(Math.abs(shown-lastInk)>=1.5||(shown===desired&&lastInk!==shown)){
     const fraction=length?shown/length:0;
     ink.style.strokeDashoffset=(1-fraction).toFixed(5);
     if(compact.matches)rail.style.setProperty('--work-progress',fraction.toFixed(5));
     lastInk=shown;
   }
   const fading=drift(now,pos,shown);
   if(shown!==desired||fading)schedule();
 }
 function schedule(reflow=false){
   if(reflow){
     dirty=true;
     if(nearby&&!document.hidden){
       if(measurement)clearTimeout(measurement);
       // Coalesce font, image, and viewport layout changes before taking fresh measurements.
       measurement=setTimeout(()=>{
         measurement=0;
         requestAnimationFrame(()=>{
           if(!nearby||document.hidden||!dirty)return;
           shape();
           schedule();
         });
       },85);
     }
     return;
   }
   if(nearby&&!document.hidden&&!frame&&!dirty)frame=requestAnimationFrame(paint);
 }

 layer.hidden=false;
 const geometry = new ResizeObserver(()=>schedule(true));
 geometry.observe(lane);
 const hero = document.querySelector('.hero');
 if(hero)geometry.observe(hero);
 addEventListener('resize',()=>schedule(true));
 addEventListener('scroll',()=>schedule(),{passive:true});
 quiet.addEventListener('change',()=>schedule());
 document.fonts?.ready.then(()=>schedule(true));
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){clearDust();shown=null;lastFrame=0;}
   else schedule(true);
 });
 if('IntersectionObserver' in window){
   new IntersectionObserver(([entry])=>{
     nearby=entry.isIntersecting;
     if(nearby){shown=null;lastFrame=0;schedule(true);}
     else{if(frame)cancelAnimationFrame(frame);if(measurement)clearTimeout(measurement);frame=measurement=0;clearDust();}
   },{rootMargin:'64px 0px'}).observe(lane);
 } else {nearby=true;schedule(true);}
})();
