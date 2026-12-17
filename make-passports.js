const fs=require('fs'),{chromium}=require('playwright');
const F=process.env.FONTS||'node_modules/@fontsource/';const b64=p=>fs.readFileSync(F+p).toString('base64');
const N=+process.argv[2]||120;
const booths=[['1','การอ่านและการเขียน','#2563eb'],['2','การคิดสร้างสรรค์','#16a34a'],['3','การคิดอย่างมีวิจารณญาณ','#7c3aed'],['4','การคิดวิเคราะห์','#0d9488']];
const card=n=>`<div class="c"><div class="top"><div><div class="h">พาสปอร์ต 5 ซุ้มการเรียนรู้</div><div class="s">เข้า 1 ซุ้ม = 1 สิทธิ์ลุ้นรางวัล ยิ่งเข้ามากยิ่งมีสิทธิ์มาก</div></div><div class="no"><small>เลขที่</small>${String(n).padStart(3,'0')}</div></div>
<div class="ln">ชื่อ ..................................................................</div><div class="ln">สังกัด ..............................................................</div>
<div class="st">${booths.map(([k,t,c])=>`<div class="b" style="--c:${c}"><div class="o"><span>${k}</span></div><div class="t">${t}</div></div>`).join('')}
<div class="b" style="--c:#a21caf;grid-column:span 2"><div class="o two"><span>5ก</span><span>5ข</span></div><div class="t">การคิดวิพากษ์<br>ตั้งปัญหา · แก้ไขปัญหา</div></div></div>
<div class="ln w">คำลับ 5 ซุ้ม: ............ / ............ / ............ / ............ / ............</div>
<div class="ft">ทุกซุ้ม: ทำกิจกรรม · ถ่ายภาพในซุ้ม · ส่งความรู้ที่ได้รับและข้อเสนอแนะ แล้วยื่นบัตรให้เจ้าหน้าที่</div></div>`;
let pages='';for(let i=1;i<=N;i+=4){pages+='<section>'+[0,1,2,3].map(j=>i+j<=N?card(i+j):'<div></div>').join('')+'</section>'}
const html=`<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><style>
@font-face{font-family:S;src:url(data:font/woff2;base64,${b64('sarabun/files/sarabun-thai-400-normal.woff2')})}
@font-face{font-family:S;font-weight:700;src:url(data:font/woff2;base64,${b64('sarabun/files/sarabun-thai-700-normal.woff2')})}
@font-face{font-family:M;font-weight:500;src:url(data:font/woff2;base64,${b64('noto-sans-thai-looped/files/noto-sans-thai-looped-latin-600-normal.woff2')})}
@font-face{font-family:S;src:url(data:font/woff2;base64,${b64('sarabun/files/sarabun-latin-400-normal.woff2')})}
@font-face{font-family:S;font-weight:700;src:url(data:font/woff2;base64,${b64('sarabun/files/sarabun-latin-700-normal.woff2')})}
@font-face{font-family:M;font-weight:500;src:url(data:font/woff2;base64,${b64('noto-sans-thai-looped/files/noto-sans-thai-looped-thai-600-normal.woff2')})}
@page{size:A4;margin:8mm}*{box-sizing:border-box}body{margin:0;font:11pt S,sans-serif;color:#0f1a3d}
section{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:1fr 1fr;gap:6mm;height:281mm;page-break-after:always}
.c{min-width:0;overflow:hidden;border:1.2pt dashed #9e76b4;border-radius:5mm;padding:6mm;display:flex;flex-direction:column;gap:3mm}
.top{display:flex;justify-content:space-between;gap:3mm;background:linear-gradient(120deg,#b63e1f,#7c2310);color:#fff;margin:-6mm -6mm 1mm;padding:5mm 6mm;border-radius:5mm 5mm 0 0}
.h{font:500 14pt M,sans-serif}.s{font-size:9.5pt;opacity:.85}
.no{font:500 26pt/1 M,sans-serif;color:#ffd23f;text-align:right}.no small{display:block;font:9pt S,sans-serif;color:#fff}
.ln{font-size:10.5pt;white-space:nowrap;overflow:hidden}.w{font-size:9.5pt}
.st{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3mm 2mm;flex:1;align-content:center}
.b{text-align:center}.o{width:21mm;height:21mm;margin:0 auto;border:1.5pt dashed var(--c);border-radius:50%;display:grid;place-items:center;font:500 16pt M,sans-serif;color:var(--c)}
.o.two{display:flex;width:44mm;border-radius:12mm;font-size:13pt;padding:0}.o.two span{flex:1;height:100%;display:grid;place-items:center}.o.two span+span{border-left:1.2pt dashed var(--c)}
.t{font-size:8.5pt;line-height:1.25;margin-top:1mm;color:var(--c);font-weight:700}
.ft{font-size:8.5pt;color:#5f3f78;text-align:center}
</style></head><body>${pages}</body></html>`;
(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.setContent(html);await p.evaluate(()=>document.fonts.ready);
await p.pdf({path:'/home/user/summanakku-cmu/passport-cards.pdf',format:'A4',printBackground:true,preferCSSPageSize:true});
await p.setViewportSize({width:794,height:1123});await p.screenshot({path:'pp.png'});await b.close()})();
