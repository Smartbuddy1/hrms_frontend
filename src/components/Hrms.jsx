import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api/hrms';
import { useNotify } from './Notifications';

export function useResource(path) {
  const [entry, setEntry] = useState(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api(path, { signal: controller.signal }).then(data => setEntry({ path, revision, data }))
      .catch(error => {
        if (!controller.signal.aborted) setEntry({ path, revision, error: error.message });
      });
    return () => controller.abort();
  }, [path, revision]);
  const current = entry && entry.path === path && entry.revision === revision ? entry : {};
  return { ...current, loading: Boolean(path && !current.data && !current.error), reload: () => setRevision(value => value + 1) };
}

export function useAction() {
  const [state, setState] = useState({});
  async function run(work, message) {
    setState({ busy: true });
    try {
      const result = await work();
      setState({ success: message });
      return result === undefined || result === null ? true : result;
    } catch (error) {
      setState({ error: error.message });
      return null;
    }
  }
  return { ...state, run, clear: () => setState({}) };
}

export function Notice({ state }) {
  const notify=useNotify();
  const message=state.error||state.success;
  const type=state.error?'error':'success';
  useEffect(()=>{if(message)notify(message,type,state.reload);},[message,type,notify]);
  if (state.error && state.reload) return <button type="button" className="btn btn-secondary" onClick={state.reload}>Retry</button>;
  if (state.loading) return <p className="hrms-muted" role="status">Loading…</p>;
  return null;
}

export function Heading({ title, children }) {
  return <div className="hrms-page-heading"><h1>{title}</h1>{children}</div>;
}

export function Panel({ title, children, actions }) {
  return <section className="hrms-panel">
    {actions ? <div className="hrms-panel-header"><h2>{title}</h2><div className="hrms-panel-actions">{actions}</div></div> : <h2>{title}</h2>}
    {children}
  </section>;
}

export function Field({ label, options, multiline, type, error, validationError, attempted, placeholder, ...props }) {
  const id = useId();
  const control = useRef(null);
  const [touched, setTouched] = useState(false);
  const [nativeError, setNativeError] = useState('');
  useLayoutEffect(() => {
    const input = control.current;
    setNativeError(input.willValidate ? input.validationMessage : '');
  }, [touched, props.value, props.min, props.max, props.required, props.pattern, props.disabled, props.readOnly, options]);
  const message = error || ((touched || attempted) && (validationError || nativeError));
  const inputProps = { ...props, id, ref: control,
    onChange: event => { setNativeError(event.currentTarget.validationMessage); props.onChange?.(event); },
    onBlur: event => { setNativeError(event.currentTarget.validationMessage); setTouched(true); props.onBlur?.(event); },
    onInvalid: event => { setNativeError(event.currentTarget.validationMessage); setTouched(true); props.onInvalid?.(event); },
    'aria-invalid': message ? true : undefined, 'aria-describedby': message ? id + '-error' : undefined };
  const inputPrompt = type === 'date' ? { title: placeholder } : { placeholder };
  return (
    <div className={'form-group hrms-field' + (multiline ? ' hrms-span' : '')}>
      <label className="form-label" htmlFor={id}>{label}</label>
      {options ? <select className="form-input" {...inputProps}>
        {options.map(option => {
          const [value, text, disabled] = Array.isArray(option) ? option : [option, option];
          return <option key={value} value={value} disabled={disabled}>{text}</option>;
        })}
      </select> : multiline ? <textarea className="form-input" rows={3} placeholder={placeholder} {...inputProps} /> :
        <input className="form-input" type={type || 'text'} {...inputPrompt} {...inputProps} />}
      {message && <span className="hrms-field-error" aria-live="polite" id={id + '-error'}>{message}</span>}
    </div>
  );
}

export function DetailsList({ entries }) {
  return (
    <dl className="hrms-details">
      {entries.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}
    </dl>
  );
}

export function bound(form, setForm, name) {
  return { value: form[name] ?? '', onChange: event => setForm({ ...form, [name]: event.target.value }) };
}

export const isMobileNumber = value => /^\+?\d{10,15}$/.test((value || '').trim().replace(/[\s()-]/g, ''));

export function Check({ label, form, setForm, name, required, error, validationError, attempted }) {
  const errorId = useId();
  const [touched, setTouched] = useState(false);
  const message = error || ((touched || attempted) && (validationError || (required && !form[name] && "Confirm this field to continue.")));
  return (
    <>
      <label className="hrms-check"><input type="checkbox" checked={Boolean(form[name])} required={required}
        onBlur={() => setTouched(true)} onInvalid={() => setTouched(true)}
        aria-invalid={message ? true : undefined} aria-describedby={message ? errorId : undefined}
        onChange={event => setForm({ ...form, [name]: event.target.checked })} />{label}</label>
      {message && <span className="hrms-field-error" id={errorId}>{message}</span>}
    </>
  );
}

export function Table({ columns, entries, empty = 'No records yet.', paginate = false, pageSize = 50 }) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(entries.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleEntries = paginate ? entries.slice((currentPage - 1) * pageSize, currentPage * pageSize) : entries;
  return (
    <>
      <div className="hrms-table-scroll">
        <table className="hrms-table" style={{ '--hrms-table-min-width': `${columns.length * 8}rem` }}>
          <thead><tr>{columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead>
          <tbody>
            {visibleEntries.map(([id, ...cells]) => <tr key={id}>{cells.map((cell, index) => <td key={index}>{cell}</td>)}</tr>)}
            {entries.length === 0 && <tr><td colSpan={columns.length} className="hrms-muted">{empty}</td></tr>}
          </tbody>
        </table>
      </div>
      {paginate && entries.length > pageSize && <nav className="hrms-pagination" aria-label="Table pages">
        <span className="hrms-muted">Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, entries.length)} of {entries.length}</span>
        <div className="hrms-inline">
          <button type="button" className="btn btn-secondary" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
          <span className="hrms-pagination-page">Page {currentPage} of {pageCount}</span>
          <button type="button" className="btn btn-secondary" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Next</button>
        </div>
      </nav>}
    </>
  );
}

export function Badge({ children, tone = 'neutral' }) {
  return <span className={'hrms-badge ' + tone}>{children}</span>;
}

export function Primary({ children, busy, ...props }) {
  return <button className="btn btn-primary" type="submit" disabled={busy} {...props}>{busy ? 'Saving…' : children}</button>;
}

export function ActionLink({ to, add = false, children }) {
  return (
    <Link className={'btn btn-primary' + (add ? ' btn-add' : '')} to={to}>
      {add && <Plus size={18} aria-hidden="true" />}
      {children}
    </Link>
  );
}

export function employeeOptions(employees, label = 'Select an employee') {
  return [['', label], ...employees.map(person => [
    person.id, [person.full_name || 'Worker #' + person.id, person.employee_number].filter(Boolean).join(' · '),
  ])];
}

const dateFormat = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
export const formatDate = value => value ? dateFormat.format(new Date(value.replace(' ', 'T') + (value.includes(' ') ? 'Z' : ''))) : '—';

export function today() {
  const parts = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date());
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return [values.year, values.month, values.day].join('-');
}

export const approval = value => value ? 'Yes' : 'No';
export const daysLabel = value => value + (value === 1 ? ' day' : ' days');
