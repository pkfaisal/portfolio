import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { admin } from './api.js';
import { assetUrl } from '../lib/api.js';
import { Icon } from '../components/ui.jsx';

/* ---------------- toasts + confirm ---------------- */
const ToastCtx = createContext({ toast: () => {}, confirm: async () => false });
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const [dlg, setDlg] = useState(null);
  const toast = useCallback((msg, type = 'ok') => {
    const id = Math.random();
    setItems((x) => [...x, { id, msg, type }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), type === 'error' ? 6000 : 3200);
  }, []);
  const confirm = useCallback((message, { danger = true, okLabel = 'Confirm' } = {}) => new Promise((res) => setDlg({ message, danger, okLabel, res })), []);
  const close = (v) => { dlg.res(v); setDlg(null); };
  return (
    <ToastCtx.Provider value={{ toast, confirm }}>
      {children}
      <div className="a-toasts" aria-live="polite">{items.map((i) => <div key={i.id} className={`a-toast ${i.type}`}>{i.msg}</div>)}</div>
      {dlg && (
        <Modal title="Please confirm" onClose={() => close(false)} small>
          <p>{dlg.message}</p>
          <div className="a-row end">
            <button className="a-btn" onClick={() => close(false)}>Cancel</button>
            <button className={`a-btn ${dlg.danger ? 'danger' : 'primary'}`} autoFocus onClick={() => close(true)}>{dlg.okLabel}</button>
          </div>
        </Modal>
      )}
    </ToastCtx.Provider>
  );
}

export function Modal({ title, onClose, children, small = false, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const key = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    document.body.classList.add('no-scroll');
    ref.current?.focus();
    return () => { window.removeEventListener('keydown', key); document.body.classList.remove('no-scroll'); prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className="a-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`a-modal ${small ? 'small' : ''} ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <header><h2>{title}</h2><button className="a-icon" onClick={onClose} aria-label="Close"><Icon name="close" /></button></header>
        <div className="a-modal-body">{children}</div>
      </div>
    </div>
  );
}

/* ---------------- value helpers (dotted paths: "caseStudy.overview") ---------------- */
export const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
export const setPath = (o, p, v) => {
  const [h, ...rest] = p.split('.');
  return { ...o, [h]: rest.length ? setPath(o?.[h] || {}, rest.join('.'), v) : v };
};

/* ---------------- inputs ---------------- */
export function UploadButton({ kind = 'image', onDone, label = 'Upload', accept }) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const acc = accept || { image: 'image/jpeg,image/png,image/webp,image/avif,image/gif', video: 'video/mp4,video/webm', pdf: 'application/pdf' }[kind];
  const pick = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    try {
      for (const f of files) {
        // eslint-disable-next-line no-await-in-loop
        const m = await admin.upload('/media', f, kind);
        onDone(m);
      }
      toast(`Uploaded ${files.length} file${files.length > 1 ? 's' : ''}`);
    } catch (err) { toast(err.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <>
      <button type="button" className="a-btn" disabled={busy} onClick={() => input.current.click()}><Icon name="download" size={16} className="up" />{busy ? 'Uploading…' : label}</button>
      <input ref={input} type="file" hidden accept={acc} multiple={kind === 'image'} onChange={pick} />
    </>
  );
}

export function ImageInput({ value, onChange, label = 'image' }) {
  return (
    <div className="a-media-in">
      {value ? <img src={assetUrl(value)} alt="" className="a-thumb" onError={(e) => { e.currentTarget.style.opacity = 0.25; }} /> : <div className="a-thumb empty">No {label}</div>}
      <div className="a-stack">
        <input className="a-input" value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="https://… or upload" aria-label={`${label} URL`} />
        <div className="a-row">
          <UploadButton onDone={(m) => onChange(m.url)} label={`Upload ${label}`} />
          {value && <button type="button" className="a-btn ghost" onClick={() => onChange('')}>Remove</button>}
        </div>
      </div>
    </div>
  );
}

export function FileInput({ value, onChange, kind = 'pdf', label = 'file' }) {
  return (
    <div className="a-stack">
      <input className="a-input" value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="https://… or upload" aria-label={`${label} URL`} />
      <div className="a-row">
        <UploadButton kind={kind} onDone={(m) => onChange(m.url)} label={`Upload ${label}`} />
        {value && <a className="a-btn ghost" href={assetUrl(value)} target="_blank" rel="noopener noreferrer">Open</a>}
        {value && <button type="button" className="a-btn ghost" onClick={() => onChange('')}>Remove</button>}
      </div>
    </div>
  );
}

export function MultiImageInput({ value = [], onChange }) {
  const move = (i, d) => { const a = [...value]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  return (
    <div className="a-stack">
      <div className="a-thumbs">
        {value.map((u, i) => (
          <div key={u + i} className="a-thumb-card">
            <img src={assetUrl(u)} alt="" onError={(e) => { e.currentTarget.style.opacity = 0.25; }} />
            <div className="a-row tight">
              <button type="button" className="a-icon" onClick={() => move(i, -1)} aria-label="Move earlier" disabled={i === 0}><Icon name="prev" size={16} /></button>
              <button type="button" className="a-icon" onClick={() => move(i, 1)} aria-label="Move later" disabled={i === value.length - 1}><Icon name="next" size={16} /></button>
              <button type="button" className="a-icon" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label="Remove image"><Icon name="close" size={16} /></button>
            </div>
          </div>
        ))}
      </div>
      <div className="a-row">
        <UploadButton onDone={(m) => onChange([...value, m.url])} label="Upload images" />
        <AddUrl onAdd={(u) => onChange([...value, u])} />
      </div>
    </div>
  );
}

function AddUrl({ onAdd }) {
  const [v, setV] = useState('');
  const add = () => { if (v.trim()) { onAdd(v.trim()); setV(''); } };
  return (
    <div className="a-row tight grow">
      <input className="a-input" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} placeholder="…or paste an image URL" aria-label="Image URL" />
      <button type="button" className="a-btn" onClick={add}>Add</button>
    </div>
  );
}

/** Editable list of short strings (technologies, features, coursework…). */
export function ListInput({ value = [], onChange, placeholder = 'Add item and press Enter', multiline = false }) {
  const [v, setV] = useState('');
  const add = () => { const t = v.trim(); if (t) { onChange([...value, t]); setV(''); } };
  return (
    <div className="a-stack">
      {value.length > 0 && (
        <ul className={multiline ? 'a-list' : 'a-chips'}>
          {value.map((t, i) => (
            <li key={t + i}>
              <span>{t}</span>
              <button type="button" className="a-icon" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label={`Remove ${t}`}><Icon name="close" size={14} /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="a-row tight">
        <input className="a-input" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} placeholder={placeholder} aria-label={placeholder} />
        <button type="button" className="a-btn" onClick={add}>Add</button>
      </div>
    </div>
  );
}

/** Schema-driven field renderer used by every admin form. */
export function Field({ f, value, onChange, error }) {
  const id = `f-${f.name}`;
  const common = { id, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-e` : f.help ? `${id}-h` : undefined };
  let input;
  switch (f.type) {
    case 'textarea': input = <textarea className="a-input" rows={f.rows || 4} value={value || ''} onChange={(e) => onChange(e.target.value)} {...common} />; break;
    case 'select': input = <select className="a-input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...common}>{f.options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}</select>; break;
    case 'checkbox': input = <label className="a-check"><input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} {...common} /><span>{f.checkLabel || f.label}</span></label>; break;
    case 'list': input = <ListInput value={value || []} onChange={onChange} placeholder={f.placeholder} multiline={f.multiline} />; break;
    case 'image': input = <ImageInput value={value} onChange={onChange} label={f.label.toLowerCase()} />; break;
    case 'images': input = <MultiImageInput value={value || []} onChange={onChange} />; break;
    case 'video': input = <FileInput value={value} onChange={onChange} kind="video" label="video" />; break;
    case 'pdf': input = <FileInput value={value} onChange={onChange} kind="pdf" label="file" />; break;
    case 'color': input = <div className="a-row tight"><input type="color" className="a-color" value={/^#[0-9a-f]{6}$/i.test(value || '') ? value : '#4338ca'} onChange={(e) => onChange(e.target.value)} aria-label={f.label} /><input className="a-input" value={value || ''} onChange={(e) => onChange(e.target.value)} {...common} /></div>; break;
    default: input = <input className="a-input" type={f.type === 'number' ? 'number' : f.type || 'text'} value={value ?? ''} onChange={(e) => onChange(f.type === 'number' ? Number(e.target.value) : e.target.value)} placeholder={f.placeholder} {...common} />;
  }
  return (
    <div className={`a-field ${f.full || ['textarea', 'list', 'image', 'images', 'video', 'pdf'].includes(f.type) ? 'full' : ''}`}>
      {f.type !== 'checkbox' && <label htmlFor={id}>{f.label}{f.required && <b aria-hidden="true"> *</b>}</label>}
      {input}
      {f.help && !error && <p className="a-help" id={`${id}-h`}>{f.help}</p>}
      {error && <p className="a-err" id={`${id}-e`} role="alert">{error}</p>}
    </div>
  );
}

export function FormFields({ fields, value, onChange, errors = {} }) {
  return (
    <div className="a-grid">
      {fields.map((f) => <Field key={f.name} f={f} value={getPath(value, f.name)} onChange={(v) => onChange(setPath(value, f.name, v))} error={errors[f.name.split('.').pop()] || errors[f.name]} />)}
    </div>
  );
}

export const errText = (e) => (Array.isArray(e) ? e[0] : e);
export const flatErrors = (ex) => (ex?.errors ? Object.fromEntries(Object.entries(ex.errors).map(([k, v]) => [k, errText(v)])) : {});
