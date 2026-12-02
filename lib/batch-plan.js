(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./work-holidays'):root.QuickJiraWorkHolidays);if(typeof module==='object'&&module.exports)module.exports=api;else root.QuickJiraBatchPlan=api;})(typeof globalThis!=='undefined'?globalThis:this,H=>{
 'use strict';
 const minute=v=>typeof v==='number'?v:/^\d{2}:\d{2}$/.test(v||'')?Number(v.slice(0,2))*60+Number(v.slice(3)):NaN;
 const time=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
 const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')&&!isNaN(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
 function days(date,mode){if(!validDate(date))throw Error('Ngày không hợp lệ.');if(mode==='day')return [date];if(mode!=='week')throw Error('Chế độ không hợp lệ.');const d=new Date(date+'T12:00:00Z'),offset=(d.getUTCDay()+6)%7;d.setUTCDate(d.getUTCDate()-offset);return Array.from({length:7},(_,i)=>{const x=new Date(d);x.setUTCDate(x.getUTCDate()+i);return x.toISOString().slice(0,10);}).filter((day,i)=>i<5||H.isWorkingDay(day));}
 function free(occupied){let gaps=[];for(const [a,b]of [[480,720],[810,1050]]){let at=a;for(const r of (occupied||[]).map(r=>({start:minute(r.start),end:minute(r.end)})).sort((a,b)=>a.start-b.start)){if(!Number.isFinite(r.start)||!Number.isFinite(r.end)||r.end<=r.start)throw Error('Dữ liệu giờ đã log không hợp lệ.');if(r.end<=at||r.start>=b)continue;if(r.start>at)gaps.push({start:at,end:Math.min(b,r.start)});at=Math.max(at,r.end);}if(at<b)gaps.push({start:at,end:b});}return gaps;}
 function validate(plans,occupied={},allowed=null){const seen=new Set(),used={};if(!Array.isArray(plans)||!plans.length||plans.length>100)throw Error('Danh sách phân bổ không hợp lệ.');for(const p of plans){if(!/^[A-Z][A-Z0-9_]*-\d+$/.test(p.key||'')||seen.has(p.key))throw Error('Mỗi Subtask chỉ được xuất hiện một ngày.');seen.add(p.key);if(p.allowOverlap!==undefined&&typeof p.allowOverlap!=='boolean')throw Error('Xác nhận xếp trùng không hợp lệ.');if(!validDate(p.date)||allowed&&!allowed.includes(p.date))throw Error('Ngày đích ngoài phạm vi đã chọn.');if(!Array.isArray(p.segments)||!p.segments.length||p.segments.length>32)throw Error('Số đoạn giờ không hợp lệ.');let total=0;for(const s of p.segments){const start=minute(s.start),minutes=Number(s.minutes),end=start+minutes;if(!Number.isInteger(start)||!Number.isInteger(minutes)||minutes<=0||![[480,720],[810,1050]].some(([a,b])=>start>=a&&end<=b))throw Error('Block phải nằm trong 08:00–12:00 hoặc 13:30–17:30.');if((occupied[p.date]||[]).some(r=>start<minute(r.end)&&end>minute(r.start)))throw Error('Không được xếp trùng lịch đã log. Chọn khoảng trống khác.');if((used[p.date]||[]).some(r=>start<minute(r.end)&&end>minute(r.start)&&(r.key===p.key||(!p.allowOverlap&&!r.allowOverlap))))throw Error('Vị trí đã có worklog. Hãy phân bổ hoặc chỉnh lại lịch.');(used[p.date]||=[]).push({start,end,key:p.key,allowOverlap:p.allowOverlap===true});total+=minutes;}if(total>480)throw Error('Một Subtask không vượt 8h giờ thường trong một ngày.');}return plans;}
 function automaticDates(date,mode){return days(mode==='day'?H.automaticDay(date):date,mode);}
 function scope(date,mode){const allocationDates=automaticDates(date,mode),monday=days(allocationDates[0],'week')[0],start=new Date(monday+'T12:00:00Z');const reviewDates=Array.from({length:7},(_,i)=>{const d=new Date(start);d.setUTCDate(d.getUTCDate()+i);return d.toISOString().slice(0,10);});return {allocationDates,reviewDates,allowedDates:reviewDates.slice()};}
 // Retain Jira creation time through the UI. Key/ID only break ties or cover legacy rows.
 function orderItems(items){return items.map((item,index)=>({item,index,stamp:Date.parse(String(item.created||item.fields?.created||'').replace(/([+-]\d{2})(\d{2})$/,'$1:$2'))})).sort((a,b)=>{
  const av=Number.isFinite(a.stamp),bv=Number.isFinite(b.stamp);
  if(av&&bv&&a.stamp!==b.stamp)return a.stamp-b.stamp;
  if(av!==bv)return av?-1:1;
  const ai=String(a.item.issueId||a.item.id||''),bi=String(b.item.issueId||b.item.id||'');
  if(/^\d+$/.test(ai)&&/^\d+$/.test(bi)){const diff=ai.localeCompare(bi,undefined,{numeric:true});if(diff)return diff;}
  return String(a.item.key||'').localeCompare(String(b.item.key||''),undefined,{numeric:true})||a.index-b.index;
 }).map(x=>x.item);}
 function allocate(items,dates,occupied,keep=false){
  if(!H)throw Error('Chưa tải lịch ngày nghỉ. Tải lại ứng dụng để phân bổ.');
  const ordered=keep?items:orderItems(items),uniqueDates=[...new Set(dates)].sort();
  const skippedDates=uniqueDates.filter(date=>!H.isWorkingDay(date));
  const bins=uniqueDates.filter(date=>H.isWorkingDay(date)).map(date=>({date,gaps:free(occupied[date]),count:0}));
  for(const b of bins)b.capacity=b.gaps.reduce((n,g)=>n+g.end-g.start,0);
  const plans=[],unplaced=[];
  if(!keep){
   // Balance counts first. Never attach a later task to a previously seeded earlier day.
   let placedCount=0;
   for(let i=0;i<ordered.length;i++){
    const choices=bins.filter(b=>Math.floor(b.capacity/(b.count+1))>=1).sort((a,b)=>(a.count>0)-(b.count>0)||b.capacity/(b.count+1)-a.capacity/(a.count+1)||a.date.localeCompare(b.date));
    if(!choices.length)break;
    choices[0].count++;placedCount++;
   }
   let cursor=0;
   // Bins are chronological, and each gets a contiguous group of oldest-first tasks.
   for(const b of bins){let remaining=b.capacity;
    for(let i=0;i<b.count;i++){
     const count=b.count-i,average=remaining/count;
     const minutes=count===1?remaining:average>=30?Math.floor(average/30)*30:Math.floor(average);
     remaining-=minutes;place(ordered[cursor++],b,minutes);
    }
   }
   for(const item of ordered.slice(placedCount))unplaced.push({...item,reason:'Không còn đủ phút trống trên các ngày không nghỉ để phân bổ.'});
  } else for(const item of ordered){const minutes=Number(item.minutes);const b=bins.find(b=>Number.isInteger(minutes)&&minutes>0&&minutes<=b.gaps.reduce((n,g)=>n+g.end-g.start,0)&&minutes<=480);if(!b){unplaced.push({...item,reason:'Không ngày nào đủ chỗ cho toàn bộ thời lượng.'});continue;}place(item,b,minutes);}
  function place(item,b,minutes){let left=minutes;const segments=[];for(const g of b.gaps){const take=Math.min(left,g.end-g.start);if(take>0){segments.push({start:time(g.start),minutes:take});g.start+=take;left-=take;}if(!left)break;}plans.push({...item,date:b.date,minutes,segments});}
  if(plans.length)validate(plans,occupied,dates);return {plans,unplaced,skippedDates,unused:bins.reduce((n,b)=>n+b.gaps.reduce((n,g)=>n+g.end-g.start,0),0)};
 }
 return {minute,time,days,automaticDates,scope,free,validate,orderItems,allocate};
});
