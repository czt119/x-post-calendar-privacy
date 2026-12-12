const HistoryData = (() => {
  const calendar = typeof module === 'undefined' ? CalendarData : require('./calendar.js');

  // Keep the visit's wall clock even when the browser later changes time zone.
  function stamp(entry) {
    if (entry.day && entry.offset != null) return entry;
    const when = new Date(entry.visited);
    return { ...entry, day:calendar.key(when), offset:when.getTimezoneOffset() };
  }

  function localTime(entry) {
    return new Date(entry.visited - entry.offset * 60000);
  }

  function edit(state, { action, post, id, day, paused }, now = Date.now()) {
    let entries = state.entries.map(stamp);
    switch (action) {
      case 'visit': {
        if (state.paused) return;
        const visit = stamp({ ...post, visited:now });
        entries = entries.filter(e => e.id !== visit.id || e.day !== visit.day);
        entries.unshift(visit);
        entries.length = Math.min(1000, entries.length);
        break;
      }
      case 'delete':
        entries = entries.filter(e => e.id !== id || (day && e.day !== day));
        break;
      case 'clear': return { entries:[], paused:state.paused, cleared:true };
      case 'pause': return { ...state, entries, paused };
      case 'upgrade':
        if (entries.every((e, i) => e === state.entries[i])) return;
        break;
      default: return;
    }
    return { entries, paused:state.paused };
  }

  function terms(query) {
    return [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))];
  }

  function matches(entry, words) {
    if (!words.length) return true;
    const handle = '@' + entry.handle.toLowerCase();
    const fields = [handle, entry.name.toLowerCase(), (entry.preview || '').toLowerCase()];
    return words.every(word => word.startsWith('@')
      ? handle.startsWith(word) : fields.some(field => field.includes(word)));
  }

  // Entries are newest first. Count all matching days before selecting a day
  // or collapsing repeat visits in the recent list.
  function select(entries, kind, words, selected) {
    const counts = new Map();
    const seen = new Set();
    const rows = [];
    for (const entry of entries) {
      if (kind !== 'all' && (entry.kind || 'post') !== kind) continue;
      if (!matches(entry, words)) continue;
      counts.set(entry.day, (counts.get(entry.day) || 0) + 1);
      if ((selected && selected !== entry.day) || seen.has(entry.id)) continue;
      rows.push(entry);
      seen.add(entry.id);
    }
    return { counts, rows };
  }

  return { stamp, localTime, edit, terms, select };
})();

if (typeof module !== 'undefined') module.exports = HistoryData;
