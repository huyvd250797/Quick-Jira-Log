'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const events={},timers=[],nodes=new Map(),dialog={open:true,tagName:'DIALOG',querySelectorAll:()=>[input]};
function element(){return {dataset:{},children:[],attrs:{},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},append(n){this.children.push(n);},replaceChildren(){this.children=[];},remove(){this.removed=true;},querySelector(q){return this.children.find(x=>x.tagName==='BUTTON')||null;}};}
const parent=element();parent.querySelector=()=>parent.list?.removed?null:parent.list;
const input={...element(),id:'subtaskFilterReporter',value:'',isConnected:true,parentElement:parent,setCustomValidity(s){this.error=s;},reportValidity(){this.reported=true;},focus(){},closest(q){return q==='dialog'?dialog:null;},after(n){parent.list=n;},dispatchEvent(){}};
nodes.set(input.id,input);let calls=0;
const context={window:{},state:{user:{username:'fixture'}},document:{addEventListener(k,fn){(events[k]||=[]).push(fn);},getElementById:id=>nodes.get(id),createElement(t){return {...element(),tagName:t.toUpperCase()};}},setTimeout(fn){timers.push(fn);return timers.length;},clearTimeout(){},WeakMap,Set,URLSearchParams,Event:class{},api:async()=>{calls++;return {users:[{username:'huyvd',displayName:'Huy Võ Đức'}]};}};
vm.createContext(context);vm.runInContext(fs.readFileSync('people-autocomplete.js','utf8'),context);
const run=(name,target)=>events[name].forEach(fn=>fn({target}));
(async()=>{
 input.value='huy';run('input',input);assert(!context.window.QuickPeople.validate(dialog));await timers.pop()();await new Promise(r=>setImmediate(r));assert.equal(calls,1);assert.equal(parent.list.children[0].textContent,'Huy Võ Đức · huyvd');parent.list.children[0].onclick();assert.equal(input.value,'huyvd');assert(context.window.QuickPeople.validate(dialog));
 input.value='other';run('input',input);assert(!context.window.QuickPeople.validate(dialog),'Editing invalidates prior selection');context.state.user={username:'another'};await timers.pop()();assert.equal(calls,1,'Pending lookup isolated from account switch');
 input.value='';run('input',input);assert(context.window.QuickPeople.validate(dialog),'Empty optional field permitted');
 const html=fs.readFileSync('index.html','utf8'),app=fs.readFileSync('app.js','utf8'),picker=fs.readFileSync('subtask-quick.js','utf8');assert(!html.includes('Tạo subtask nhanh'));assert(!html.includes('Tiến độ giờ thường'));assert(picker.includes("b.className='primary subtask-dashboard-entry'"));assert(picker.includes('QuickPeople.validate(dialog)'));assert(app.includes("$('filterLoadProgress').hidden=true"));
 console.log('People autocomplete: real delegated input/debounce, visible name+username options, selected identity, editing invalidation, account guard and optional blank; renamed labels, primary action and completed progress hide passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
