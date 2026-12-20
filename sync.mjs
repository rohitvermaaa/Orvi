// Split habit edits from check-ins so edits on different dates can merge.
export function changes(before, after) {
  const ops = [];
  const byId = new Map(before.habits.map((h) => [h.id, h]));
  for (const habit of after.habits) {
    const { id, log, counts, ...details } = habit;
    const previous = byId.get(id);
    byId.delete(id);
    if (previous === habit) continue;
    const {
      log: old = [],
      id: unused,
      counts: oldCounts,
      ...original
    } = previous || {};
    const fields = {};
    if (!previous || JSON.stringify(original) !== JSON.stringify(details))
      fields.details = JSON.parse(JSON.stringify(details));
    const checks = {};
    // Values remain per-date fields so simultaneous changes on different
    // dates never replace the entire map. Existing boolean checks stay valid.
    for (const s of log) {
      const count = counts?.[s] ?? 1;
      if (!old.includes(s) || (oldCounts?.[s] ?? 1) !== count)
        checks[s] = count > 1 ? count : true;
    }
    for (const s of old) if (!log.includes(s)) checks[s] = false;
    if (!previous || Object.keys(checks).length) fields.checks = checks;
    if (Object.keys(fields).length)
      ops.push({ id, fields, newItem: !previous });
  }
  for (const id of byId.keys()) ops.push({ id, remove: true });
  if (
    JSON.stringify(before.options) !== JSON.stringify(after.options) &&
    after.options
  )
    ops.push({
      id: "preferences",
      fields: { options: after.options },
      newItem: true,
    });
  return ops;
}
export function decode(docs) {
  const data = { demo: false, habits: [], options: {} };
  for (const { id, fields } of docs) {
    if (id === "preferences") data.options = fields.options;
    else {
      const counts = Object.fromEntries(
        Object.entries(fields.checks).filter(
          ([, n]) => Number.isSafeInteger(n) && n > 1,
        ),
      );
      data.habits.push({
        ...(Object.keys(counts).length ? { counts } : {}),
        ...fields.details,
        id,
        log: Object.keys(fields.checks).filter((s) => fields.checks[s]),
      });
    }
  }
  return data;
}
export function importGuest(account, guest) {
  const ids = new Set(account.habits.map((h) => h.id));
  return {
    ...account,
    options: Object.keys(account.options || {}).length
      ? account.options
      : guest.options || {},
    habits: [...account.habits, ...guest.habits.filter((h) => !ids.has(h.id))],
  };
}
