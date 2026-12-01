// التقرير السنوي لمراقبة أداء واجبات النقل المدرسي (للرئيس فقط) – A4 أفقي RTL
// الخلية الأساسية في هذا التقرير هي «رقم الوصل»: يوضع في خانة الشهر الذي أُدّي عنه ويُبرز بالخط الغليظ واللون.
const AR_MONTHS=[['09','شتنبر'],['10','أكتوبر'],['11','نونبر'],['12','دجنبر'],['01','يناير'],['02','فبراير'],['03','مارس'],['04','أبريل'],['05','ماي'],['06','يونيو']];
let arPicked=false;
// توحيد صيغة الشهر إلى YYYY-MM مهما كانت طريقة حفظها (2026-9، 09/2026، تاريخ كامل، Date من Sheets…)
function normMonth(v){v=String(v==null?'':v).trim();let m;
 if(m=v.match(/^(\d{4})[-\/.](\d{1,2})(?:[-\/.]\d{1,2})?(?:[T\s].*)?$/))return m[1]+'-'+m[2].padStart(2,'0');
 if(m=v.match(/^(\d{1,2})[-\/.](\d{4})$/))return m[2]+'-'+m[1].padStart(2,'0');
 const d=new Date(v);return isNaN(d)?v:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
const seasonOf=m=>{const y=+m.slice(0,4),k=+m.slice(5,7);return k>=9?y:y-1};
function driverInfo(id){const d=state.drivers.find(x=>x.id===id)||{};return{name:d.name||'غير محدد',truck:d.truck||'',phone:d.phone||''}}
function arSeasons(){const n=new Date(),cur=n.getMonth()>=8?n.getFullYear():n.getFullYear()-1,set=new Set([cur-2,cur-1,cur,cur+1]);
 let last='';state.payments.forEach(p=>{const m=normMonth(p.month);if(/^\d{4}-\d{2}$/.test(m)){set.add(seasonOf(m));if(m>last)last=m}});
 return{years:[...set].sort(),def:last?seasonOf(last):cur}}
function arInit(){const{years,def}=arSeasons(),sel=$('#arSeason'),sig=years.join(',');
 if(sel.dataset.sig!==sig){const old=sel.value;sel.innerHTML=years.map(y=>`<option value="${y}">${y}-${y+1}</option>`).join('');sel.dataset.sig=sig;sel.value=old&&arPicked?old:def}
 if(!arPicked)sel.value=def;arVals()}
function arVals(){const k=$('#arKind').value,v=$('#arVal'),old=v.value;v.classList.toggle('hidden',k==='all');
 v.innerHTML=k==='village'?state.villages.map(x=>`<option>${escapeHtml(x)}</option>`).join(''):k==='driver'?state.drivers.map(d=>`<option value="${d.id}">${escapeHtml(d.name)}</option>`).join(''):'';if(old)v.value=old}
function annual(){if(role!=='admin')return;arInit();const sy=+$('#arSeason').value,k=$('#arKind').value,val=$('#arVal').value;
 const keys=AR_MONTHS.map(([m])=>`${+m>=9?sy:sy+1}-${m}`);
 const list=state.students.filter(s=>k==='village'?s.village===val:k==='driver'?s.driverId===val:true).sort((a,b)=>fullName(a).localeCompare(fullName(b),'ar'));
 const pay={},odd={};
 state.payments.forEach(p=>{const m=normMonth(p.month),r=String(p.receipt==null?'':p.receipt).trim();
  if(/^\d{4}-\d{2}$/.test(m)){const key=p.studentId+'|'+m;if(!pay[key])pay[key]=r}else(odd[p.studentId]=odd[p.studentId]||[]).push('وصل '+r+' (شهر غير مفهوم: '+m+')')});
 const tot=keys.map(()=>0);
 const body=list.map((s,i)=>{const cells=keys.map((m,j)=>{const r=pay[s.id+'|'+m];if(!r)return'<td></td>';tot[j]++;return`<td class="rc">${escapeHtml(r)}</td>`}).join('');
  const note=[s.active===false?'متوقف'+(s.leftAt?' منذ '+String(s.leftAt).slice(0,10):''):'',...(odd[s.id]||[])].filter(Boolean).join(' – ');
  return`<tr><td>${i+1}</td><td class="nm">${escapeHtml(fullName(s))}</td>${cells}<td class="nt">${escapeHtml(note)}</td></tr>`});
 while(body.length<18)body.push(`<tr><td>${body.length+1}</td><td></td>${keys.map(()=>'<td></td>').join('')}<td></td></tr>`);
 body.push(`<tr class="tot"><td colspan="2">عدد الوصولات المؤداة</td>${tot.map(n=>`<td>${n||''}</td>`).join('')}<td></td></tr>`);
 let sub='';
 if(k==='village')sub='الدوار: '+val;
 else if(k==='driver'){const d=driverInfo(val);sub='السائق: '+d.name+(d.truck?' – رقم الشاحنة: <bdi>'+escapeHtml(d.truck)+'</bdi>':'')+(d.phone?' – الهاتف: <span class="ltr">'+escapeHtml(d.phone)+'</span>':'')}
 const season=`<span class="ltr">${sy}-${sy+1}</span>`;
 $('#annualSheet').innerHTML=`<div class="ar-head"><img src="assets/logo.png" alt="شعار الجمعية"><div class="ar-titles"><div class="org">جمعية تسنولت للتنمية الاجتماعية والثقافية والرياضية</div><div class="ttl">جدول مراقبة أداء واجبات النقل المدرسي ${k==='village'?'':'الخاص بالتلاميذ '}عن الموسم الدراسي ${season}</div>${sub?`<div class="sub">${sub}</div>`:''}</div><div class="ar-side"></div></div>
 <table><thead><tr><th style="width:4%">الرقم</th><th style="width:18%">الاسم الكامل</th>${AR_MONTHS.map(m=>`<th>${m[1]}</th>`).join('')}<th style="width:11%">ملاحظات</th></tr></thead><tbody>${body.join('')}</tbody></table><div class="ar-foot">الأرقام المكتوبة داخل خانات الأشهر هي أرقام وصولات الأداء.</div>`}
const _render2=render;render=function(){_render2();if($('#annual')&&!$('#annual').classList.contains('hidden'))annual()};
$('#arSeason').addEventListener('change',()=>{arPicked=true;annual()});$('#arVal').addEventListener('change',annual);$('#arKind').addEventListener('change',()=>{arVals();annual()});
$('#arPrint').onclick=()=>{document.body.classList.add('pa');window.print()};window.addEventListener('afterprint',()=>document.body.classList.remove('pa'));
const _applyRole=applyRole;applyRole=function(){_applyRole();document.body.classList.toggle('is-driver',role==='driver')};
