/* Locale-independent presentation. The original native fields remain the ISO data contract. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 else{root.QuickJiraDateFields=api;api.install(root.document);}
})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 function parse(text,datetime=false){
  if(!String(text).trim())return '';
  const m=String(text).trim().match(datetime?/^(\d{1,2})\/(\d{1,2})\/(\d{4})[ T](\d{1,2}):(\d{2})(?::(\d{2})(\.\d{1,3})?)?$/:/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if(!m)return null;
  const [,d,mon,y,h='0',minute='0',seconds,fraction='']=m,year=Number(y),month=Number(mon),day=Number(d);
  if(year<1900||year>2199||month<1||month>12||day<1||day>new Date(Date.UTC(year,month,0)).getUTCDate()||Number(h)>23||Number(minute)>59||seconds!==undefined&&Number(seconds)>59)return null;
  return `${y}-${mon.padStart(2,'0')}-${d.padStart(2,'0')}`+(datetime?'T'+h.padStart(2,'0')+':'+minute+(seconds!==undefined?':'+seconds+fraction:''):'');
 }
 function format(value){
  const m=String(value||'').match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(\.\d+)?)?)?$/);
  return m?`${m[3]}/${m[2]}/${m[1]}`+(m[4]?' '+m[4]+':'+m[5]+(m[6]?':'+m[6]+(m[7]||''):''):''):'';
 }
 function install(doc){
  const win=doc.defaultView,controls=new WeakMap();let serial=0;
  function enhance(native){
   // Bulk week already presents a formatted date range over a native calendar hit target.
   if(controls.has(native)||native.id==='bulkWeek'||!['date','datetime-local'].includes(native.type)||native.closest('.qjl-date-control'))return;
   const datetime=native.type==='datetime-local',wrap=doc.createElement('span'),text=doc.createElement('input'),button=doc.createElement('button');
   wrap.className='qjl-date-control';wrap.dataset.dateSource=native.id||'dynamic';
   text.type='text';text.className=native.className+' qjl-date-display';text.id=(native.id||'qjl-date-'+(++serial))+'-display';
   text.placeholder=datetime?'DD/MM/YYYY HH:mm':'DD/MM/YYYY';text.autocomplete='off';text.spellcheck=false;text.maxLength=datetime?23:10;
   const labels=[...doc.querySelectorAll('label')].filter(label=>label.htmlFor===native.id&&native.id);
   for(const label of labels)label.htmlFor=text.id;
   const label=native.getAttribute('aria-label')||labels[0]?.textContent.trim()||native.closest('label')?.textContent.trim()||'Ngày';
   text.setAttribute('aria-label',label+' ('+text.placeholder+')');
   if(native.getAttribute('aria-describedby'))text.setAttribute('aria-describedby',native.getAttribute('aria-describedby'));
   button.type='button';button.className='qjl-date-picker';button.setAttribute('aria-label','Mở lịch: '+label);button.title='Chọn ngày';
   button.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 3v4M17 3v4M4 10h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>';
   native.before(wrap);wrap.append(text,button,native);native.classList.add('qjl-date-native');native.tabIndex=-1;native.setAttribute('aria-hidden','true');native.lang='vi-VN';
   const proto=win.HTMLInputElement.prototype,value=Object.getOwnPropertyDescriptor(proto,'value');
   let editing=false;
   function attributes(){text.disabled=button.disabled=native.disabled;text.readOnly=native.readOnly;button.disabled||=native.readOnly;text.required=native.required;const invalid=native.getAttribute('aria-invalid');if(invalid)text.setAttribute('aria-invalid',invalid);else if(!text.validationMessage)text.removeAttribute('aria-invalid');}
   function sync(){text.value=format(value.get.call(native));text.setCustomValidity('');text.removeAttribute('aria-invalid');wrap.classList.remove('is-invalid');attributes();}
   function assign(v){value.set.call(native,v);if(!editing){native.setCustomValidity('');sync();}}
   Object.defineProperty(native,'value',{configurable:true,get(){return value.get.call(this);},set:assign});
   for(const property of ['valueAsDate','valueAsNumber']){const descriptor=Object.getOwnPropertyDescriptor(proto,property);if(descriptor?.set)Object.defineProperty(native,property,{configurable:true,get(){return descriptor.get.call(this);},set(v){descriptor.set.call(this,v);native.setCustomValidity('');sync();}});}
   // Existing app focus calls should land on the visible editable representation.
   native.focus=options=>text.focus(options);
   function commit(normalize=false,notify=false){
    const parsed=parse(text.value,datetime);editing=true;assign(parsed===null?'':parsed);editing=false;
    native.setCustomValidity('');let error=parsed===null?'Nhập ngày hợp lệ theo '+text.placeholder+'.':native.validationMessage;
    text.setCustomValidity(error);native.setCustomValidity(error);
    wrap.classList.toggle('is-invalid',!!error);if(error)text.setAttribute('aria-invalid','true');else text.removeAttribute('aria-invalid');
    if(!error){if(normalize)text.value=format(parsed);if(notify)native.dispatchEvent(new win.Event('change',{bubbles:true}));}
    return !error;
   }
   text.addEventListener('input',event=>{event.stopPropagation();if(commit())native.dispatchEvent(new win.Event('input',{bubbles:true}));});
   text.addEventListener('change',event=>{event.stopPropagation();commit(true,true);});
   text.addEventListener('blur',()=>commit(true,false));
   text.addEventListener('keydown',event=>{if(event.key==='ArrowDown'&&event.altKey){event.preventDefault();openPicker();}});
   function openPicker(){if(native.disabled||native.readOnly)return;try{if(native.showPicker)native.showPicker();else native.click();}catch{text.focus();}}
   button.addEventListener('click',openPicker);
   native.addEventListener('input',()=>{if(!editing){native.setCustomValidity('');sync();}});
   native.addEventListener('change',()=>{native.setCustomValidity('');sync();});
   native.addEventListener('invalid',event=>{event.preventDefault();commit();text.focus();text.reportValidity();});
   controls.set(native,{text,sync,commit});sync();
  }
  function scan(scope){if(scope.nodeType!==1&&scope!==doc)return; if(scope.matches?.('input[type="date"],input[type="datetime-local"]'))enhance(scope);scope.querySelectorAll?.('input[type="date"],input[type="datetime-local"]').forEach(enhance);}
  scan(doc);
  new win.MutationObserver(changes=>{for(const change of changes){if(change.type==='childList')change.addedNodes.forEach(scan);else{const control=controls.get(change.target);if(control){if(change.attributeName==='value')control.sync();else{const n=change.target;if(change.attributeName==='aria-describedby'){const v=n.getAttribute('aria-describedby');if(v)control.text.setAttribute('aria-describedby',v);else control.text.removeAttribute('aria-describedby');}if(change.attributeName==='aria-invalid'){const v=n.getAttribute('aria-invalid');if(v)control.text.setAttribute('aria-invalid',v);else control.text.removeAttribute('aria-invalid');}control.text.disabled=n.disabled;control.text.readOnly=n.readOnly;control.text.required=n.required;if(change.attributeName==='min'||change.attributeName==='max')control.commit();const b=n.parentElement.querySelector('.qjl-date-picker');b.disabled=n.disabled||n.readOnly;}}else scan(change.target);}}}).observe(doc.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['type','disabled','readonly','required','min','max','value','aria-invalid','aria-describedby']});
  doc.addEventListener('reset',event=>win.queueMicrotask(()=>event.target.querySelectorAll('input.qjl-date-native').forEach(n=>{n.setCustomValidity('');controls.get(n)?.sync();})),true);
  doc.addEventListener('submit',event=>{for(const n of event.target.querySelectorAll('input.qjl-date-native')){const control=controls.get(n);if(!n.disabled&&n.getClientRects().length&&!control.commit()){event.preventDefault();event.stopImmediatePropagation();control.text.focus();control.text.reportValidity();break;}}},true);
  return {enhance};
 }
 return {parse,format,install};
});
