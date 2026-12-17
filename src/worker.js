// SA E-Sign — own e-signature system. SA Travel & Visa Consultancy + SA Tech Services.
// Cloudflare Workers + D1. No card, free tier. No CNIC/passport numbers stored. No B2B rates.
const BRANDS = {
  travel: { name: "SA Travel & Visa Consultancy", color: "#0b3d5c", accent: "#c9a227", site: "https://aftablatif.cv", wa: "923214331638" },
  tech: { name: "SA Tech Services", color: "#111827", accent: "#2563eb", site: "https://sa-tech-services.pages.dev", wa: "923214331638" }
};
const TEMPLATES = {
  umrah: { brand: "travel", title: "Umrah Package Agreement", fields: ["package","travel_dates","total_amount","advance_paid","balance_due","hotel_details"],
    body: ["This agreement is between SA Travel & Visa Consultancy (the Company) and the Client named below for an Umrah package: {package}.",
    "Travel dates: {travel_dates}. Hotel details: {hotel_details}. Hotel distance is measured to the mosque centre; the nearest gate may be closer. If the hotel is more than 1.5 km from the Haram, shuttle transport is normally required and its availability is subject to the hotel/operator.",
    "Total amount: {total_amount}. Advance paid: {advance_paid}. Balance due: {balance_due}, payable before visa submission / ticket issuance unless agreed otherwise in writing.",
    "Umrah visa is issued through an authorised Nusuk operator. The Client must enter Saudi Arabia within 30 days of visa issue or the visa may auto-cancel; stay is subject to Saudi rules (up to 90 days). Visa issuance is the decision of the Saudi authorities and is not guaranteed by the Company.",
    "Cancellation and refund follow the operator, hotel and airline policies applicable to the booking; service charges already incurred are non-refundable. The Client confirms all names and details given match the passport exactly."] },
  visa: { brand: "travel", title: "Visa Service Agreement", fields: ["country","service_fee","advance_paid","balance_due"],
    body: ["This agreement is between SA Travel & Visa Consultancy (the Company) and the Client named below for visa application assistance for: {country}.",
    "Service fee: {service_fee}. Advance paid: {advance_paid}. Balance due: {balance_due}. Embassy/authority fees, biometrics and third-party charges are separate unless stated in writing.",
    "IMPORTANT: Visa approval is NOT guaranteed. The decision rests solely with the embassy/authority. The Company provides documentation guidance and application assistance only.",
    "The Client is responsible for providing true, complete documents. False or incomplete documents may cause refusal, for which the Company is not responsible. Service fee is for work performed and is non-refundable once the application work has started, except where agreed in writing."] },
  ticketing: { brand: "travel", title: "Air Ticketing Terms", fields: ["route","travel_dates","total_amount","advance_paid","balance_due"],
    body: ["This agreement is between SA Travel & Visa Consultancy (the Company) and the Client named below for air ticket booking. Route: {route}. Travel dates: {travel_dates}.",
    "Total amount: {total_amount}. Advance paid: {advance_paid}. Balance due: {balance_due}. Fares are not guaranteed until ticketed and paid in full.",
    "Date change, cancellation and refund follow the airline fare rules of the issued ticket; airline penalties and service charges apply. No-show may result in full fare loss.",
    "The Client confirms passenger names are spelled exactly as in the passport. Name correction after issuance may not be possible. The Client is responsible for valid passport, visa and travel documents for the journey."] },
  receipt: { brand: "travel", title: "Payment Receipt Acknowledgment", fields: ["amount_received","payment_method","balance_due","due_date","for_service"],
    body: ["SA Travel & Visa Consultancy acknowledges receipt from the Client named below.",
    "Amount received: {amount_received}. Payment method: {payment_method}. For: {for_service}.",
    "Balance due: {balance_due}, payable by: {due_date}.",
    "By signing, the Client confirms the above amount, balance and due date are correct."] },
  refund: { brand: "travel", title: "Refund & Cancellation Policy Acceptance", fields: ["booking_reference","service"],
    body: ["Booking reference: {booking_reference}. Service: {service}.",
    "The Client confirms the refund and cancellation policy was explained before booking: refunds follow the applicable operator, hotel, airline or embassy policy; government/embassy fees are normally non-refundable; service charges for work already performed are non-refundable.",
    "Refund processing time depends on the supplier/airline and may take several weeks. Approved refunds are paid to the original payer by the agreed method.",
    "By signing, the Client accepts this policy."] },
  tech_contract: { brand: "tech", title: "Website / Service Contract", fields: ["service","scope","price","advance_paid","balance_due","delivery_time","revisions"],
    body: ["This contract is between SA Tech Services (by SA Global Enterprises) and the Client named below. Service: {service}.",
    "Scope: {scope}. Delivery time: {delivery_time} from receipt of advance and required content. Revisions included: {revisions}. Work outside scope is quoted separately.",
    "Price: {price}. Advance paid: {advance_paid}. Balance due: {balance_due}, payable on delivery before final handover/launch unless agreed otherwise in writing.",
    "The Client will provide content, logos and access needed for the work. Delays in content extend delivery time. After full payment, the delivered website/files belong to the Client; third-party licences remain under their owners.",
    "Hosting management, if taken, is a separate monthly service (Model B: Rs 1,500/site/month) unless included above in writing."] },
  hosting: { brand: "tech", title: "Hosting Management Agreement (Model B)", fields: ["website","start_date","billing_day"],
    body: ["This agreement is between SA Tech Services (by SA Global Enterprises) and the Client named below for website hosting management. Website: {website}. Start date: {start_date}.",
    "Fee: Rs 1,500 per site per month, payable monthly in advance by day {billing_day} of each month.",
    "Included: hosting setup/management, SSL, basic updates, backups where the platform supports them, uptime checks and minor content edits (up to 30 minutes/month). Not included: new pages/features, redesign, paid plugins/themes, domain renewal fees and advertising spend — quoted separately.",
    "Either side may cancel with 7 days written notice (WhatsApp/email). On cancellation, website files/access are handed over after clearing dues. Non-payment for 15 days may pause management services."] },
  invoice: { brand: "tech", title: "Invoice Acceptance", fields: ["invoice_number","amount","due_date","for_service"],
    body: ["Invoice number: {invoice_number}. For: {for_service}.",
    "Amount: {amount}. Due date: {due_date}.",
    "By signing, the Client accepts this invoice and agrees to pay by the due date. Late payment may pause ongoing services until cleared."] }
};
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function rnd(n){const a=new Uint8Array(n);crypto.getRandomValues(a);return [...a].map(b=>b.toString(16).padStart(2,"0")).join("");}
async function sha(s){const h=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,"0")).join("");}
function json(o,st=200){return new Response(JSON.stringify(o),{status:st,headers:{"content-type":"application/json"}});}
function html(s,st=200){return new Response(s,{status:st,headers:{"content-type":"text/html;charset=utf-8","x-content-type-options":"nosniff","referrer-policy":"no-referrer"}});}
async function ensure(db){
  await db.prepare(`CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY,v TEXT)`).run();
  await db.prepare(`CREATE TABLE IF NOT EXISTS agreements(id TEXT PRIMARY KEY,token TEXT UNIQUE,brand TEXT,template TEXT,client_name TEXT,client_phone TEXT,client_email TEXT,fields TEXT,body TEXT,status TEXT,otp_hash TEXT,otp_verified INTEGER DEFAULT 0,created_at TEXT,expires_at TEXT,viewed_at TEXT,signed_at TEXT,signer_name TEXT,signature TEXT,audit TEXT,doc_hash TEXT)`).run();
}
async function getSetting(db,k){const r=await db.prepare(`SELECT v FROM settings WHERE k=?`).bind(k).first();return r?r.v:null;}
async function setSetting(db,k,v){await db.prepare(`INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v`).bind(k,v).run();}
function cookie(req,name){const c=req.headers.get("cookie")||"";const m=c.match(new RegExp(name+"=([^;]+)"));return m?m[1]:null;}
async function isAdmin(req,db){const s=cookie(req,"sa_admin");if(!s)return false;const h=await getSetting(db,"admin_session_hash");return h&&await sha(s)===h;}
function page(title,brand,inner,desc){const b=BRANDS[brand]||BRANDS.travel;const d=desc||`Sign your agreement securely online with ${b.name}. Use the personal signing link sent to you, or contact us on WhatsApp for help.`;return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="description" content="${esc(d)}"><meta property="og:title" content="${esc(title)} | ${esc(b.name)}"><meta property="og:description" content="${esc(d)}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary"><title>${esc(title)} | ${esc(b.name)}</title><style>
*{box-sizing:border-box}body{font-family:system-ui,Arial,sans-serif;margin:0;background:#f4f6f8;color:#17202a}header{background:${b.color};color:#fff;padding:16px 20px}header b{font-size:20px}header span{display:block;font-size:13px;opacity:.85}
main{max-width:760px;margin:20px auto;padding:0 14px 40px}.card{background:#fff;border-radius:14px;padding:22px;box-shadow:0 2px 14px rgba(0,0,0,.08);margin-bottom:16px}
h1{font-size:24px;margin:0 0 8px}h2{font-size:18px}.muted{color:#5b6b7a;font-size:14px}label{display:block;font-weight:600;margin:14px 0 6px}
input,select,textarea{width:100%;padding:12px;border:1px solid #cbd5e1;border-radius:10px;font-size:16px}button,.btn{display:inline-block;background:${b.accent};color:#fff;border:0;padding:13px 20px;border-radius:10px;font-size:16px;font-weight:700;cursor:pointer;text-decoration:none;margin:6px 6px 0 0}
button:disabled{opacity:.45}.ghost{background:#e2e8f0;color:#17202a}.danger{background:#b91c1c}.ok{color:#15803d;font-weight:700}.err{color:#b91c1c;font-weight:700}
.agreement{line-height:1.65;font-size:16px}.agreement p{margin:0 0 14px}canvas{width:100%;height:180px;border:2px dashed #94a3b8;border-radius:12px;touch-action:none;background:#fff}
table{width:100%;border-collapse:collapse;font-size:14px}td,th{padding:9px;border-bottom:1px solid #e5e7eb;text-align:left;vertical-align:top}.badge{padding:2px 9px;border-radius:99px;background:#e2e8f0;font-size:12px;font-weight:700}
footer{text-align:center;color:#64748b;font-size:13px;padding:20px}@media print{header,footer,.noprint{display:none}body{background:#fff}.card{box-shadow:none}}</style></head>
<body><header><b>${esc(b.name)}</b><span>Secure electronic signature</span></header><main>${inner}</main><footer>${esc(b.name)} · <a href="${b.site}">${esc(b.site.replace("https://",""))}</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="https://wa.me/923214331638" target="_blank" rel="noopener">WhatsApp help</a></footer></body></html>`;}

function renderBody(tpl,fields){return tpl.body.map(p=>p.replace(/\{(\w+)\}/g,(_,k)=>fields[k]||"—"));}
async function handle(req,env){
  const db=env.DB; await ensure(db);
  const url=new URL(req.url); const path=url.pathname;
  const ip=req.headers.get("cf-connecting-ip")||req.headers.get("x-forwarded-for")||"unknown";
  const ua=req.headers.get("user-agent")||"unknown";
  // ---- Admin setup (first run): one-time setup token from env SETUP_TOKEN, user sets own password ----
  if(path==="/admin/setup"&&req.method==="GET"){
    if(await getSetting(db,"admin_pw_hash"))return html(page("Setup done","travel",`<div class="card"><h1>Already set up</h1><p>Admin password is already set. <a href="/admin">Go to admin login</a>.</p></div>`));
    return html(page("Admin setup","travel",`<div class="card"><h1>Set admin password</h1><p class="muted">One-time setup. Enter the setup token given to you and choose your own admin password (minimum 10 characters). Nobody else knows this password.</p>
    <label>Setup token</label><input id="t" autocomplete="off"><label>New admin password</label><input id="p" type="password" autocomplete="new-password"><label>Repeat password</label><input id="p2" type="password" autocomplete="new-password">
    <button onclick="go()">Set password</button><p id="m"></p></div><script>async function go(){const r=await fetch('/admin/setup',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:t.value,pw:p.value,pw2:p2.value})});const d=await r.json();m.textContent=d.error||'Done. Redirecting...';m.className=d.error?'err':'ok';if(d.ok)setTimeout(()=>location='/admin',800);}</script>`));
  }
  if(path==="/admin/setup"&&req.method==="POST"){
    if(await getSetting(db,"admin_pw_hash"))return json({error:"Already set up"},400);
    const d=await req.json().catch(()=>({}));
    if(!env.SETUP_TOKEN||d.token!==env.SETUP_TOKEN)return json({error:"Wrong setup token"},403);
    if(!d.pw||d.pw.length<10)return json({error:"Password must be at least 10 characters"},400);
    if(d.pw!==d.pw2)return json({error:"Passwords do not match"},400);
    const salt=rnd(16); await setSetting(db,"admin_salt",salt); await setSetting(db,"admin_pw_hash",await sha(salt+d.pw));
    return json({ok:true});
  }
  if(path==="/admin/login"&&req.method==="POST"){
    const d=await req.json().catch(()=>({})); const salt=await getSetting(db,"admin_salt"); const h=await getSetting(db,"admin_pw_hash");
    if(!h)return json({error:"Not set up yet. Open /admin/setup"},400);
    if(await sha(salt+(d.pw||""))!==h)return json({error:"Wrong password"},403);
    const s=rnd(32); await setSetting(db,"admin_session_hash",await sha(s));
    return new Response(JSON.stringify({ok:true}),{headers:{"content-type":"application/json","set-cookie":`sa_admin=${s}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`}});
  }
  if(path==="/admin/logout"){await setSetting(db,"admin_session_hash","");return new Response("",{status:302,headers:{location:"/admin","set-cookie":"sa_admin=; HttpOnly; Secure; Path=/; Max-Age=0"}});}
  // ---- Admin UI ----
  if(path==="/admin"&&req.method==="GET"){
    if(!(await isAdmin(req,db))){
      if(!(await getSetting(db,"admin_pw_hash")))return new Response("",{status:302,headers:{location:"/admin/setup"}});
      return html(page("Admin login","travel",`<div class="card"><h1>Admin login</h1><label>Password</label><input id="p" type="password" autocomplete="current-password"><button onclick="go()">Login</button><p id="m"></p></div>
      <script>async function go(){const r=await fetch('/admin/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({pw:p.value})});const d=await r.json();if(d.ok)location.reload();else{m.textContent=d.error;m.className='err';}}</script>`));
    }
    const rows=(await db.prepare(`SELECT id,brand,template,client_name,client_phone,status,created_at,signed_at,token FROM agreements ORDER BY created_at DESC LIMIT 200`).all()).results||[];
    const tplOpts=Object.entries(TEMPLATES).map(([k,t])=>`<option value="${k}">${esc(BRANDS[t.brand].name)} — ${esc(t.title)}</option>`).join("");
    const list=rows.map(r=>`<tr><td>${esc(r.client_name)}<br><span class="muted">${esc(r.client_phone||"")}</span></td><td>${esc(TEMPLATES[r.template]?.title||r.template)}<br><span class="muted">${esc(r.brand)}</span></td><td><span class="badge">${esc(r.status)}</span><br><span class="muted">${esc((r.signed_at||r.created_at||"").slice(0,16).replace("T"," "))}</span></td>
      <td><a class="btn ghost" href="/sign/${r.token}" target="_blank">Open</a>${r.status==="signed"?`<a class="btn ghost" href="/signed/${r.token}" target="_blank">Signed copy</a>`:`<button class="ghost" onclick="wa('${r.token}','${esc(r.client_phone||"")}','${r.brand}')">WhatsApp</button><button class="danger" onclick="cancelA('${r.id}')">Cancel</button>`}</td></tr>`).join("");
    return html(page("Admin","travel",`<div class="card"><h1>New agreement</h1>
      <label>Agreement type</label><select id="tpl" onchange="fields()">${tplOpts}</select>
      <label>Client full name</label><input id="cn"><label>Client WhatsApp number (with country code)</label><input id="cp" placeholder="92300xxxxxxx">
      <label>Client email (optional)</label><input id="ce" type="email"><div id="dyn"></div>
      <label><input type="checkbox" id="otp" style="width:auto"> Require verification code (you send the code to client separately on WhatsApp)</label>
      <button onclick="create()">Create secure link</button><p id="m"></p><div id="out"></div></div>
      <div class="card"><h2>Agreements</h2><table><tr><th>Client</th><th>Type</th><th>Status</th><th>Actions</th></tr>${list||'<tr><td colspan="4">No agreements yet.</td></tr>'}</table>
      <p><a href="/admin/logout">Logout</a></p></div>
      <script>const T=${JSON.stringify(Object.fromEntries(Object.entries(TEMPLATES).map(([k,t])=>[k,t.fields])))};
      function fields(){dyn.innerHTML=T[tpl.value].map(f=>'<label>'+f.replaceAll('_',' ')+'</label><input id="f_'+f+'">').join('');}fields();
      async function create(){const f={};T[tpl.value].forEach(k=>f[k]=document.getElementById('f_'+k).value);
        const r=await fetch('/admin/create',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({template:tpl.value,client_name:cn.value,client_phone:cp.value,client_email:ce.value,fields:f,otp:otp.checked})});
        const d=await r.json();if(d.error){m.textContent=d.error;m.className='err';return;}
        const link=location.origin+'/sign/'+d.token;
        out.innerHTML='<p class="ok">Created.</p><p><input readonly value="'+link+'" onclick="this.select()"></p>'+(d.otp_code?'<p><b>Verification code to send client separately: '+d.otp_code+'</b></p>':'')+
        '<a class="btn" target="_blank" href="https://wa.me/'+cp.value.replace(/[^0-9]/g,'')+'?text='+encodeURIComponent('Assalam o Alaikum, please read and sign your agreement here: '+link)+'">Send on WhatsApp</a>';}
      function wa(token,phone,brand){const link=location.origin+'/sign/'+token;open('https://wa.me/'+phone.replace(/[^0-9]/g,'')+'?text='+encodeURIComponent('Assalam o Alaikum, please read and sign your agreement here: '+link),'_blank');}
      async function cancelA(id){if(!confirm('Cancel this agreement link?'))return;await fetch('/admin/cancel',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id})});location.reload();}
      </script>`));
  }
  if(path==="/admin/create"&&req.method==="POST"){
    if(!(await isAdmin(req,db)))return json({error:"Login required"},403);
    const d=await req.json().catch(()=>({})); const tpl=TEMPLATES[d.template];
    if(!tpl)return json({error:"Unknown template"},400);
    if(!d.client_name||!d.client_phone)return json({error:"Client name and WhatsApp number are required"},400);
    const id=rnd(8),token=rnd(24),now=new Date(),exp=new Date(now.getTime()+7*864e5);
    const fields={}; tpl.fields.forEach(f=>fields[f]=String((d.fields||{})[f]||"").slice(0,500));
    const body=renderBody(tpl,fields).join("\n\n");
    let otpCode=null,otpHash=null;
    if(d.otp){otpCode=String(Math.floor(100000+Math.random()*900000));otpHash=await sha(token+otpCode);}
    await db.prepare(`INSERT INTO agreements(id,token,brand,template,client_name,client_phone,client_email,fields,body,status,otp_hash,created_at,expires_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(id,token,tpl.brand,d.template,String(d.client_name).slice(0,120),String(d.client_phone).slice(0,30),String(d.client_email||"").slice(0,120),JSON.stringify(fields),body,"pending",otpHash,now.toISOString(),exp.toISOString()).run();
    return json({ok:true,id,token,otp_code:otpCode});
  }
  if(path==="/admin/cancel"&&req.method==="POST"){
    if(!(await isAdmin(req,db)))return json({error:"Login required"},403);
    const d=await req.json().catch(()=>({}));
    await db.prepare(`UPDATE agreements SET status='cancelled' WHERE id=? AND status!='signed'`).bind(d.id||"").run();
    return json({ok:true});
  }
  // ---- Client sign page ----
  const signM=path.match(/^\/sign\/([a-f0-9]+)$/);
  if(signM&&req.method==="GET"){
    const a=await db.prepare(`SELECT * FROM agreements WHERE token=?`).bind(signM[1]).first();
    if(!a)return html(page("Not found","travel",`<div class="card"><h1>Link not found</h1><p>This signing link is invalid. Please contact us on WhatsApp.</p></div>`),404);
    const brand=a.brand,tpl=TEMPLATES[a.template];
    if(a.status==="signed")return html(page("Signed",brand,`<div class="card"><h1>Already signed</h1><p class="ok">This agreement was signed on ${esc((a.signed_at||"").replace("T"," ").slice(0,19))} UTC.</p><a class="btn" href="/signed/${a.token}">View signed copy</a></div>`));
    if(a.status==="cancelled"||new Date(a.expires_at)<new Date())return html(page("Expired",brand,`<div class="card"><h1>Link expired / cancelled</h1><p>Please contact ${esc(BRANDS[brand].name)} on WhatsApp for a new link.</p></div>`));
    if(a.status==="pending")await db.prepare(`UPDATE agreements SET status='viewed',viewed_at=? WHERE id=?`).bind(new Date().toISOString(),a.id).run();
    const paras=a.body.split("\n\n").map(p=>`<p>${esc(p)}</p>`).join("");
    return html(page(tpl.title,brand,`<div class="card"><h1>${esc(tpl.title)}</h1><p class="muted">Client: <b>${esc(a.client_name)}</b> · Please read fully, then sign below.</p>
      <div class="agreement" id="agr">${paras}</div></div>
      <div class="card"><h2>Sign here</h2>
      ${a.otp_hash?`<label>Verification code (sent to you separately)</label><input id="otp" inputmode="numeric" autocomplete="one-time-code">`:""}
      <label>Type your full name (as in passport/ID)</label><input id="sn" autocomplete="name">
      <label>Draw your signature</label><canvas id="pad" width="700" height="360"></canvas>
      <button class="ghost" onclick="clearPad()">Clear signature</button>
      <label><input type="checkbox" id="agree" style="width:auto"> I have read and agree to this agreement.</label>
      <button id="btn" onclick="submitSign()">Sign agreement</button><p id="m"></p></div>
      <script>const c=document.getElementById('pad'),x=c.getContext('2d');x.lineWidth=3;x.lineCap='round';let dr=false,dirty=false;
      function pos(e){const r=c.getBoundingClientRect();const t=e.touches?e.touches[0]:e;return[(t.clientX-r.left)*c.width/r.width,(t.clientY-r.top)*c.height/r.height];}
      c.addEventListener('pointerdown',e=>{dr=true;const[a,b]=pos(e);x.beginPath();x.moveTo(a,b);});
      c.addEventListener('pointermove',e=>{if(!dr)return;const[a,b]=pos(e);x.lineTo(a,b);x.stroke();dirty=true;});
      addEventListener('pointerup',()=>dr=false);
      function clearPad(){x.clearRect(0,0,c.width,c.height);dirty=false;}
      async function submitSign(){if(!agree.checked){m.textContent='Please tick I agree.';m.className='err';return;}
        if(!sn.value.trim()){m.textContent='Please type your full name.';m.className='err';return;}
        if(!dirty){m.textContent='Please draw your signature.';m.className='err';return;}
        btn.disabled=true;m.textContent='Signing...';
        const r=await fetch(location.pathname,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({signer_name:sn.value,signature:c.toDataURL('image/png'),otp:document.getElementById('otp')?otp.value:''})});
        const d=await r.json();if(d.ok){location='/signed/${a.token}';}else{m.textContent=d.error;m.className='err';btn.disabled=false;}}
      </script>`));
  }
  if(signM&&req.method==="POST"){
    const a=await db.prepare(`SELECT * FROM agreements WHERE token=?`).bind(signM[1]).first();
    if(!a)return json({error:"Invalid link"},404);
    if(a.status==="signed")return json({error:"Already signed"},400);
    if(a.status==="cancelled"||new Date(a.expires_at)<new Date())return json({error:"Link expired or cancelled"},400);
    const d=await req.json().catch(()=>({}));
    if(!d.signer_name||!String(d.signature||"").startsWith("data:image/png"))return json({error:"Name and signature required"},400);
    if(String(d.signature).length>400000)return json({error:"Signature image too large"},400);
    let otpVerified=0;
    if(a.otp_hash){if(await sha(a.token+String(d.otp||"").trim())!==a.otp_hash)return json({error:"Wrong verification code"},403);otpVerified=1;}
    const now=new Date().toISOString();
    const audit={signed_at:now,ip,user_agent:ua,otp_verified:!!otpVerified,created_at:a.created_at,viewed_at:a.viewed_at,expires_at:a.expires_at};
    const docHash=await sha(a.body+"|"+d.signer_name+"|"+now+"|"+d.signature.slice(0,2000));
    await db.prepare(`UPDATE agreements SET status='signed',signed_at=?,signer_name=?,signature=?,audit=?,doc_hash=?,otp_verified=? WHERE id=? AND status!='signed'`)
      .bind(now,String(d.signer_name).slice(0,120),d.signature,JSON.stringify(audit),docHash,otpVerified,a.id).run();
    return json({ok:true});
  }
  // ---- Signed copy (printable + PDF download via pdf-lib in browser) ----
  const signedM=path.match(/^\/signed\/([a-f0-9]+)$/);
  if(signedM&&req.method==="GET"){
    const a=await db.prepare(`SELECT * FROM agreements WHERE token=?`).bind(signedM[1]).first();
    if(!a||a.status!=="signed")return html(page("Not signed","travel",`<div class="card"><h1>No signed copy</h1><p>This agreement has not been signed.</p></div>`),404);
    const tpl=TEMPLATES[a.template],audit=JSON.parse(a.audit||"{}");
    const paras=a.body.split("\n\n").map(p=>`<p>${esc(p)}</p>`).join("");
    return html(page("Signed — "+tpl.title,a.brand,`<div class="card"><h1>${esc(tpl.title)}</h1>
      <p class="ok">Signed electronically</p><p class="muted">Client: <b>${esc(a.client_name)}</b></p>
      <div class="agreement">${paras}</div>
      <hr><p>Signed by: <b>${esc(a.signer_name)}</b></p><img src="${a.signature}" style="max-width:340px;border:1px solid #e5e7eb;border-radius:10px;background:#fff">
      <p class="muted">Signed at: ${esc((a.signed_at||"").replace("T"," ").slice(0,19))} UTC<br>IP: ${esc(audit.ip||"")}<br>Device: ${esc(audit.user_agent||"")}<br>Verification code: ${audit.otp_verified?"verified":"not required"}<br>Document hash (SHA-256):<br><span style="word-break:break-all">${esc(a.doc_hash||"")}</span></p>
      <div class="noprint"><button onclick="downloadPdf()">Download signed PDF</button><button class="ghost" onclick="print()">Print</button>
      <a class="btn ghost" target="_blank" href="https://wa.me/${BRANDS[a.brand].wa}?text=${encodeURIComponent("I have signed the agreement: "+tpl.title)}">Confirm on WhatsApp</a></div></div>
      <script src="https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js"></script>
      <script>async function downloadPdf(){const{PDFDocument,StandardFonts,rgb}=PDFLib;const doc=await PDFDocument.create();const font=await doc.embedFont(StandardFonts.Helvetica);const bold=await doc.embedFont(StandardFonts.HelveticaBold);
      let pg=doc.addPage([595,842]),y=790;const W=495;
      function line(t,f=font,s=11){const words=String(t).split(' ');let cur='';for(const w of words){if(f.widthOfTextAtSize(cur+' '+w,s)>W){pg.drawText(cur,{x:50,y,size:s,font:f});y-=s+5;cur=w;if(y<60){pg=doc.addPage([595,842]);y=790;}}else cur=cur?cur+' '+w:w;}if(cur){pg.drawText(cur,{x:50,y,size:s,font:f});y-=s+5;if(y<60){pg=doc.addPage([595,842]);y=790;}}}
      line(${JSON.stringify(BRANDS[a.brand].name)},bold,16);line(${JSON.stringify(tpl.title)},bold,14);y-=6;line('Client: '+${JSON.stringify(a.client_name)});y-=6;
      ${JSON.stringify(a.body)}.split('\\n\\n').forEach(p=>{line(p);y-=8;});
      line('Signed by: '+${JSON.stringify(a.signer_name||"")},bold,12);
      const img=await doc.embedPng(${JSON.stringify(a.signature)});const dims=img.scale(0.35);if(y-dims.height<60){pg=doc.addPage([595,842]);y=790;}pg.drawImage(img,{x:50,y:y-dims.height,width:dims.width,height:dims.height});y-=dims.height+14;
      line('Signed at: '+${JSON.stringify((a.signed_at||"").replace("T"," ").slice(0,19))}+' UTC');line('IP: '+${JSON.stringify(audit.ip||"")});line('Document hash (SHA-256):');line(${JSON.stringify(a.doc_hash||"")},font,8);
      const bytes=await doc.save();const aEl=document.createElement('a');aEl.href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));aEl.download='signed-agreement.pdf';aEl.click();}
      </script>`));
  }
  if(path==="/privacy"&&req.method==="GET")return html(page("Privacy","travel",`<div class="card"><h1>Privacy</h1>
    <p>This signing service is used by ${esc(BRANDS.travel.name)} and ${esc(BRANDS.tech.name)} to send agreements to clients and keep a record of signing.</p>
    <h2>What we collect</h2><p>Your name, WhatsApp number, email if provided, the agreement details shown to you, your typed name and drawn signature, and a signing record that may include the date and time, IP address, device/browser information, verification-code status and a document hash.</p>
    <p>Please do not enter CNIC, passport, card or password details in this service; they are not requested here.</p>
    <h2>How it is used</h2><p>We use this information to prepare and send your agreement, record that it was viewed and signed, provide a signed copy, and manage the service you booked. We do not sell this information.</p>
    <h2>Your signing link</h2><p>Your personal signing link is private. Please do not share it, or any verification code sent to you, with anyone else.</p>
    <h2>Questions</h2><p>To ask about your information or a signed copy, contact us on <a href="https://wa.me/923214331638" target="_blank" rel="noopener">WhatsApp</a>. Some records may need to be kept as business or legal records.</p>
    <p><a href="/">Home</a> · <a href="/terms">Terms</a></p></div>`,"How SA E-Sign handles client agreement and electronic signature information."));
  if(path==="/terms"&&req.method==="GET")return html(page("Terms","travel",`<div class="card"><h1>Terms</h1>
    <p>By using a personal signing link from ${esc(BRANDS.travel.name)} or ${esc(BRANDS.tech.name)}, you agree to the following.</p>
    <h2>Before you sign</h2><p>Please read the full agreement first. Only sign if the names, amounts, dates and other details are correct. Type your full name accurately and keep your signing link and any verification code private.</p>
    <h2>Signing record</h2><p>When you sign, we record your typed name, drawn signature, the agreement text, and signing details such as date and time, IP address and device/browser information. A signed copy is then available from the link shown after signing.</p>
    <h2>Honest legal note</h2><p>This service records electronic agreement acceptance. We do not claim that every signed record is automatically legally binding in every place or situation; enforceability can depend on the applicable law and the circumstances. This page is not legal advice.</p>
    <h2>Agreement terms</h2><p>The agreement you sign contains the terms for your specific service. If anything is unclear or incorrect, do not sign yet; contact us first on <a href="https://wa.me/923214331638" target="_blank" rel="noopener">WhatsApp</a>.</p>
    <p><a href="/">Home</a> · <a href="/privacy">Privacy</a></p></div>`,"Terms for using SA E-Sign personal agreement signing links."));
  if(path==="/"||path==="/health")return html(page("SA E-Sign","travel",`<div class="card"><h1>Sign your agreement securely, in about two minutes</h1>
    <p>Electronic agreements for ${esc(BRANDS.travel.name)} and ${esc(BRANDS.tech.name)}.</p>
    <p class="muted">Clients: please open the personal signing link sent to you on WhatsApp, read the agreement fully, type your full name, draw your signature, and submit. You will then be able to view and download your signed copy.</p>
    <p><a class="btn" href="https://wa.me/923214331638?text=${encodeURIComponent("Assalam o Alaikum, I need help with signing my agreement.")}" target="_blank" rel="noopener">Get help on WhatsApp</a></p>
    <p class="muted">This service records your electronic signature and agreement details. We do not claim that every signed record is automatically legally binding in every place or situation; enforceability can depend on the applicable law and the circumstances. This is not legal advice.</p>
    <p><a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p></div>`,"Sign your agreement securely, in about two minutes, with SA Travel & Visa Consultancy and SA Tech Services."));
  return html(page("Not found","travel",`<div class="card"><h1>Page not found</h1></div>`),404);
}
export default { fetch(req,env){ return handle(req,env).catch(e=>json({error:"Server error: "+e.message},500)); } };
