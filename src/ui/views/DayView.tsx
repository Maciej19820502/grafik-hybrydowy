import { useState } from 'react';
import { longPL, todayISO } from '../../domain/dates';
import { cellStatus } from '../../domain/schedule';
import type { CellStatus } from '../../domain/types';
import { dowShort, UI } from '../../texts/pl';
import { Callout } from '../common';
import { useStore } from '../store';

export function DayView() {
  const st = useStore();
  const { ctx, assignments } = st;
  const today = todayISO();
  const [date, setDate] = useState(ctx.workDays.includes(today) ? today : ctx.workDays[0]);
  const idx = ctx.workDays.indexOf(date);
  const day = ctx.dayMap.get(date);
  const group = (f: CellStatus) => ctx.active.filter((e) => cellStatus(ctx, assignments ?? {}, e.id, date) === f).map((e) => e.code);
  const cols: [string, string[]][] = [
    [UI.day.inA, assignments ? group('BIURO_A') : []],
    [UI.day.inB, assignments ? group('BIURO_B') : []],
    [UI.day.remote, assignments ? group('ZDALNIE') : []],
    [UI.day.absent, group('NIEOBECNOSC')],
  ];
  return (
    <section aria-labelledby="day-title">
      <h1 id="day-title">{UI.day.title}</h1>
      <div className="toolbar-buttons">
        <button type="button" className="btn" disabled={idx <= 0} onClick={() => setDate(ctx.workDays[idx - 1])}>
          {UI.day.prev}
        </button>
        <label>
          {UI.day.pick}{' '}
          <select value={date} onChange={(e) => setDate(e.target.value)} name="day">
            {ctx.workDays.map((d) => (
              <option key={d} value={d}>
                {longPL(d)} ({dowShort(ctx.dayMap.get(d)!.dow)})
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn" disabled={idx < 0 || idx >= ctx.workDays.length - 1} onClick={() => setDate(ctx.workDays[idx + 1])}>
          {UI.day.next}
        </button>
      </div>
      {!assignments && <Callout kind="info" title={UI.grid.noSchedule} />}
      {day && day.kind !== 'WORK' && <Callout kind="info" title={UI.day.notWork(day.holidayName ?? 'weekend')} />}
      <div className="day-cols">
        {cols.map(([label, list]) => (
          <section key={label} className="panel day-col-panel" aria-label={label}>
            <h2>
              {label}: {list.length}
            </h2>
            <p className="codes">{list.length ? list.join(', ') : UI.day.nobody}</p>
          </section>
        ))}
      </div>
    </section>
  );
}
