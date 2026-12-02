// استيراد التلاميذ والأداءات من ملف Excel (xlsx) أو CSV مع معاينة وتحقق قبل الاعتماد
const COLS={students:['الاسم الشخصي','الاسم العائلي','المستوى الدراسي','الدوار','هاتف ولي الأمر','السائق'],payments:['الاسم الشخصي','الاسم العائلي','هاتف ولي الأمر','الشهر (YYYY-MM)','المبلغ','رقم الوصل','تاريخ الأداء']};
const S=v=>v==null?'':v instanceof Date?v.toISOString().slice(0,10):String(v).trim();
const phone=v=>{let p=S(v).replace(/[\s\-.]/g,'');if(/^[5-7]\d{8}$/.test(p))p='0'+p;return p};
const ymd=v=>v.getFullYear()+'-'+String(v.getMonth()+1).padStart(2,'0');
const monthOf=v=>{if(v instanceof Date)return ymd(v);const s=S(v),m=s.match(/^(\d{4})-(\d{1,2})$/),n=s.match(/^(\d{1,2})\/(\d{4})$/);return m?m[1]+'-'+m[2].padStart(2,'0'):n?n[2]+'-'+n[1].padStart(2,'0'):''};
const dayOf=v=>v instanceof Date?ymd(v)+'-'+String(v.getDate()).padStart(2,'0'):/^\d{4}-\d{2}-\d{2}$/.test(S(v))?S(v):today();
/* الاستيراد موحّد على XLSX فقط. */
const readRows=f=>{if(!/\.xlsx$/i.test(f.name))return Promise.reject(Object.assign(new Error('XLSX_ONLY'),{code:'XLSX_ONLY'}));return readXlsxFile(f).then(result=>{if(Array.isArray(result)&&result[0]&&Array.isArray(result[0].data))return result[0].data;return Array.isArray(result?.data)?result.data:result})};
const norm=v=>S(v).replace(/\uFEFF/g,'').replace(/\s+/g,' ').toLowerCase();
const headerScore=(row,type)=>{const h=COLS[type].map(norm);return row.reduce((n,v)=>n+(h.includes(norm(v))?1:0),0)};
function downloadExcelTemplate(){const file=ptype==='students'?'assets/template-students.xlsx':'assets/template-payments.xlsx';fetch(file).then(r=>{if(!r.ok)throw Error('template');return r.blob()}).then(blob=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=ptype==='students'?'نموذج-التلاميذ.xlsx':'نموذج-الأداءات.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}).catch(()=>toast('تعذر تنزيل نموذج Excel'))}
function checkStudents(rows){const seen=new Set();return rows.map(r=>{const fn=S(r[0]),ln=S(r[1]),level=S(r[2]),vil=S(r[3]),ph=phone(r[4]),dr=S(r[5]);let err='';
 const drv=role==='admin'?state.drivers.find(d=>d.name===dr):{id:driverId};
 if(!fn||!ln)err='الاسم ناقص';else if(!['إعدادي','ثانوي'].includes(level))err='المستوى يجب أن يكون إعدادي أو ثانوي';else if(!state.villages.includes(vil))err='دوار غير معروف';else if(!/^(0|\+212)[5-7]\d{8}$/.test(ph))err='هاتف غير صحيح';else if(!drv)err='سائق غير معروف';
 const k=[fn,ln,ph].join('|');if(!err&&(seen.has(k)||state.students.some(s=>s.active!==false&&s.firstName===fn&&s.lastName===ln&&s.guardianPhone===ph)))err='مكرر';seen.add(k);
 return{err,cells:[fn,ln,level,vil,ph,dr],data:{fn,ln,level,vil,ph,drv}}})}
function importArabic(v){return S(v).replace(/[إأآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[ًٌٍَُِّْـ]/g,'').replace(/\s+/g,' ').trim().toLowerCase()}
// توحيد الهاتف حتى تتطابق صيغ 06... و 6... و +2126... و 2126...
function importPhone(v){let p=S(v).replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^\d+]/g,'');if(/^\+212[5-7]\d{8}$/.test(p))p='0'+p.slice(4);else if(/^212[5-7]\d{8}$/.test(p))p='0'+p.slice(3);else if(/^[5-7]\d{8}$/.test(p))p='0'+p;return p}
function checkStudents(rows){const seen=new Set();return rows.map(r=>{const fn=S(r[0]),ln=S(r[1]),lv=importArabic(r[2]),level=lv.includes('اعدادي')?'إعدادي':lv.includes('ثانوي')?'ثانوي':'',vil=S(r[3]),ph=importPhone(r[4]),dr=S(r[5]);let err='';
 const drv=role==='admin'?(state.drivers.find(d=>importArabic(d.name)===importArabic(dr))||(!dr?{id:''}:null)):{id:driverId};
 if(!fn||!ln)err='الاسم ناقص';else if(!level)err='المستوى يجب أن يكون إعدادي أو ثانوي';else if(!vil)err='الدوار مطلوب';else if(ph&&!/^(0|\+212)[5-7]\d{8}$/.test(ph))err='هاتف ولي الأمر غير صحيح';else if(dr&&!drv)err='السائق غير معروف';
 const k=[importArabic(fn),importArabic(ln),ph].join('|');if(!err&&(seen.has(k)||state.students.some(s=>s.active!==false&&importArabic(s.firstName)===importArabic(fn)&&importArabic(s.lastName)===importArabic(ln)&&importPhone(s.guardianPhone)===ph)))err='تلميذ مكرر';seen.add(k);
 return{err,cells:[fn,ln,level,vil,ph,dr],data:{fn,ln,level,vil,ph,drv}}})}
function checkPayments(rows){const sm=new Set(),sr=new Set(state.payments.map(p=>p.receipt));return rows.map(r=>{const fn=S(r[0]),ln=S(r[1]),ph=importPhone(r[2]),m=monthOf(r[3]),amt=Number(S(r[4]).replace(',','.')),rc=S(r[5]),pd=dayOf(r[6]);let err='';
 const st=state.students.find(s=>canSee(s)&&importArabic(s.firstName)===importArabic(fn)&&importArabic(s.lastName)===importArabic(ln)&&importPhone(s.guardianPhone)===ph);
 if(!st)err='تلميذ غير موجود';else if(!/^\d{4}-(09|1[0-2]|0[1-6])$/.test(m))err='شهر غير صحيح أو خارج الموسم';else if(!(amt>0))err='مبلغ غير صحيح';else if(!rc)err='رقم الوصل مطلوب';
 else if(paidFor(st.id,m)||sm.has(st.id+m))err='أداء مسجل لهذا الشهر';
 if(!err){sm.add(st.id+m);sr.add(rc)}return{err,cells:[fn,ln,ph,m,amt||'',rc,pd],data:{st,m,amt,rc,pd}}})}
let pending=[],ptype='students';
const dlg=document.createElement('dialog');dlg.id='importDialog';
dlg.innerHTML=`<div class="dialog-head"><h2>استيراد من Excel</h2><button type="button" class="x" id="impClose">×</button></div><div class="form-grid"><label>نوع البيانات<select id="impType"><option value="students">التلاميذ</option><option value="payments">الأداءات</option></select></label><label>الملف (xlsx أو csv)<input id="impFile" type="file" accept=".xlsx,.csv"></label></div><p class="form-hint" id="impHint"></p><div id="impPreview" class="table-wrap"></div><div class="dialog-actions"><button type="button" class="btn btn-outline" id="impTpl">تحميل نموذج الملف</button><button type="button" class="btn btn-primary" id="impOk" disabled>اعتماد الصفوف الصالحة</button></div>`;
document.body.append(dlg);$('#impFile').accept='.xlsx';$('#impFile').closest('label').childNodes[0].textContent='الملف (xlsx فقط)';
const hint=()=>{ptype=$('#impType').value;$('#impHint').textContent='الأعمدة بالترتيب: '+COLS[ptype].join(' | ')+' — السطر الأول عناوين. اسم السائق يُكتب كما هو في التطبيق.';$('#impPreview').innerHTML='';$('#impOk').disabled=true;$('#impFile').value='';pending=[]};
$('#impType').onchange=hint;$('#impClose').onclick=()=>dlg.close();$('#impTpl').onclick=()=>downloadExcelTemplate('نموذج-'+(ptype==='students'?'التلاميذ':'الأداءات'),COLS[ptype]);
$('#impFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;
 try{const all=(await readRows(f)).filter(r=>r.some(c=>S(c)!=='')).slice(0,2001),raw=headerScore(all[0]||[],ptype)>=2?all.slice(1):all;pending=(ptype==='students'?checkStudents:checkPayments)(raw);
  if(!pending.length){$('#impPreview').innerHTML='<div class="empty">لم يتم العثور على صفوف بيانات. املأ صفاً واحداً على الأقل ثم احفظ الملف بصيغة Excel.</div>';$('#impOk').disabled=true;toast('لم يجد التطبيق صفوف بيانات في الملف');return}
  const ok=pending.filter(x=>!x.err).length;
  $('#impPreview').innerHTML=table(['#',...COLS[ptype],'الحالة'],pending.slice(0,300).map((x,i)=>[i+2,...x.cells.map(c=>escapeHtml(c)),x.err?`<span class="status unpaid">${x.err}</span>`:'<span class="status">صالح</span>']));
  $('#impOk').textContent='اعتماد '+ok+' صف صالح من '+pending.length;$('#impOk').disabled=!ok}
 catch(x){toast(x.code==='XLSX_ONLY'?'اختر ملف Excel بصيغة XLSX فقط':'تعذرت قراءة ملف XLSX؛ نزّل النموذج الجديد واستعمله ثم احفظه بصيغة XLSX')}};
$('#impOk').onclick=()=>{const by=role==='admin'?'رئيس الجمعية':driverName(driverId),now=new Date().toISOString(),good=pending.filter(x=>!x.err);
  good.forEach(x=>{const d=x.data;if(ptype==='students'){const s={id:crypto.randomUUID(),code:'⏳ بانتظار المزامنة',firstName:d.fn,lastName:d.ln,level:d.level,village:d.vil,guardianPhone:d.ph,school:'ثانوية المسيرة الخضراء',registrationDate:today(),driverId:d.drv.id,createdAt:now,addedBy:by,active:true};state.students.push(s);queueOp('student',s)}
  else{const p={id:crypto.randomUUID(),studentId:d.st.id,month:d.m,receipt:d.rc,amount:d.amt,paidAt:d.pd,driverId:d.st.driverId,recordedBy:by,createdAt:now};state.payments.push(p);queueOp('payment',p)}});
 log('استيراد Excel',good.length+' '+(ptype==='students'?'تلميذ':'أداء'));save();dlg.close();toast('تم استيراد '+good.length+' صفاً'+(pending.length>good.length?'، وتجاهل '+(pending.length-good.length)+' بخطأ':'')+'، وسيُرسل عند توفر الإنترنت')};
[['#exportStudents','students'],['#addPaymentBtn','payments']].forEach(([sel,t])=>{const b=document.createElement('button');b.className='btn btn-outline';b.textContent='📥 استيراد Excel';b.onclick=()=>{$('#impType').value=t;hint();dlg.showModal()};$(sel).after(b)});
