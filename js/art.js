// 웨이브 온 — 셀 셰이딩 그림 함수 (캐릭터·몬스터는 원점 기준, 크기 s 배율)
let seed=31;export function rnd(){seed=(seed*16807)%2147483647;return (seed-1)/2147483646}
export function dk(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;return `rgb(${r*f|0},${g*f|0},${b*f|0})`}
// simpler, reliable cel: base, then shadow via clip + offset inverse
export function cel2(c,build,base,shade,hl,ox=6,oy=7){
  c.save();build(c);c.fillStyle=base;c.fill();c.restore();
  c.save();build(c);c.clip();
  // shadow = base area minus area shifted up-left
  c.fillStyle=shade||dk(base,.66);c.fillRect(-3000,-3000,6000,6000);
  c.translate(-ox,-oy);build(c);c.fillStyle=base;c.fill();c.restore();
  if(hl){c.save();build(c);c.clip();c.strokeStyle=hl;c.lineWidth=2.5;c.translate(2,2);build(c);c.stroke();c.restore()}
  c.save();build(c);c.lineWidth=1.6;c.strokeStyle=dk(base,.4);c.lineJoin='round';c.stroke();c.restore()}
export const E=(x,y,rx,ry,r=0)=>c=>{c.beginPath();c.ellipse(x,y,rx,ry,r,0,Math.PI*2)};
export const PG=pts=>c=>{c.beginPath();c.moveTo(...pts[0]);pts.slice(1).forEach(p=>c.lineTo(...p));c.closePath()};
export function glow(c,x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
export function shadow(c,x,y,rx,ry,a=.3){c.fillStyle=`rgba(30,36,24,${a})`;c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill()}
export function furTuft(c,x,y,len,ang,base){const tip=dk(base,1.12).replace('rgb','rgb');c.save();c.translate(x,y);c.rotate(ang);
  c.beginPath();c.moveTo(-len*.22,0);c.quadraticCurveTo(-len*.18,-len*.6,0,-len);c.quadraticCurveTo(len*.18,-len*.6,len*.22,0);c.closePath();c.fillStyle=base;c.fill();
  c.lineWidth=1.2;c.strokeStyle=dk(base,.55);c.stroke();c.beginPath();c.moveTo(0,-len*.25);c.quadraticCurveTo(len*.05,-len*.6,0,-len*.92);c.strokeStyle='rgba(255,255,240,.55)';c.lineWidth=1.4;c.stroke();c.restore()}

// ---------- characters ----------
export function bat(c,x,y,s){c.save();c.translate(x,y);c.scale(s,s);shadow(c,4,62,34,7);
 for(const d of[-1,1]){cel2(c,PG([[d*12,-6],[d*34,-34],[d*64,-36],[d*56,-22],[d*66,-12],[d*50,-6],[d*56,8],[d*40,4],[d*34,14],[d*22,6],[d*12,10]]),'#5a4a6a','#3e3250',null,d*3,6);
  c.strokeStyle='#2e2440';c.lineWidth=1.2;c.beginPath();c.moveTo(d*14,-4);c.lineTo(d*60,-34);c.moveTo(d*18,0);c.lineTo(d*62,-12);c.stroke()}
 cel2(c,PG([[-14,-14],[-13,-36],[-3,-20]]),'#7a6a8a');cel2(c,PG([[14,-14],[13,-36],[3,-20]]),'#7a6a8a');
 cel2(c,E(0,0,22,23),'#8a7a9a','#5e4e72','rgba(255,250,240,.6)');
 for(const d of[-1,1]){glow(c,d*8,-3,12,'rgba(255,110,70,.5)');c.fillStyle='#ff7a4a';c.beginPath();c.ellipse(d*8,-3,4,3,0,0,7);c.fill();c.fillStyle='#fff4d0';c.beginPath();c.arc(d*7,-4,1.2,0,7);c.fill()}
 c.fillStyle='#2a1e30';c.beginPath();c.ellipse(0,9,6,3.5,0,0,Math.PI);c.fill();c.fillStyle='#f4efe0';c.beginPath();c.moveTo(-4,9);c.lineTo(-3,15);c.lineTo(-2,9);c.moveTo(2,9);c.lineTo(3,15);c.lineTo(4,9);c.fill();
 c.restore()}
export function yeti(c,x,y,s){c.save();c.translate(x,y);c.scale(s,s);shadow(c,8,66,50,10);
 cel2(c,E(-16,58,15,8),'#5e5a52');cel2(c,E(16,58,15,8),'#5e5a52');
 for(const d of[-1,1]){cel2(c,E(d*44,10,16,30),'#d8cfb0','#a89e80');cel2(c,E(d*46,40,13,10),'#4e5866')}
 cel2(c,E(0,10,40,46),'#ddd4b4','#aaa082');
 for(let i=0;i<18;i++){const a=-Math.PI*.9+i*.11;furTuft(c,Math.cos(a)*30,-6+Math.sin(a)*26,18+rnd()*8,a+Math.PI/2,'#e8dfba')}
 for(let i=0;i<10;i++)furTuft(c,-24+i*5.5,40,12,Math.PI+(rnd()-.5)*.5,'#cfc5a2');
 cel2(c,E(0,-18,20,17),'#5a6878','#3e4a58');
 for(const d of[-1,1]){c.save();c.lineCap='round';c.strokeStyle='#3e3020';c.lineWidth=11;c.beginPath();c.moveTo(d*12,-30);c.bezierCurveTo(d*38,-58,d*58,-34,d*40,-18);c.stroke();c.strokeStyle='#a8865a';c.lineWidth=7;c.stroke();c.strokeStyle='rgba(255,240,200,.5)';c.lineWidth=2;c.stroke();c.restore()}
 for(const d of[-1,1]){glow(c,d*8,-22,10,'rgba(255,110,70,.55)');c.fillStyle='#ff7a4a';c.beginPath();c.ellipse(d*8,-22,3.8,2.8,0,0,7);c.fill()}
 c.fillStyle='#1e1a18';c.beginPath();c.moveTo(-10,-9);c.quadraticCurveTo(0,-2,10,-9);c.quadraticCurveTo(0,-5,-10,-9);c.fill();
 c.restore()}
export function centaur(c,x,y,s){c.save();c.translate(x,y);c.scale(s,s);shadow(c,6,64,62,12,.35);
 // legs
 for(const [lx,f] of [[-40,.8],[-28,1],[26,.8],[40,1]]){cel2(c,PG([[lx-6,22],[lx+6,22],[lx+5,56],[lx-5,56]]),f===1?'#8a8478':'#6e695e');cel2(c,PG([[lx-7,54],[lx+7,54],[lx+8,62],[lx-8,62]]),'#3a3630')}
 // horse body (dappled gray)
 cel2(c,E(0,14,52,22),'#9a958a','#6e695e','rgba(255,250,235,.5)');
 c.fillStyle='rgba(255,255,245,.35)';for(let i=0;i<14;i++){c.beginPath();c.ellipse(-36+rnd()*70,6+rnd()*18,3+rnd()*3,2,0,0,7);c.fill()}
 // tail
 for(let i=0;i<6;i++)furTuft(c,50,8+i*2,26,Math.PI*.62+i*.08,'#3a3630');
 // barding cloth
 cel2(c,PG([[-30,-2],[22,-2],[28,26],[14,22],[6,30],[-6,22],[-18,30],[-30,22]]),'#6a3a2e','#4a261e');
 c.strokeStyle='#c9a64a';c.lineWidth=2;c.beginPath();c.moveTo(-30,4);c.lineTo(24,4);c.stroke();
 // human torso
 cel2(c,PG([[-46,-6],[-30,-6],[-28,-44],[-46,-44]]),'#7a7e86','#555860','rgba(255,255,255,.5)');
 cel2(c,PG([[-52,-46],[-24,-46],[-28,-38],[-48,-38]]),'#c9a64a','#8a6e2a');
 for(let i=0;i<4;i++){c.fillStyle='#e8d49a';c.beginPath();c.arc(-48+i*7,-42,1.4,0,7);c.fill()}
 // cape
 cel2(c,PG([[-30,-44],[-18,-40],[-10,-6],[-26,-8]]),'#8a3a2a','#5e2418');
 // arm + bow
 c.lineCap='round';c.strokeStyle='#4a3a2a';c.lineWidth=7;c.beginPath();c.moveTo(-44,-34);c.lineTo(-66,-30);c.stroke();c.strokeStyle='#b08a6a';c.lineWidth=5;c.stroke();
 c.strokeStyle='#3e2e1e';c.lineWidth=4;c.beginPath();c.moveTo(-64,-62);c.quadraticCurveTo(-82,-30,-64,2);c.stroke();c.strokeStyle='#8a6a3a';c.lineWidth=2.4;c.stroke();
 c.strokeStyle='rgba(240,235,220,.9)';c.lineWidth=1;c.beginPath();c.moveTo(-64,-62);c.lineTo(-50,-30);c.lineTo(-64,2);c.stroke();
 c.strokeStyle='#5a4a3a';c.lineWidth=1.8;c.beginPath();c.moveTo(-50,-30);c.lineTo(-86,-31);c.stroke();c.fillStyle='#c9c9c0';c.beginPath();c.moveTo(-86,-31);c.lineTo(-80,-34);c.lineTo(-80,-28);c.fill();
 // head: crested helm, no mane
 cel2(c,E(-38,-56,10,11),'#7a7e86','#555860','rgba(255,255,255,.6)');
 c.fillStyle='#1a1a1e';c.fillRect(-46,-57,14,3);
 glow(c,-42,-56,8,'rgba(255,110,70,.6)');c.fillStyle='#ff7a4a';c.fillRect(-45,-57,3,2);c.fillRect(-38,-57,3,2);
 for(let i=0;i<7;i++)furTuft(c,-44+i*2.5,-66+Math.abs(i-3)*.6,12+(3-Math.abs(i-3))*2,-.9+i*.3,'#b0402a');
 c.restore()}
export function hero(c,x,y,s){c.save();c.translate(x,y);c.scale(s,s);shadow(c,4,24,18,6,.35);
 cel2(c,PG([[-15,-4],[15,-4],[19,22],[0,26],[-19,22]]),'#5e6a44','#3e4a2c'); // olive cloak (back view)
 cel2(c,E(-6,20,5,6),'#4a3a2a');cel2(c,E(6,20,5,6),'#4a3a2a');
 cel2(c,PG([[-12,-6],[12,-6],[10,2],[-10,2]]),'#b8452e','#8a2e1e'); // scarf
 cel2(c,E(0,-14,11,11),'#7a5a3a','#5a3e26','rgba(255,240,210,.5)'); // hair back of head
 c.restore()}


export function zombie(c,x,y,s){c.save();c.translate(x,y);c.scale(s,s);shadow(c,6,62,32,8);
 cel2(c,PG([[-14,28],[-4,28],[-6,56],[-16,56]]),'#4e5446');cel2(c,PG([[4,28],[14,28],[16,56],[6,56]]),'#4e5446');
 cel2(c,E(-11,58,8,4),'#3a3630');cel2(c,E(11,58,8,4),'#3a3630');
 for(const d of[-1,1]){c.save();c.lineCap='round';c.strokeStyle='#4a5a40';c.lineWidth=12;c.beginPath();c.moveTo(d*18,-4);c.lineTo(d*32,10);c.lineTo(d*40,24);c.stroke();c.strokeStyle='#8a9a72';c.lineWidth=8;c.stroke();c.restore();
  cel2(c,PG([[d*36,22],[d*46,22],[d*48,32],[d*44,29],[d*42,34],[d*39,29],[d*36,32]]),'#7a8a64')}
 cel2(c,PG([[-20,-8],[20,-8],[23,30],[13,22],[7,34],[-1,24],[-9,34],[-15,24],[-23,30]]),'#6a6248','#4a4432','rgba(240,230,190,.4)');
 c.strokeStyle='rgba(40,36,24,.6)';c.lineWidth=1.2;c.beginPath();c.moveTo(-12,2);c.lineTo(-4,10);c.moveTo(6,0);c.lineTo(12,12);c.stroke();
 cel2(c,E(0,-26,20,19),'#8a9a72','#5e6e4a','rgba(240,250,210,.55)');
 c.strokeStyle='#2a3020';c.lineWidth=2.5;c.lineCap='round';c.beginPath();c.moveTo(-13,-33);c.lineTo(-4,-29);c.moveTo(13,-33);c.lineTo(4,-29);c.stroke();
 for(const d of[-1,1]){glow(c,d*8,-24,10,'rgba(255,110,70,.55)');c.fillStyle='#ff7a4a';c.beginPath();c.ellipse(d*8,-24,3.4,2.6,0,0,7);c.fill()}
 c.beginPath();c.moveTo(-7,-14);c.lineTo(-3,-16);c.lineTo(1,-13);c.lineTo(6,-15);c.stroke();
 for(let i=0;i<6;i++)furTuft(c,-12+i*5,-42,8,(i-2.5)*.25,'#3e3a2e');
 c.restore()}
export function moblin(c,x,y,s){c.save();c.translate(x,y);c.scale(s,s);shadow(c,6,62,34,8);
 cel2(c,PG([[-16,26],[-5,26],[-7,54],[-17,54]]),'#6a4a32');cel2(c,PG([[5,26],[16,26],[17,54],[7,54]]),'#6a4a32');
 cel2(c,PG([[-19,52],[-5,52],[-5,58],[-19,58]]),'#2e2620');cel2(c,PG([[5,52],[19,52],[19,58],[5,58]]),'#2e2620');
 // club (right hand)
 c.save();c.translate(30,4);c.rotate(.35);cel2(c,PG([[-3,-30],[3,-30],[4,22],[-4,22]]),'#7a5a36');cel2(c,E(0,-34,9,11),'#8a8774','#66644f');c.restore();
 for(const d of[-1,1])cel2(c,E(d*28,10,9,15),'#8a5e3e','#64422a');
 cel2(c,E(0,6,24,24),'#8a5e3e','#64422a','rgba(255,230,190,.45)');
 // leaf skirt
 for(let i=0;i<9;i++){c.save();c.translate(-20+i*5,24);c.rotate((i-4)*.08);cel2(c,PG([[-4,0],[4,0],[0,14]]),'#6a7a3e');c.restore()}
 // bristly mane
 for(let i=0;i<11;i++){const a=-Math.PI*.95+i*.19;furTuft(c,Math.cos(a)*20,-26+Math.sin(a)*14,14,a+Math.PI/2,'#4a3424')}
 cel2(c,E(0,-24,19,17),'#9a6a48','#704a30','rgba(255,230,190,.5)');
 // snout
 cel2(c,E(0,-14,11,8),'#c88a78','#a06a5a');c.fillStyle='#3a2220';c.beginPath();c.ellipse(-4,-13,2,3,0,0,7);c.ellipse(4,-13,2,3,0,0,7);c.fill();
 for(const d of[-1,1])cel2(c,PG([[d*9,-10],[d*15,-22],[d*12,-9]]),'#efe6cc','#c8bea0',null,2,2);
 // curled ram horns
 for(const d of[-1,1]){c.save();c.lineCap='round';c.strokeStyle='#4a3a24';c.lineWidth=9;c.beginPath();c.moveTo(d*12,-36);c.bezierCurveTo(d*30,-52,d*40,-30,d*26,-24);c.stroke();c.strokeStyle='#c8b48a';c.lineWidth=5.5;c.stroke();c.strokeStyle='rgba(255,250,230,.6)';c.lineWidth=1.5;c.stroke();c.restore()}
 for(const d of[-1,1]){glow(c,d*8,-28,9,'rgba(255,110,70,.55)');c.fillStyle='#ff7a4a';c.beginPath();c.ellipse(d*8,-28,3,2.4,0,0,7);c.fill()}
 c.restore()}
export function hydra(c,x,y,s){c.save();c.translate(x,y);c.scale(s,s);shadow(c,6,64,56,11);
 // tail
 c.save();c.lineCap='round';c.strokeStyle='#2e5040';c.lineWidth=14;c.beginPath();c.moveTo(30,44);c.quadraticCurveTo(66,50,62,24);c.stroke();c.strokeStyle='#4a7a5e';c.lineWidth=10;c.stroke();c.restore();
 // body
 cel2(c,E(0,30,42,30),'#4a7a5e','#2e5644','rgba(220,245,220,.45)');
 cel2(c,E(0,38,22,18),'#c8b46a','#a08e4a');
 c.strokeStyle='rgba(120,100,40,.6)';c.lineWidth=1.2;for(let i=0;i<4;i++){c.beginPath();c.moveTo(-16,26+i*8);c.quadraticCurveTo(0,30+i*8,16,26+i*8);c.stroke()}
 for(const d of[-1,1])cel2(c,E(d*30,56,12,6),'#2e5040');
 // three necks + heads
 const heads=[[-38,-38,-.45],[0,-52,0],[38,-38,.45]];
 for(const [hx,hy,a] of heads){c.save();c.lineCap='round';c.strokeStyle='#22402e';c.lineWidth=15;c.beginPath();c.moveTo(hx*.35,8);c.quadraticCurveTo(hx*.9,(hy+8)/2+6,hx,hy+8);c.stroke();c.strokeStyle='#4a7a5e';c.lineWidth=11;c.stroke();c.strokeStyle='rgba(200,180,106,.8)';c.lineWidth=4;c.stroke();c.restore()}
 for(const [hx,hy,a] of heads){c.save();c.translate(hx,hy);c.rotate(a);
  for(let i=0;i<5;i++)furTuft(c,-8+i*4,-8,7,(i-2)*.3,'#2e5040');
  cel2(c,E(0,0,13,11),'#5a8a6c','#38624a','rgba(220,245,220,.5)');cel2(c,E(0,8,8,6),'#5a8a6c','#38624a');
  glow(c,-6,-2,8,'rgba(255,110,70,.5)');glow(c,6,-2,8,'rgba(255,110,70,.5)');c.fillStyle='#ff7a4a';c.beginPath();c.ellipse(-6,-2,2.6,2,0,0,7);c.ellipse(6,-2,2.6,2,0,0,7);c.fill();
  c.strokeStyle='#c8423a';c.lineWidth=1.4;c.beginPath();c.moveTo(0,13);c.lineTo(0,19);c.lineTo(-2,22);c.moveTo(0,19);c.lineTo(2,22);c.stroke();
  c.restore()}
 // poison drip
 glow(c,0,-36,12,'rgba(190,140,255,.6)');c.fillStyle='#c8a0ff';c.beginPath();c.arc(0,-30,2.6,0,7);c.arc(-1,-23,1.6,0,7);c.fill();
 c.restore()}

