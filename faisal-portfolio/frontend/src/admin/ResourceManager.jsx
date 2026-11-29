import { useCallback, useEffect, useState } from 'react';
import { admin } from './api.js';
import { FormFields, Modal, flatErrors, useToast } from './ui.jsx';
import { Icon } from '../components/ui.jsx';

/**
 * Generic CRUD screen: list (table on desktop, cards on phones), add/edit modal, delete with confirm,
 * and up/down reordering (touch-friendly). Used for Education, Skills, Certifications, Social links and Projects.
 */
export default function ResourceManager({ title, intro, endpoint, fields, empty, columns, columnLabels, reorder = true, extraActions, toolbar, beforeSave, formExtra, wideForm = false, noun = 'item' }) {
  const { toast, confirm } = useToast();
  const [items, setItems] = useState(null);
  const [edit, setEdit] = useState(null); // null | {} (new) | item
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => admin.get(endpoint).then(setItems).catch((e) => toast(e.message, 'error')), [endpoint, toast]);
  useEffect(() => { load(); }, [load]);

  const blank = () => Object.fromEntries(fields.map((f) => [f.name.split('.')[0], f.default ?? (f.type === 'list' || f.type === 'images' ? [] : f.type === 'checkbox' ? false : f.options ? (f.options[0].value ?? f.options[0]) : '')]));
  const openNew = () => { setErrors({}); setEdit({ ...blank(), ...(fields.some((f) => f.name.includes('.')) ? nestedBlank(fields) : {}) }); };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setErrors({});
    try {
      const body = beforeSave ? beforeSave(edit) : edit;
      if (edit._id) await admin.put(`${endpoint}/${edit._id}`, pick(body, fields));
      else await admin.post(endpoint, pick(body, fields));
      toast(edit._id ? 'Saved' : `${noun[0].toUpperCase() + noun.slice(1)} added`);
      setEdit(null); await load();
    } catch (ex) { setErrors(flatErrors(ex)); toast(ex.message, 'error'); } finally { setSaving(false); }
  };

  const remove = async (it) => {
    if (!(await confirm(`Delete "${label(it)}"? This cannot be undone.`, { okLabel: 'Delete' }))) return;
    try { await admin.del(`${endpoint}/${it._id}`); toast('Deleted'); load(); } catch (ex) { toast(ex.message, 'error'); }
  };

  const move = async (i, d) => {
    const next = [...items]; const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
    try { await admin.put(`${endpoint}/reorder`, { ids: next.map((x) => x._id) }); } catch (ex) { toast(ex.message, 'error'); load(); }
  };

  const label = (it) => it.title || it.name || it.degree || it.platform || 'item';

  return (
    <div className="a-page">
      <div className="a-page-head">
        <div><h1>{title}</h1>{intro && <p className="a-sub">{intro}</p>}</div>
        <div className="a-row">{toolbar}<button className="a-btn primary" onClick={openNew}>+ Add {noun}</button></div>
      </div>

      {items === null && <p className="a-sub" role="status">Loading…</p>}
      {items?.length === 0 && <div className="a-empty"><p>{empty || `No ${noun}s yet.`}</p><button className="a-btn primary" onClick={openNew}>Add your first {noun}</button></div>}

      {items?.length > 0 && (
        <div className="a-table-wrap">
          <table className="a-table">
            <thead><tr>{columns.map((c, i) => <th key={c.key}>{columnLabels?.[i] ?? c.label}</th>)}<th className="act">Actions</th></tr></thead>
            <tbody>
              {items.map((it, i) => (
                <tr key={it._id}>
                  {columns.map((c) => <td key={c.key} data-label={c.label}>{c.render ? c.render(it) : it[c.key]}</td>)}
                  <td className="act" data-label="Actions">
                    <div className="a-row tight">
                      {reorder && <>
                        <button className="a-icon" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${label(it)} up`}><Icon name="arrowDown" size={16} className="flip" /></button>
                        <button className="a-icon" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Move ${label(it)} down`}><Icon name="arrowDown" size={16} /></button>
                      </>}
                      {extraActions?.(it, load)}
                      <button className="a-btn sm" onClick={() => { setErrors({}); setEdit(it); }}>Edit</button>
                      <button className="a-btn sm danger-ghost" onClick={() => remove(it)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {edit && (
        <Modal title={edit._id ? `Edit ${noun}` : `Add ${noun}`} onClose={() => setEdit(null)} wide={wideForm}>
          <form onSubmit={save} noValidate>
            {formExtra?.(edit, setEdit)}
            <FormFields fields={fields} value={edit} onChange={setEdit} errors={errors} />
            <div className="a-row end sticky">
              <button type="button" className="a-btn" onClick={() => setEdit(null)}>Cancel</button>
              <button className="a-btn primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function nestedBlank(fields) {
  const out = {};
  fields.filter((f) => f.name.includes('.')).forEach((f) => {
    const [h, k] = f.name.split('.');
    out[h] = { ...(out[h] || {}), [k]: '' };
  });
  return out;
}

/** Send only the fields the form owns (never _id, timestamps, order or server-managed flags). */
function pick(obj, fields) {
  const out = {};
  fields.forEach((f) => {
    const [h, k] = f.name.split('.');
    if (k) out[h] = { ...(out[h] || {}), [k]: obj[h]?.[k] ?? '' };
    else if (obj[h] !== undefined) out[h] = obj[h];
  });
  return out;
}
export { pick };
