'use strict';
const assert=require('node:assert/strict'),D=require('../date-fields');
for(const [iso,text] of [['2026-12-02','02/12/2026'],['2026-01-12','12/01/2026'],['2028-02-29','29/02/2028'],['2026-12-31','31/12/2026'],['2027-01-01','01/01/2027'],['1900-01-01','01/01/1900'],['2199-12-31','31/12/2199']]){assert.equal(D.format(iso),text);assert.equal(D.parse(text),iso);}
for(const text of ['31/02/2026','29/02/2027','31/04/2026','02/13/2026','00/12/2026','12/00/2026','2026-12-02','12/02/26','01/01/1899','01/01/2200','abc'])assert.equal(D.parse(text),null,text);
assert.equal(D.parse(' 2/12/2026 '),'2026-12-02');assert.equal(D.parse(''), '');assert.equal(D.format(''),'');
assert.equal(D.parse('02/12/2026 17:30',true),'2026-12-02T17:30');assert.equal(D.format('2026-12-02T17:30'),'02/12/2026 17:30');assert.equal(D.parse('02/12/2026 24:00',true),null);assert.equal(D.parse('02/12/2026 17:60',true),null);
assert.equal(D.format('2026-12-02T17:30:25.123'),'02/12/2026 17:30:25.123');assert.equal(D.parse('02/12/2026 17:30:25.123',true),'2026-12-02T17:30:25.123');assert.equal(D.parse('02/12/2026 17:30:61',true),null);
// Execute the production controller against a DOM fixture with native value semantics.
let doc,focused=null,picker=0,observer;
class Element{
 constructor(tag){this.tagName=tag.toUpperCase();this.nodeType=1;this.children=[];this.attrs={};this.dataset={};this.className='';this.listeners={};this.disabled=false;this.readOnly=false;this.required=false;this.type='';this._custom='';this._value='';this.id='';this.classList={add:c=>{if(!this.className.split(' ').includes(c))this.className+=' '+c;},remove:c=>this.className=this.className.split(' ').filter(x=>x!==c).join(' '),toggle:(c,on)=>on?this.classList.add(c):this.classList.remove(c)};}
 get value(){return this._value;}set value(v){this._value=String(v);}
 get valueAsDate(){return this._value?new Date(this._value+'T00:00Z'):null;}set valueAsDate(v){this._value=v.toISOString().slice(0,10);}
 get valueAsNumber(){return Date.parse(this._value);}set valueAsNumber(v){this._value=new Date(v).toISOString().slice(0,10);}
 get validationMessage(){return this.disabled?'':this._custom||(this.required&&!this.value?'Required':this.value&&this.getAttribute('min')&&this.value<this.getAttribute('min')?'Too early':this.value&&this.getAttribute('max')&&this.value>this.getAttribute('max')?'Too late':'');}
 setCustomValidity(v){this._custom=v;}reportValidity(){return !this.validationMessage;}
 setAttribute(k,v){this.attrs[k]=String(v);}getAttribute(k){return this.attrs[k]??null;}removeAttribute(k){delete this.attrs[k];}
 addEventListener(t,f){(this.listeners[t]??=[]).push(f);}dispatchEvent(e){e.target=this;for(const f of this.listeners[e.type]||[])f(e);return !e.defaultPrevented;}
 append(...nodes){for(const n of nodes){if(n.parentElement)n.parentElement.children=n.parentElement.children.filter(x=>x!==n);n.parentElement=this;this.children.push(n);}}
 before(n){const parent=this.parentElement,index=parent.children.indexOf(this);parent.children.splice(index,0,n);n.parentElement=parent;}
 matches(q){return q.split(',').some(s=>{if(s==='label')return this.tagName==='LABEL';if(s.startsWith('input'))return this.tagName==='INPUT'&&(s.includes('.qjl-date-native')?this.className.includes('qjl-date-native'):s.includes('datetime-local')?this.type==='datetime-local':s.includes('date')?this.type==='date':true);if(s.startsWith('.'))return this.className.split(' ').includes(s.slice(1));return false;});}
 closest(q){let n=this;while(n){if(n.matches(q))return n;n=n.parentElement;}return null;}
 querySelectorAll(q){return this.children.flatMap(c=>[...(c.matches(q)?[c]:[]),...c.querySelectorAll(q)]);}querySelector(q){return this.querySelectorAll(q)[0];}
 focus(){focused=this;}getClientRects(){return this.disabled?[]:[{}];}showPicker(){picker++;}click(){this.dispatchEvent(event('click'));}
}
function event(type){return {type,preventDefault(){this.defaultPrevented=true;},stopPropagation(){},stopImmediatePropagation(){this.stopped=true;}};}
const root=new Element('html'),label=new Element('label'),native=new Element('input'),week=new Element('input');native.type=week.type='date';native.id='exampleDate';week.id='bulkWeek';native.value='2026-12-02';label.htmlFor=native.id;label.textContent='Từ ngày';root.append(label,week);label.append(native);
doc={nodeType:9,documentElement:root,createElement:t=>new Element(t),querySelectorAll:q=>root.querySelectorAll(q),listeners:{},addEventListener(t,f){this.listeners[t]=f;}};
doc.defaultView={HTMLInputElement:Element,Event:class{constructor(type){Object.assign(this,event(type));}},MutationObserver:class{constructor(f){observer=f;}observe(){}},queueMicrotask:f=>f()};
const controller=D.install(doc),wrap=native.parentElement,text=wrap.children[0],button=wrap.children[1];assert.equal(text.value,'02/12/2026');assert.equal(label.htmlFor,text.id);assert.equal(week.parentElement,root,'Week range keeps its existing overlay');assert.equal(root.querySelectorAll('input.qjl-date-native').length,1);
native.value='2027-01-12';assert.equal(text.value,'12/01/2027');native.valueAsDate=new Date('2028-02-29T00:00Z');assert.equal(text.value,'29/02/2028');
let changed=0;native.addEventListener('change',()=>changed++);text.value='31/02/2026';text.dispatchEvent(event('change'));assert.equal(native.value,'');assert(text.validationMessage);assert.equal(changed,0);
text.value='2/12/2026';text.dispatchEvent(event('change'));assert.equal(native.value,'2026-12-02');assert.equal(text.value,'02/12/2026');assert.equal(changed,1);assert.equal(text.validationMessage,'');
native.setAttribute('min','2026-12-01');text.value='30/11/2026';text.dispatchEvent(event('change'));assert.equal(text.validationMessage,'Too early');assert.equal(changed,1);
native.value='2026-12-02';native.disabled=true;observer([{type:'attributes',target:native,attributeName:'disabled'}]);assert(text.disabled);assert(button.disabled);native.disabled=false;observer([{type:'attributes',target:native,attributeName:'disabled'}]);button.dispatchEvent(event('click'));assert.equal(picker,1);native.focus({preventScroll:true});assert.equal(focused,text);
native._value='2027-01-12';native.dispatchEvent(event('change'));assert.equal(text.value,'12/01/2027','Native picker change refreshes presentation');
text.value='31/02/2026';text.dispatchEvent(event('input'));const submit=event('submit');submit.target=root;doc.listeners.submit(submit);assert(submit.defaultPrevented);assert.equal(focused,text);
native._value='2026-12-02';doc.listeners.reset({target:root});assert.equal(text.value,'02/12/2026');assert.equal(text.validationMessage,'');
const dynamic=new Element('input');dynamic.type='date';dynamic.value='2027-03-14';root.append(dynamic);observer([{type:'childList',addedNodes:[dynamic]}]);assert.equal(dynamic.parentElement.children[0].value,'14/03/2027');controller.enhance(dynamic);assert.equal(root.querySelectorAll('input.qjl-date-native').length,2,'No double enhancement');
console.log('PASS date presentation: DD/MM/YYYY round-trip, day/month ambiguity, leap/invalid/range/datetime validation, ISO model preserved, native picker, programmatic setters, events, disabled, dynamic fields, labels and idempotence.');
