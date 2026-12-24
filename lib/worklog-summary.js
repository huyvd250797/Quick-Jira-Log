(function (root, factory) {
  const api = factory(typeof module === 'object' && module.exports ? require('./work-holidays') : root.QuickJiraWorkHolidays);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.QuickJiraSummary = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (H) {
  'use strict';
  function shift(date, days) {
    const value = new Date(`${date}T12:00:00Z`);
    value.setUTCDate(value.getUTCDate() + days);
    return value.toISOString().slice(0, 10);
  }
  function dates(range) {
    const result = [];
    for (let date = range.start; date <= range.end; date = shift(date, 1)) result.push(date);
    return result;
  }
  function chunks(range, size = 3) {
    const days = dates(range), result = [];
    for (let i = 0; i < days.length; i += size) result.push({ start: days[i], end: days[Math.min(i + size - 1, days.length - 1)] });
    return result;
  }
  function monthChunks(range) {
    const result=[];
    for(let start=range.start;start<=range.end;){
      const d=new Date(start+'T12:00:00Z');
      const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0,12)).toISOString().slice(0,10);
      const end=last<range.end?last:range.end;
      result.push({start,end});start=shift(end,1);
    }
    return result;
  }
  function pageQuality(data) {
    const details=data.sourceDetails||{},items=data.items||[],issues=[];
    if(data.skipped?.length)issues.push({kind:'worklogs',count:data.skipped.length,keys:data.skipped.map(x=>x.key),blocking:true});
    if(data.truncated)issues.push({kind:'limit',count:null,blocking:true});
    if(details.metadataError)issues.push({kind:'metadata',count:details.metadataMissingKeys?.length||null,keys:details.metadataMissingKeys||[],blocking:false});
    const ot=items.filter(x=>x.overtimeKnown!==true||typeof x.overtime!=='boolean').length;
    if(ot||details.overtimeUnavailable)issues.push({kind:'overtime',count:ot||details.overtimeUnavailable,blocking:false});
    const types=details.subtaskTypeUnavailable||0;
    if(types&&!details.metadataError)issues.push({kind:'type',count:types,blocking:false});
    return {blocking:issues.some(x=>x.blocking),retry:issues.length>0,issues};
  }
  function classification(item) {
    // No inference from comment markers, clock time, or a day exceeding 8h.
    if (item.overtimeKnown !== true || typeof item.overtime !== 'boolean') return 'unknown';
    return item.overtime ? 'overtime' : 'regular';
  }
  function typeOf(item) {
    if (item.isSubtask === false) return { id: 'other', name: 'Task khác' };
    if (item.isSubtask !== true || item.subtaskTypeKnown !== true) return { id: 'unknown', name: 'Chưa xác định' };
    if (!item.subtaskType) return { id: 'unassigned', name: 'Chưa phân loại' };
    if (!item.subtaskTypeFieldId || !item.subtaskTypeId) return { id: 'unknown', name: 'Chưa xác định' };
    return { id: `type:${item.subtaskTypeFieldId}:${item.subtaskTypeId}`, name: item.subtaskType };
  }
  function uniqueItems(items, range) {
    const seen = new Set();
    return (items || []).filter(item => {
      if (item.date < range.start || item.date > range.end || !(Number(item.timeSpentSeconds ?? Number(item.minutes) * 60) > 0)) return false;
      const id = `${item.key}|${item.id}`;
      if (!item.id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }
  function aggregate(items, range, project = '', today = range.end) {
    const all = uniqueItems(items, range);
    const selected = all.filter(item => !project || item.project === project);
    const projects = new Map(), types = new Map(), byDay = new Map();
    const totals = { regular: 0, overtime: 0, unknown: 0, total: 0 };
    for (const item of selected) {
      const seconds = Number(item.timeSpentSeconds ?? Number(item.minutes) * 60);
      const kind = classification(item), type = typeOf(item);
      const projectId = item.project || item.key.split('-')[0];
      if (!projects.has(projectId)) projects.set(projectId, { id: projectId, name: projectId, regular: 0, overtime: 0, unknown: 0, total: 0 });
      if (!types.has(type.id)) types.set(type.id, { ...type, total: 0 });
      if (!byDay.has(item.date)) byDay.set(item.date, { regular: 0, overtime: 0, unknown: 0, total: 0 });
      for (const target of [totals, projects.get(projectId), byDay.get(item.date)]) { target[kind] += seconds; target.total += seconds; }
      types.get(type.id).total += seconds;
    }
    const workdays = dates(range).filter(date => H.isWorkingDay(date));
    const target = workdays.length * 28800;
    // Credit at most the daily target. Extra regular hours on one day cannot hide a missed day.
    const credited = workdays.reduce((sum, day) => sum + Math.min(28800, byDay.get(day)?.regular || 0), 0);
    const deficits = workdays.filter(day => day <= today).map(date => ({ date, seconds: Math.max(0, 28800 - (byDay.get(date)?.regular || 0)), unknown: byDay.get(date)?.unknown || 0 })).filter(day => day.seconds > 0);
    const sort = rows => [...rows.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
    return { ...totals, target, credited, remaining: Math.max(0, target - credited), percent: target ? Math.min(100, credited / target * 100) : 0,
      items: selected, projects: sort(projects), types: sort(types), deficits,
      availableProjects: [...new Set(all.map(item => item.project || item.key.split('-')[0]))].sort() };
  }
  return { pageQuality, classification, typeOf, uniqueItems, aggregate, chunks, monthChunks, dates };
});
