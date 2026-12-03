// طبقة تسجيل الدخول والمزامنة مع Google Sheets. ضع رابط تطبيق الويب هنا:
const API_URL='https://script.google.com/macros/s/AKfycbwZY73mXnCmNMQqw-anqzx2ZqEZuLH6Q3ol7SOM1LxfjAzn35uKKdQAgJqwAIgKRdJm/exec';
const SES_KEY='tasnoul_session';let session=JSON.parse(localStorage.getItem(SES_KEY)||'null'),syncing=false;
let installEvent=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e});
$('#installApp')?.addEventListener('click',async()=>{if(!installEvent){toast('من قائمة المتصفح اختر إضافة إلى الشاشة الرئيسية');return}installEvent.prompt();await installEvent.userChoice;installEvent=null});
window.addEventListener('appinstalled',()=>{$('#installApp')?.classList.add('hidden');toast('تم تثبيت التطبيق على الهاتف')});
const call=b=>fetch(API_URL,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(b)}).then(r=>r.json());
function persist(){localStorage.setItem(DB_KEY,JSON.stringify(state))}
function applyLocal(o){const d=o.data;if(o.type==='student')state.students.push(d);else if(o.type==='payment')state.payments.push(d);
 else if(o.type==='cancel_payment')state.payments=state.payments.filter(p=>p.id!==d.id);
 else if(o.type==='update_student'){const s=state.students.find(x=>x.id===d.id);if(s)Object.assign(s,d)}
 else if(o.type==='delete_student'){state.students=state.students.filter(s=>s.id!==d.id);state.payments=state.payments.filter(p=>p.studentId!==d.id);state.messages=(state.messages||[]).filter(m=>m.studentId!==d.id)}
 else if(o.type==='message')state.messages=(state.messages||[]).concat(d);
 else if(o.type==='delete_message')state.messages=(state.messages||[]).filter(m=>m.id!==d.id);
 else if(o.type==='leave'){const s=state.students.find(x=>x.id===d.id);if(s){s.active=false;s.leftAt=d.leftAt;s.leftReason=d.leftReason}}
 else if(o.type==='settings'){if(d.villages)state.villages=d.villages;if(d.fee!=null)state.fee=d.fee}}
function queueOp(type,data){(state.outbox=state.outbox||[]).push({opId:crypto.randomUUID(),type,data})}
const _save=save;save=function(){_save();badge();sync()};
function badge(){const n=(state.outbox||[]).length,t=state.lastSync?new Date(state.lastSync).toLocaleString('ar-MA'):'لم تتم بعد';
 $('#network').textContent=(navigator.onLine?'متصل':'غير متصل')+' · بانتظار المزامنة: '+n+' · آخر مزامنة: '+t}
async function sync(){if(syncing||!session||!navigator.onLine)return;syncing=true;
 try{const r=await call({token:session.token,ops:(state.outbox||[]).slice(0,25)});
  if(r.error==='auth'){logout(true);return}if(r.error)throw r.error;
  const done=new Set(r.results.map(x=>x.opId));state.outbox=state.outbox.filter(o=>!done.has(o.opId));
  state.students=r.students;state.payments=r.payments;state.drivers=r.drivers;if(r.logs)state.logs=r.logs;state.lastSync=r.at;
  state.villages=r.villages;state.fee=r.fee;state.messages=r.messages||[];state.outbox.forEach(applyLocal);
  persist();render();badge();if(state.outbox.length&&r.results.some(x=>x.ok))setTimeout(sync,300);const bad=r.results.filter(x=>!x.ok);if(bad.length)toast('رُفضت '+bad.length+' عملية: '+bad[0].msg)}
 catch(e){}finally{syncing=false}}
function logout(force){if(!force&&(state.outbox||[]).length&&!confirm('توجد عمليات لم تتم مزامنتها وستضيع إن خرجت الآن. متابعة؟'))return;
 localStorage.removeItem(SES_KEY);session=null;showLogin()}
function showLogin(){let d=$('#login');if(!d){d=document.createElement('div');d.id='login';d.style.cssText='position:fixed;inset:0;background:#f4f7f6;z-index:99;display:grid;place-items:center;padding:16px';
 d.innerHTML='<form style="background:#fff;padding:24px;border-radius:14px;width:min(360px,100%);display:grid;gap:12px;box-shadow:0 4px 20px #0002"><img src="assets/logo.png" alt="" style="width:110px;margin:auto"><h2 style="text-align:center">نظام تدبير النقل المدرسي</h2><small style="text-align:center">جمعية تسنولت للتنمية الاجتماعية</small><input name="u" placeholder="اسم المستخدم" required autocomplete="username"><input name="p" type="password" inputmode="numeric" placeholder="الرمز السري" required autocomplete="current-password"><button class="btn btn-primary">دخول</button><small id="loginMsg" style="color:#b00"></small></form>';
 document.body.append(d);d.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),m=$('#loginMsg');
  if(!navigator.onLine){m.textContent='أول دخول يتطلب اتصالاً بالإنترنت';return}
  try{const r=await call({action:'login',username:f.get('u').trim().toLowerCase(),pin:f.get('p')});if(r.error){m.textContent=r.error;return}
   if(!state.owner||state.owner!==r.user.username)state={students:[],payments:[],logs:[],drivers:[],villages:state.villages,seq:1,outbox:[],owner:r.user.username};
   session=r;localStorage.setItem(SES_KEY,JSON.stringify(r));d.remove();await sync();enter()}catch(x){m.textContent='تعذر الاتصال بالخادم'}}}}
function enter(){role=session.user.role;driverId=session.user.driverId;applyRole();badge()}
$('#roleBtn').textContent='خروج';$('#roleBtn').onclick=()=>logout();
['online','offline'].forEach(ev=>window.addEventListener(ev,()=>{badge();sync()}));setInterval(sync,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
session?(enter(),sync()):showLogin();
