import React, { useEffect, useId, useRef, useState } from 'react';
import { Download, Eye, Trash2, X } from 'lucide-react';
import { api, upload } from '../api/hrms';
import { Badge, formatDate, Notice, useAction } from './Hrms';

export const onboardingTypes = '.pdf,.jpg,.jpeg,.png';
export const imageTypes = '.jpg,.jpeg,.png';
export const resumeTypes = '.pdf,.doc,.docx';
const formatHints = {
  [onboardingTypes]: 'PDF, JPG or PNG',
  [imageTypes]: 'JPG or PNG',
  [resumeTypes]: 'PDF, DOC or DOCX',
};

export function FileUpload({ label, accept, path, replace, onSaved, autoUpload = false }) {
  const action = useAction();
  const form = useRef(null);
  const [file, setFile] = useState(null);
  const hintId = useId();
  const formats = formatHints[accept];
  const [touched, setTouched] = useState(false);
  function validate(selected) {
    if (!selected) return 'Choose a file.';
    if (!selected.size || selected.size > 8 * 1024 * 1024) return 'Choose a non-empty file up to 8 MiB.';
    if (formats && !accept.split(',').some(ext => selected.name.toLowerCase().endsWith(ext))) return 'Choose a ' + formats + ' file.';
    return '';
  }
  const fileError = validate(file);

  async function save(selected) {
    if (action.busy || validate(selected)) return;
    const saved = await action.run(() => upload(path, selected, replace ? 'PUT' : 'POST'));
    if (saved || autoUpload) {
      setTouched(false);
      form.current?.reset();
      setFile(null);
    }
    if (saved) onSaved(replace ? 'File replaced.' : 'File uploaded.');
  }

  return (
    <form ref={form} className="hrms-file-upload" onSubmit={event => {
      event.preventDefault();
      if (!autoUpload) save(file);
    }}>
      <div>
        <label>
          {label}<input type="file" accept={accept} aria-describedby={formats ? hintId : undefined}
            onBlur={() => setTouched(true)} aria-invalid={touched && !!fileError}
            disabled={action.busy} onChange={event => {
              const selected = event.target.files[0];
              setFile(selected);
              if (autoUpload && selected) {
                setTouched(true);
                save(selected);
              }
            }} required />
        </label>
        {touched && fileError && <span className="hrms-field-error" role="alert">{fileError}</span>}
        {formats && <small className="hrms-file-hint" id={hintId}>{formats} · up to 8 MiB</small>}
      </div>
      {autoUpload ? (action.busy && <span role="status">Uploading…</span>) : <button className="btn btn-secondary" disabled={!!fileError || action.busy}>
        {action.busy ? 'Uploading…' : replace ? 'Replace file' : 'Upload file'}
      </button>}
      <Notice state={action} />
    </form>
  );
}

export function PreviewDialog({ preview, name, close, download, action }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} className="hrms-dialog" aria-labelledby="preview-title" onCancel={close} onClose={close}>
      <div className="modal-header">
        <h3 id="preview-title">{name}</h3>
        {download && <button type="button" className="btn btn-secondary" disabled={action.busy} onClick={download}><Download size={17} />Download</button>}
        <button type="button" className="hrms-icon" aria-label="Close preview" onClick={close}><X size={22} /></button>
      </div>
      {download && <Notice state={action} />}
      <div className="hrms-preview">
        {preview.text !== undefined ? <pre>{preview.text || 'This Word document has no extractable text. Download the original to view it.'}</pre> :
          preview.image ? <img alt={name} src={preview.url} /> :
            <iframe title={name} src={preview.url} />}
      </div>
    </dialog>
  );
}

export function addDownload(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function Attachment({ file, accept, editable, onSaved, compact = false, autoUpload = false }) {
  const action = useAction();
  const [preview, setPreview] = useState(null);
  const [replace, setReplace] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const path = '/files/' + file.id;
  useEffect(() => () => { if (preview?.url) URL.revokeObjectURL(preview.url); }, [preview]);

  async function view() {
    const word = ['application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(file.mime_type);
    const result = await action.run(() => api(path + '/view', { blob: !word }));
    if (result) setPreview(word ? result : { url: URL.createObjectURL(result), image: file.mime_type.startsWith('image/') });
  }

  async function download() {
    const result = await action.run(() => api(path + '/download', { blob: true }));
    if (result) addDownload(result, file.file_name);
  }

  async function remove() {
    const result = await action.run(() => api(path, { method: 'DELETE' }));
    if (result) onSaved('File deleted.');
  }

  return (
    <div className="hrms-attachment">
      {!compact && <div>
        <strong>{file.file_name}</strong>
        <small>{formatDate(file.uploaded_at)} · {file.uploader}</small>
      </div>}
      <div className="hrms-inline">
        <button type="button" className="hrms-text-button" disabled={action.busy} onClick={view}><Eye size={15} />View</button>
        {!compact && <button type="button" className="hrms-text-button" disabled={action.busy} onClick={download}><Download size={15} />Download</button>}
        {editable && <>
          <button type="button" className="hrms-text-button" onClick={() => setReplace(value => !value)}>Replace</button>
          <button type="button" className="hrms-text-button hrms-danger" onClick={() => setConfirmDelete(value => !value)}><Trash2 size={15} />Delete</button>
        </>}
      </div>
      {replace && <FileUpload label="Replacement file" accept={accept} path={path} replace onSaved={onSaved} autoUpload={autoUpload} />}
      {confirmDelete && <div className="hrms-inline">
        <span>Delete this file?</span>
        <button type="button" className="btn btn-secondary hrms-danger" onClick={remove} disabled={action.busy}>Delete file</button>
        <button type="button" className="hrms-text-button" onClick={() => setConfirmDelete(false)}>Cancel</button>
      </div>}
      {!preview && <Notice state={action} />}
      {preview && <PreviewDialog preview={preview} name={compact ? 'Candidate resume' : file.file_name} close={() => setPreview(null)} download={download} action={action} />}
    </div>
  );
}

export function DocumentGroup({ documents, employeeId, candidateId, editable, onSaved, autoUpload = false }) {
  return (
    <div className="hrms-documents">
      {documents.map(item => {
        const accept = item.imagesOnly ? imageTypes : onboardingTypes;
        return <section className="hrms-document" key={item.kind} aria-label={item.label}>
          <div className="hrms-document-label">
            <h3>{item.label}{item.required && <span className="hrms-required-star" aria-label="Required"> *</span>}</h3>
            {editable && <small>{item.required ? 'Required' : item.requirement ? 'Not applicable to this employee' : 'Optional'}
              {item.max > 1 && !candidateId ? ' · ' + item.files.length + ' of ' + item.max + ' files' : ''}</small>}
          </div>
          <Badge tone={item.status === 'Uploaded' ? 'good' : 'warning'}>{item.status}</Badge>
          {item.files.map(file => <Attachment key={file.id} file={file} accept={accept} editable={editable} onSaved={onSaved} autoUpload={autoUpload} />)}
          {editable && item.files.length < item.max && <FileUpload label={'Choose ' + item.label + ' file'} accept={accept}
            path={candidateId ? '/files/candidates/' + candidateId + '/' + item.route : '/files/employees/' + employeeId + '/' + item.kind}
            autoUpload={autoUpload} onSaved={onSaved} />}
        </section>;
      })}
    </div>
  );
}
