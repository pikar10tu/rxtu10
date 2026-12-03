// 🐾 ออร่า + ไข่ + เสียงของคู่หู (วาดบน canvas หน่วย = 1 พิกเซลอวาตาร์)
import { sfxOn } from './sfx.js'

const SP=[['petal',['#ffb3d1','#ffe1ec']],['ember',['#ff9d4d','#ffe08a']],['feather',['#ffffff','#ffd9c9']],['snow',['#cfe6ff','#ffffff']],['leaf',['#8fd672','#d8f5b0']],['heart',['#ff9fc0','#ffd9e6']],['leaf',['#7cc487','#ffe9a8']],['snow',['#a9dcff','#ffffff']]];
const SEC={'0_6':['petal',['#ffd76a','#fff6d0','#f3b63a'],'ring'],'0_7':['star',['#8f8bff','#ffd1fb','#6fd3ff'],'orbit'],'1_6':['ember',['#6ff0d2','#b99bff','#ff9fd8'],'ribbon'],'1_7':['spark',['#ffd9a0','#ffffff','#a9e7ff'],'rays'],'2_6':['leaf',['#3fcf95','#ffe07a','#c9ffe6'],'ring'],'2_7':['feather',['#ff8a5c','#ffd05c','#ff7fb5'],'rays'],'3_6':['bubble',['#cfd8ff','#ffffff','#f3d9ff'],'orbit'],'3_7':['snow',['#86f0d8','#9fb8ff','#f0a8ff'],'ribbon'],'4_6':['bubble',['#8fe6ff','#ffffff','#b8fff0'],'ring'],'4_7':['spark',['#ffcf3d','#fff3b0','#a5d860'],'rays'],'5_6':['petal',['#ff8fb0','#ffe3ea','#ffd27a'],'orbit'],'5_7':['star',['#ffd45c','#a59bff','#ffffff'],'ribbon'],'6_6':['heart',['#f7a6cf','#ffe6f4','#d9b3ff'],'ring'],'6_7':['fly',['#4dffd2','#c8ff7a','#7af0ff'],'orbit'],'7_6':['feather',['#ffe6a1','#ffffff','#ffd1e0'],'rays'],'7_7':['spark',['#7fffd4','#8fb4ff','#ff9ff0'],'ribbon']};
const PX={petal:['.11','111','11.'],ember:['.1.','.1.','111','.1.'],feather:['..1','.11','11.','1..'],snow:['1.1','.1.','1.1'],leaf:['..1','.11','11.'],heart:['1.1','111','.1.'],star:['..1..','..1..','11111','..1..','..1..'],spark:['.1.','111','.1.'],bubble:['.11.','1..1','1..1','.11.'],fly:['11','11']};
export const auraOf = (p) => { const q = SEC[p.key]; return q ? { k: q[0], c: q[1], x: q[2] } : { k: SP[p.sp][0], c: SP[p.sp][1] } }
function dot(g,k,x,y,c,a){const m=PX[k];g.globalAlpha=Math.max(0,a);g.fillStyle=c;m.forEach((r,j)=>[...r].forEach((v,i)=>v==='1'&&g.fillRect(x+i-m[0].length/2,y+j-m.length/2,1,1)));g.globalAlpha=1}
/** front=0 วาดหลังตัว · 1 หน้าตัว · lite = เหลือแสงนิ่ง (ห้องแน่น) */
export function drawAura(g,p,st,x,y,t,front,lite){const a=auraOf(p),n=p.secret?[0,6,8,11][st]:[0,0,3,7][st],cy=y-12;
 if(!front&&(p.secret||st===3)){const r=p.secret?32:24,q=g.createRadialGradient(x,cy,2,x,cy,r);q.addColorStop(0,a.c[0]+(p.secret?'aa':'66'));q.addColorStop(1,a.c[0]+'00');g.fillStyle=q;g.globalAlpha=.8+Math.sin(t/500)*.2;g.beginPath();g.arc(x,cy,r,0,7);g.fill();g.globalAlpha=1}
 if(lite)return
 if(a.x==='rays'&&!front){g.save();g.translate(x,cy);g.rotate(t/4200);for(let i=0;i<8;i++){g.rotate(Math.PI/4);const q=g.createLinearGradient(0,-8,0,-36);q.addColorStop(0,a.c[i%3]+'99');q.addColorStop(1,a.c[i%3]+'00');g.fillStyle=q;g.beginPath();g.moveTo(-2,-8);g.lineTo(-5,-36);g.lineTo(5,-36);g.lineTo(2,-8);g.fill()}g.restore()}
 if(a.x==='ring')for(let i=0;i<28;i++){const w=i/28*6.283+t/1500,z=Math.sin(w);if((z>0)!==!!front)continue;g.globalAlpha=.9;g.fillStyle=a.c[i%3];const b=i%7===0?2:1;g.fillRect(x+Math.cos(w)*24-b/2,cy+z*7+3-b/2,b,b);g.globalAlpha=1}
 if(a.x==='ribbon')for(let i=0;i<46;i++){const w=i/46*9-t/700,z=Math.sin(w);if((z>0)!==!!front)continue;g.globalAlpha=Math.sin(i/46*3.14)*.95;g.fillStyle=a.c[Math.floor(i/6)%3];g.fillRect(x+Math.cos(w)*(21-i*.12),y+3-i*.72,2,1.5);g.globalAlpha=1}
 if(a.x==='orbit')for(let i=0;i<4;i++){const w=i*1.571+t/900,z=Math.sin(w);if((z>0)!==!!front)continue;for(let h=1;h<5;h++){const v=w-h*.13;g.globalAlpha=.5-h*.1;g.fillStyle=a.c[i%3];g.fillRect(x+Math.cos(v)*25-.5,cy+Math.sin(v)*9-.5,1,1)}dot(g,a.k,x+Math.cos(w)*25,cy+z*9,a.c[i%3],1)}
 if(front)for(let i=0;i<n;i++){const q=(t/(2300+i*90)+i*.381)%1,up=!['petal','leaf','feather','snow'].includes(a.k),dx=Math.sin(i*2.4)*22+Math.sin(t/700+i*2)*3;let al=Math.sin(q*3.14)*.95;if(a.k==='fly'||a.k==='star')al*=.55+.45*Math.sin(t/180+i*3);dot(g,a.k,Math.round((x+dx)*3)/3,Math.round((up?y+2-q*38:y-36+q*38)*3)/3,a.c[i%a.c.length],al)}}

const eggs = {}
function eggSrc(kind){const c=document.createElement('canvas');c.width=18;c.height=22;const g=c.getContext('2d'),pal={old:['#d9c9a8','#b79f78'],gold:['#ffd84d','#e0a21b'],rain:['#ff9fb5','#8fc7ff']}[kind],rb=['#ff9fb5','#ffc98a','#fff09a','#a9e6b0','#9fd2ff','#cdb3ff'];
for(let y=0;y<22;y++)for(let x=0;x<18;x++){const w=y<12?7.5:8,d=((x-8.5)/w)**2+((y-12)/(y<12?11:9))**2;if(d>1)continue;g.fillStyle=d>.78?'#4a3430':kind==='rain'?rb[Math.min(5,Math.floor((y-2)/3.2))]||rb[0]:(x>11||y>17)?pal[1]:pal[0];if(kind==='old'&&d<=.78&&(x*7+y*5)%23===0)g.fillStyle='#8d7650';g.fillRect(x,y,1,1)}
if(kind!=='old'){g.fillStyle='#fff';g.fillRect(5,6,2,3)}return c.toDataURL()}
/** kind: old | rain | gold */
export const eggArt = (kind) => (eggs[kind] ||= eggSrc(kind))

// 🔊 เสียงสังเคราะห์ ไม่โหลดไฟล์ · เคารพสวิตช์เสียงของเว็บ
let ctx = null
const MASTER_VOL = 0.14
function getCtx() {
  if (!sfxOn()) return null
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  ctx ||= new AC()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
function tone({ type = "sine", f1 = 520, f2 = null, dur = 0.12, delay = 0, vol = 1.0 }) {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(f1, now);
  if (f2 !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), now + dur);
  }

  const peak = MASTER_VOL * vol;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.018, dur * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export function playCompanionVoice(sp) {
  switch (sp) {
    case 0: // Soft kitten "mew~"
      tone({ type: "sine", f1: 620, f2: 880, dur: 0.08, vol: 0.9 });
      tone({ type: "sine", f1: 880, f2: 700, dur: 0.09, delay: 0.07, vol: 0.75 });
      break;
    case 1: // Cozy flame "pop-chirp!"
      tone({ type: "triangle", f1: 480, f2: 820, dur: 0.09, vol: 0.85 });
      tone({ type: "sine", f1: 960, f2: 1120, dur: 0.06, delay: 0.05, vol: 0.5 });
      break;
    case 2: // Gentle baby owl "hoo-hoo"
      tone({ type: "sine", f1: 587, f2: 554, dur: 0.08, vol: 0.9 });
      tone({ type: "sine", f1: 494, f2: 466, dur: 0.11, delay: 0.09, vol: 0.8 });
      break;
    case 3: // Playful puppy "yip!"
      tone({ type: "triangle", f1: 380, f2: 640, dur: 0.08, vol: 0.9 });
      tone({ type: "triangle", f1: 540, f2: 460, dur: 0.06, delay: 0.07, vol: 0.55 });
      break;
    case 4: // Bouncy mochi slime "boing!"
      tone({ type: "sine", f1: 320, f2: 720, dur: 0.12, vol: 0.95 });
      break;
    case 5: // Cute bunny double-hop "pip-pip"
      tone({ type: "sine", f1: 740, f2: 880, dur: 0.055, vol: 0.8 });
      tone({ type: "sine", f1: 880, f2: 1046, dur: 0.07, delay: 0.065, vol: 0.85 });
      break;
    case 6: // Cozy hedgehog "squeak"
      tone({ type: "triangle", f1: 520, f2: 680, dur: 0.06, vol: 0.8 });
      tone({ type: "sine", f1: 640, f2: 580, dur: 0.07, delay: 0.055, vol: 0.65 });
      break;
    case 7: // Magical kitsune bell "kon~"
      tone({ type: "sine", f1: 880, f2: 920, dur: 0.16, vol: 0.85 });
      tone({ type: "sine", f1: 1318, f2: 1318, dur: 0.18, delay: 0.02, vol: 0.45 });
      break;
    default:
      tone({ type: "sine", f1: 600, f2: 800, dur: 0.09, vol: 0.8 });
  }
}

export function playEggChime(isSecret = false) {
  if (isSecret) {
    // Sparkling magical 5-note chime for Secret (3.5%)
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((n, i) => {
      tone({ type: "sine", f1: n, dur: 0.18, delay: i * 0.065, vol: 0.9 });
      tone({ type: "triangle", f1: n * 2, dur: 0.14, delay: i * 0.065 + 0.01, vol: 0.25 });
    });
  } else {
    // Cozy 3-note pop for Regular
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((n, i) => {
      tone({ type: "sine", f1: n, dur: 0.12, delay: i * 0.055, vol: 0.8 });
    });
  }
}

