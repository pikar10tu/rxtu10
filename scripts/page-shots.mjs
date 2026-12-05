// 📸 ถ่ายภาพทุกหน้า มือถือ+คอม แล้วเทียบกับรอบก่อน (5 ธ.ค. 2026 · user: ก่อน push ให้เห็นทันทีว่าหน้าไหนเพี้ยน)
//
//   ครั้งแรก:  node scripts/page-shots.mjs --login     → เปิด Chrome ให้ล็อกอินเอง แล้วกด Enter ในเทอร์มินัล (โปรไฟล์เก็บที่ .shots/profile)
//   ปกติ:      node scripts/page-shots.mjs              → รัน vite เอง (พอร์ต 5199) ถ่ายครบแล้วเขียนรายงาน .shots/<เวลา>/report.html
//   ตัวเลือก:  --base http://localhost:5173  ใช้เซิร์ฟเวอร์ที่เปิดอยู่แล้ว · --only study,me  ถ่ายบางหน้า
//
// แค่เปิดดู ไม่กดอะไร (ไม่เขียนข้อมูลบัญชี) · ใช้ Chrome ที่ลงในเครื่อง (playwright-core ไม่โหลดเบราว์เซอร์เพิ่ม)
// รายงาน: ภาพรอบก่อน | รอบนี้ · % พิกเซลที่ต่าง · error ใน console ของแต่ละหน้า
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import readline from 'node:readline'
import { chromium } from 'playwright-core'
import sharp from 'sharp'

// หน้าที่ถ่าย: [ชื่อไฟล์, route] — เพิ่มหน้าใหม่ที่นี่
const PAGES = [
  ['home', '/'], ['members', '/members'], ['study', '/study'], ['play', '/play'], ['me', '/me'],
  ['doll', '/doll'], ['companion', '/companion'], ['focus', '/focus'], ['daily', '/daily'], ['shop', '/shop'],
  ['tower', '/tower'], ['arena', '/arena'], ['pets', '/play/pets'], ['farm', '/play/farm'], ['cc2', '/study/cc2'],
  ['saved', '/saved'], ['drugs', '/study/drugs'], ['quiz', '/quiz'], ['tree', '/tree'], ['mock-score', '/mock-score'],
]
const VIEWPORTS = { mobile: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, desktop: { width: 1280, height: 800, deviceScaleFactor: 1 } }
const ROOT = path.resolve('.shots'), PROFILE = path.join(ROOT, 'profile')
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null }
const has = (k) => process.argv.includes(k)

const CHROME = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find(p => p && fs.existsSync(p))
if (!CHROME) { console.error('หา Chrome ไม่เจอ — ตั้ง CHROME_PATH'); process.exit(1) }

async function startServer() {
  const base = arg('--base')
  if (base) return { base, stop: () => {} }
  const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', '5199', '--strictPort'], { stdio: ['pipe', 'pipe', 'pipe'] })
  await new Promise((ok, bad) => {
    const t = setTimeout(() => bad(new Error('vite ไม่ขึ้นใน 30 วิ')), 30000)
    vite.stdout.on('data', d => { if (/localhost:5199/.test(String(d).replace(/[[0-9;]*m/g, ''))) { clearTimeout(t); ok() } })
    vite.on('exit', c => bad(new Error('vite ปิดตัว code ' + c)))
  })
  let tail = ''; vite.stderr.on('data', d => { tail = (tail + d).slice(-600) })
  vite.on('exit', c => console.error('⚠️ vite ปิดตัวกลางทาง code', c, tail))
  return { base: 'http://localhost:5199', stop: () => { vite.removeAllListeners('exit'); vite.kill() } }
}

async function login() {
  fs.mkdirSync(PROFILE, { recursive: true })
  const { base, stop } = await startServer()
  const ctx = await chromium.launchPersistentContext(PROFILE, { executablePath: CHROME, headless: false, viewport: null })
  const page = ctx.pages()[0] || await ctx.newPage()
  await page.goto(base + '/#/')
  console.log('ล็อกอินในหน้าต่าง Chrome ที่เปิดขึ้นมา เสร็จแล้วกด Enter ที่นี่')
  await new Promise(r => readline.createInterface({ input: process.stdin }).once('line', r))
  await ctx.close(); stop()
  console.log('เก็บการล็อกอินไว้แล้ว รอบหน้ารัน node scripts/page-shots.mjs ได้เลย')
}

// เทียบภาพ: ต่างกันกี่ % (ขนาดไม่เท่า = ย่อให้เท่าก่อน แล้วบอกว่าขนาดเปลี่ยน)
async function diffPct(a, b) {
  const [ma, mb] = await Promise.all([sharp(a).metadata(), sharp(b).metadata()])
  const w = Math.min(ma.width, mb.width), h = Math.min(ma.height, mb.height)
  const raw = f => sharp(f).extract({ left: 0, top: 0, width: w, height: h }).removeAlpha().raw().toBuffer()
  const [ra, rb] = await Promise.all([raw(a), raw(b)])
  let bad = 0
  for (let i = 0; i < ra.length; i += 3) if (Math.abs(ra[i] - rb[i]) + Math.abs(ra[i + 1] - rb[i + 1]) + Math.abs(ra[i + 2] - rb[i + 2]) > 48) bad++
  return { pct: bad / (w * h) * 100, resized: ma.height !== mb.height || ma.width !== mb.width }
}

async function shoot() {
  if (!fs.existsSync(PROFILE)) { console.error('ยังไม่เคยล็อกอิน — รัน node scripts/page-shots.mjs --login ก่อน'); process.exit(1) }
  const only = arg('--only')?.split(',')
  const pages = PAGES.filter(([n]) => !only || only.includes(n))
  const prev = fs.readdirSync(ROOT).filter(d => /^\d{8}-\d{6}$/.test(d)).sort().pop()
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)
  const out = path.join(ROOT, stamp)
  const { base, stop } = await startServer()
  const rows = []
  try {
    for (const [vp, opt] of Object.entries(VIEWPORTS)) {
      fs.mkdirSync(path.join(out, vp), { recursive: true })
      const ctx = await chromium.launchPersistentContext(PROFILE, { executablePath: CHROME, headless: true, ...opt, viewport: { width: opt.width, height: opt.height } })
      const page = ctx.pages()[0] || await ctx.newPage()
      let errs = []
      page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)) })
      page.on('pageerror', e => errs.push('pageerror: ' + String(e.message).slice(0, 200)))
      for (const [name, route] of pages) {
        errs = []
        await page.goto(`${base}/#${route}`, { waitUntil: 'domcontentloaded' })
        await page.waitForTimeout(3000)   // รอ Firestore + ภาพ
        // หยุดแอนิเมชัน ภาพจะได้เทียบกันได้ (ไม่ต่างเพราะจังหวะออร่า)
        await page.addStyleTag({ content: '*,*::before,*::after{animation-play-state:paused!important;animation-delay:-1s!important;transition:none!important;caret-color:transparent!important}' })
        await page.waitForTimeout(300)
        const file = path.join(out, vp, name + '.png')
        await page.screenshot({ path: file, fullPage: true })
        const before = prev && path.join(ROOT, prev, vp, name + '.png')
        const d = before && fs.existsSync(before) ? await diffPct(before, file) : null
        rows.push({ vp, name, route, file, before: d ? before : null, d, errs: [...new Set(errs)] })
        console.log(`${vp.padEnd(7)} ${name.padEnd(11)} ${d ? d.pct.toFixed(1).padStart(5) + '%' + (d.resized ? ' (ขนาดเปลี่ยน)' : '') : '  ใหม่'}${errs.length ? '  ⚠️ error ' + errs.length : ''}`)
      }
      await ctx.close()
    }
  } finally { stop() }
  const rel = f => path.relative(out, f).replace(/\\/g, '/')
  const card = r => `<figure class="${r.d && r.d.pct > 1 ? 'chg' : ''} ${r.errs.length ? 'err' : ''}"><figcaption><b>${r.vp} · ${r.name}</b> <code>${r.route}</code> <span>${r.d ? r.d.pct.toFixed(1) + '% ต่าง' + (r.d.resized ? ' · ขนาดเปลี่ยน' : '') : 'ยังไม่มีรอบก่อน'}</span></figcaption>
<div class="pair">${r.before ? `<a href="${rel(r.before)}"><img loading="lazy" src="${rel(r.before)}" alt="รอบก่อน"></a>` : '<div class="none">—</div>'}<a href="${rel(r.file)}"><img loading="lazy" src="${rel(r.file)}" alt="รอบนี้"></a></div>
${r.errs.length ? `<ul>${r.errs.map(e => `<li>${e.replace(/</g, '&lt;')}</li>`).join('')}</ul>` : ''}</figure>`
  rows.sort((a, b) => (b.errs.length - a.errs.length) || ((b.d?.pct || 0) - (a.d?.pct || 0)))
  fs.writeFileSync(path.join(out, 'report.html'), `<!doctype html><meta charset="utf-8"><title>ภาพทุกหน้า ${stamp}</title>
<style>body{font-family:system-ui,sans-serif;background:#f4f2fa;color:#2b2738;margin:0;padding:16px}h1{font-size:1.2rem}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(420px,1fr));gap:12px}figure{margin:0;background:#fff;border:1px solid #e0dbee;border-radius:10px;padding:8px}
figure.chg{border-color:#f2a33a}figure.err{border-color:#e5533d;border-width:2px}figcaption{display:flex;gap:8px;flex-wrap:wrap;font-size:.85rem;margin-bottom:6px}figcaption span{margin-left:auto;color:#6c6680}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:6px;max-height:520px;overflow:auto}.pair img{width:100%;display:block}.none{display:grid;place-items:center;color:#aaa}
ul{color:#c0392b;font-size:.8rem;margin:6px 0 0;padding-left:18px}</style>
<h1>ภาพทุกหน้า ${stamp}${prev ? ` · เทียบกับ ${prev}` : ''}</h1><p>ซ้าย = รอบก่อน · ขวา = รอบนี้ · ขอบส้ม = ต่างเกิน 1% · ขอบแดง = มี error ใน console · เรียงจากน่าห่วงสุด</p>
<div class="grid">${rows.map(card).join('')}</div>`)
  console.log('\nรายงาน:', path.join(out, 'report.html'))
}

if (has('--login')) await login(); else await shoot()
