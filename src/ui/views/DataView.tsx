import { useRef, useState } from 'react';
import { exportState } from '../../data/importExport';
import { UI } from '../../texts/pl';
import { Callout, Modal } from '../common';
import { exportXlsx } from '../exportXlsx';
import { useStore } from '../store';

export function download(name: string, text: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function DataView() {
  const st = useStore();
  const { state, ctx, assignments } = st;
  const file = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState<'clear' | 'demo' | null>(null);
  const [importErr, setImportErr] = useState<string | null>(null);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const text = await f.text();
    const r = st.importJson(text);
    if (r.ok) {
      setImportErr(null);
      st.setFlash({ kind: 'ok', text: UI.data.importOk });
    } else setImportErr(r.error);
    if (file.current) file.current.value = '';
  };

  return (
    <section aria-labelledby="data-title">
      <h1 id="data-title">{UI.data.title}</h1>
      <h2>{UI.data.export}</h2>
      {!assignments && <Callout kind="info" title={UI.data.noSchedule} />}
      <div className="toolbar-buttons">
        <button type="button" className="btn" disabled={!assignments} onClick={() => assignments && exportXlsx(ctx, assignments, state)}>
          {UI.data.xlsx}
        </button>
        <button
          type="button"
          className="btn"
          disabled={!assignments}
          onClick={() => {
            st.setView('grid');
            setTimeout(() => window.print(), 100);
          }}
        >
          {UI.data.print}
        </button>
      </div>
      <h2>Kopia zapasowa</h2>
      <p className="muted">{UI.data.backupHint}</p>
      <div className="toolbar-buttons">
        <button type="button" className="btn btn-primary" onClick={() => download(`grafik-kopia-${new Date().toISOString().slice(0, 10)}.json`, exportState(state))}>
          {UI.data.json}
        </button>
        <label className="btn file-btn">
          {UI.data.import}
          <input ref={file} type="file" accept=".json,application/json" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} data-testid="import-file" />
        </label>
      </div>
      {importErr && <Callout kind="err" title={importErr} />}
      <h2>Dane demonstracyjne</h2>
      <div className="toolbar-buttons">
        <button type="button" className="btn btn-primary" onClick={() => setConfirm('demo')}>
          {UI.data.demo}
        </button>
        <button type="button" className="btn btn-danger" onClick={() => setConfirm('clear')}>
          {UI.data.clear}
        </button>
      </div>
      {confirm && (
        <Modal
          title={confirm === 'clear' ? UI.data.clear : UI.data.demo}
          onClose={() => setConfirm(null)}
          footer={
            <button
              type="button"
              className={confirm === 'clear' ? 'btn btn-danger' : 'btn btn-primary'}
              onClick={() => {
                if (confirm === 'clear') {
                  st.clearAll();
                  st.setFlash({ kind: 'ok', text: UI.data.cleared });
                } else {
                  st.loadDemo();
                  st.setFlash({ kind: 'ok', text: UI.data.demoOk });
                }
                setConfirm(null);
              }}
            >
              {confirm === 'clear' ? UI.data.clearYes : UI.data.demoYes}
            </button>
          }
        >
          <p>{confirm === 'clear' ? UI.data.clearConfirm : UI.data.demoConfirm}</p>
        </Modal>
      )}
    </section>
  );
}
