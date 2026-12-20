'use strict';
window.QuickPeople=(()=>{
 const timers=new WeakMap(),sequences=new WeakMap(),bindings={jiraPersonQuery:'jiraPersonFindBtn',jiraEpicPersonQuery:'jiraEpicPersonFind',jiraEditPersonQuery:'jiraEditPersonFindBtn',jiraCreateUserQuery:'jiraCreateUserFindBtn',jiraCreateReporterQuery:'jiraCreateReporterFind'};
 const custom=new Set(['subtaskFilterReporter','subtaskFilterAssignee']);
 const account=()=>state.user;
 function validate(root){for(const input of root.querySelectorAll('input[data-person-dirty]'))if(!input.disabled&&!input.readOnly&&!input.closest('[hidden]')&&input.value.trim()&&input.dataset.personDirty==='true'){input.setCustomValidity('Hãy chọn nhân sự từ danh sách gợi ý.');input.reportValidity();input.focus();return false;}return true;}
 function clear(input){input.dataset.personDirty='false';input.setCustomValidity('');}
 function hide(input){input.parentElement.querySelector('.people-suggestions')?.remove();input.setAttribute('aria-expanded','false');}
 async function suggest(input,seq,who,q){
  const dialog=input.closest('dialog');if(!dialog?.open||account()!==who||input.value.trim()!==q||sequences.get(input)!==seq)return;
  hide(input);const list=document.createElement('div');list.className='people-suggestions';list.setAttribute('role','listbox');list.id=input.id+'-suggestions';input.after(list);input.setAttribute('aria-controls',list.id);input.setAttribute('aria-expanded','true');list.textContent='Đang tìm nhân sự…';
  try{const data=await api('/api?'+new URLSearchParams({action:'calendar-users',query:q}),{silentBusy:true});if(!dialog.open||account()!==who||input.value.trim()!==q||sequences.get(input)!==seq){list.remove();return;}
   list.replaceChildren();for(const person of data.users||[]){const username=person.username||person.name||person.key;if(!username)continue;const b=document.createElement('button');b.type='button';b.className='people-suggestion';b.setAttribute('role','option');b.textContent=(person.displayName||username)+' · '+username;b.onclick=()=>{input.value=username;clear(input);hide(input);input.dispatchEvent(new Event('change',{bubbles:true}));input.focus();};list.append(b);}if(!list.children.length)list.textContent='Không tìm thấy nhân sự phù hợp.';
  }catch(e){if(dialog.open&&sequences.get(input)===seq)list.textContent=e.message;}
 }
 document.addEventListener('input',e=>{const input=e.target;if(!custom.has(input.id)&&!bindings[input.id])return;
  clearTimeout(timers.get(input));const seq=(sequences.get(input)||0)+1;sequences.set(input,seq);const who=account(),q=input.value.trim();input.dataset.personDirty=q?'true':'false';input.setCustomValidity(q?'Hãy chọn nhân sự từ danh sách gợi ý.':'');
  if(custom.has(input.id)){input.removeAttribute('list');input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');hide(input);}
  if(!custom.has(input.id)){const ids={jiraPersonQuery:'jiraPersonResults',jiraEpicPersonQuery:'jiraEpicPeople',jiraEditPersonQuery:'jiraEditPeople',jiraCreateUserQuery:'jiraCreateUsers',jiraCreateReporterQuery:'jiraCreateReporters'};document.getElementById(ids[input.id])?.replaceChildren();}
  if(q.length<2)return;
  let attempts=0;const run=()=>{if(!input.isConnected||!input.closest('dialog')?.open||account()!==who||input.value.trim()!==q||sequences.get(input)!==seq)return;if(custom.has(input.id))return void suggest(input,seq,who,q);const button=document.getElementById(bindings[input.id]);if(button?.disabled){if(++attempts<20)timers.set(input,setTimeout(run,200));return;}button?.click();};timers.set(input,setTimeout(run,300));
 });
 document.addEventListener('click',e=>{const me=e.target.closest('#jiraCreateAssignMeBtn,#jiraEditUnassignBtn');if(me){const id=me.id==='jiraCreateAssignMeBtn'?'jiraCreateUserQuery':'jiraEditPersonQuery';const input=document.getElementById(id);if(input)clear(input);}
 const option=e.target.closest('.jira-person-option');if(option){for(const input of option.closest('dialog')?.querySelectorAll('input[data-person-dirty]')||[])clear(input);return;}
 const button=e.target.closest('button');if(!button||!/(Review|Continue|Confirm|subtaskQuickFind)/.test(button.id))return;const dialog=button.closest('dialog');if(dialog&&!validate(dialog)){e.preventDefault();e.stopImmediatePropagation();}
 },true);
 document.addEventListener('submit',e=>{if(!validate(e.target)){e.preventDefault();e.stopImmediatePropagation();}},true);
 document.addEventListener('keydown',e=>{const input=e.target;if(!custom.has(input.id))return;const list=input.parentElement.querySelector('.people-suggestions');if(e.key==='Escape'){hide(input);return;}if(e.key==='ArrowDown'&&list){e.preventDefault();list.querySelector('button')?.focus();}});
 document.addEventListener('close',e=>{if(e.target.tagName==='DIALOG')for(const input of e.target.querySelectorAll('input[data-person-dirty]')){clearTimeout(timers.get(input));sequences.set(input,(sequences.get(input)||0)+1);hide(input);clear(input);}},true);
 function reset(root){for(const input of root.querySelectorAll('input[data-person-dirty]')){clearTimeout(timers.get(input));sequences.set(input,(sequences.get(input)||0)+1);hide(input);clear(input);}}
 return {validate,reset};
})();
