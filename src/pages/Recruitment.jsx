import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Eye, Pencil, Trash2 } from 'lucide-react';
import { api, upload } from '../api/hrms';
import { addDownload, Attachment, resumeTypes } from '../components/Documents';
import ReportActions from '../components/ReportActions';
import { ActionLink, Badge, bound, DetailsList, Field, formatDate, Heading, Notice, Panel, Primary, Table, useAction, useResource } from '../components/Hrms';

export function CandidateDirectory() {
  const list = useResource('/recruitment');
  const location = useLocation();
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const deletion = useAction();
  async function remove(candidate) {
    if (!window.confirm('Delete ' + candidate.full_name + '? Their interview feedback, resume and other attachments will also be deleted.')) return;
    if (await deletion.run(() => api('/recruitment/' + candidate.id, { method: 'DELETE' }), 'Candidate deleted.')) list.reload();
  }
  const allRecords = list.data?.records || [];
  const departments = [...new Map(allRecords
    .map(candidate => candidate.department?.trim())
    .filter(Boolean)
    .map(name => [name.toLocaleLowerCase(), name])).values()]
    .sort((a, b) => a.localeCompare(b));
  const searchTerm = search.trim().toLocaleLowerCase();
  const records = allRecords.filter(candidate =>
    (!department || candidate.department?.trim().toLocaleLowerCase() === department.toLocaleLowerCase()) &&
    (!searchTerm || [candidate.full_name, candidate.designation, candidate.department]
      .some(value => value.toLocaleLowerCase().includes(searchTerm))));
  const columns = ['Candidate', 'Applied designation', 'Department', 'Interview date', 'Resume', 'Result'];
  const rows = records.map(candidate => [candidate.id, candidate.full_name, candidate.designation, candidate.department,
    formatDate(candidate.interview_date), candidate.resume_id ? 'Uploaded' : 'Pending', candidate.result || 'Scheduled']);
  return (
    <>
      <Heading title="Recruitment">
        <div className="hrms-inline">
          <ReportActions title="Recruitment" disabled={!list.data} sections={[
            { name: 'Candidates', columns, rows: rows.map(([, ...values]) => values), weights: [1.3, 1.2, 1, 0.85, 0.7, 0.7] },
          ]} />
          <ActionLink to="/recruitment/new" add>Add Candidate</ActionLink>
        </div>
      </Heading>
      <Notice state={{ success: location.state?.feedbackSaved && 'Interview feedback saved.' }} />
      <Panel title="Candidate records">
        <div className="hrms-toolbar">
          <Field label="Search candidates" type="search" placeholder="Name, role or department" value={search} onChange={event => setSearch(event.target.value)} />
          <Field label="Filter by department" options={[[ '', 'All departments' ], ...departments.map(name => [name, name])]} value={department} onChange={event => setDepartment(event.target.value)} />
        </div>
        <Notice state={list} />
        <Notice state={deletion} />
        {list.data && <Table paginate columns={[...columns, 'Actions']}
          entries={records.map(candidate => [candidate.id,
            <Link to={'/recruitment/' + candidate.id}>{candidate.full_name}</Link>, candidate.designation, candidate.department, formatDate(candidate.interview_date),
            candidate.resume_id ? <Attachment compact file={{ id: candidate.resume_id, file_name: candidate.resume_name, mime_type: candidate.resume_type,
              uploaded_at: candidate.resume_uploaded_at, uploader: candidate.resume_uploader }} /> : 'Pending',
            <Badge tone={candidate.result === 'Selected' ? 'good' : 'neutral'}>{candidate.result || 'Scheduled'}</Badge>,
            <div className="hrms-inline">
              <Link className="hrms-icon" title="View candidate" aria-label={'View candidate: ' + candidate.full_name} to={'/recruitment/' + candidate.id}><Eye size={20} /></Link>
              <Link className="hrms-icon" title="Edit candidate" aria-label={'Edit candidate: ' + candidate.full_name} to={'/recruitment/' + candidate.id + '?edit=1'}><Pencil size={20} /></Link>
              <button type="button" className="hrms-icon hrms-danger" title="Delete candidate" aria-label={'Delete candidate: ' + candidate.full_name}
                disabled={deletion.busy} onClick={() => remove(candidate)}><Trash2 size={20} /></button>
            </div>])}
          empty={searchTerm || department ? 'No candidates match the selected filters.' : 'No candidates yet.'} />}
      </Panel>
    </>
  );
}

export function CandidateProfile() {
  const { id } = useParams();
  const isNew = id === 'new';
  const profile = useResource(isNew ? null : '/recruitment/' + id);
  const [notice, setNotice] = useState('');
  const [params, setParams] = useSearchParams();
  const editing = params.get('edit') === '1';
  const setEditing = value => setParams(value ? { edit: '1' } : {});
  const location = useLocation();
  const candidate = profile.data?.candidate;
  function refresh(message) {
    setNotice(message);
    profile.reload();
  }

  return (
    <>
      <Link className="hrms-back" to="/recruitment">← Candidate records</Link>
      <Heading title={isNew ? 'Add Candidate' : candidate?.full_name || 'Candidate profile'}>
        {candidate && !editing && <button type="button" className="btn btn-primary" onClick={() => setEditing(true)}>Edit candidate</button>}
      </Heading>
      <Notice state={profile} />
      <Notice state={{ success: notice || (location.state?.saved ? 'Candidate profile saved.' : '') }} />
      {(isNew || (candidate && editing)) && <CandidateForm key={id} initial={candidate || {}} id={isNew ? null : id}
        onSaved={message => { setEditing(false); refresh(message); }} cancel={() => setEditing(false)} />}
      {candidate && !editing && <Panel title="Candidate details">
        <DetailsList entries={[
          ['Candidate name', candidate.full_name], ['Mobile number', candidate.mobile], ['Email', candidate.email],
          ['Applied designation', candidate.designation], ['Department', candidate.department],
          ['Scheduled interview date', formatDate(candidate.interview_date)],
        ]} />
      </Panel>}
      {profile.data && <>
        {!editing&&<>
        <Panel title="Candidate Resume">
          {profile.data.resume ?
            <Attachment file={profile.data.resume} accept={resumeTypes} /> :
            <p className="hrms-muted">No resume uploaded.</p>}
        </Panel>
        </>}
        <FeedbackForm key={id + '-' + editing} data={profile.data} id={id} readOnly={!editing} />
      </>}
    </>
  );
}

function CandidateForm({ id, initial, onSaved, cancel }) {
  const organization = useResource('/settings/organization');
  const [savedId, setSavedId] = useState(id);
  const [resume, setResume] = useState(null);
  const [fileError, setFileError] = useState('');
  const [inputKey, setInputKey] = useState(0);
  const [form, setForm] = useState(initial);
  const [validate, setValidate] = useState(false);
  const action = useAction();
  const navigate = useNavigate();
  const field = name => bound(form, setForm, name);
  const departments = organization.data?.departments || [];
  const selectedDepartment = (form.department || '').trim();
  const departmentOptions = selectedDepartment && !departments.some(item => item.name.toLowerCase() === selectedDepartment.toLowerCase())
    ? [...departments, { id: 'legacy-department', name: selectedDepartment }]
    : departments;
  const designations = (organization.data?.designations || []).filter(item =>
    departmentOptions.some(department => String(department.id) === String(item.department_id) && department.name.toLowerCase() === selectedDepartment.toLowerCase()));
  const selectedDesignation = (form.designation || '').trim();
  const designationOptions = selectedDesignation && !designations.some(item => item.name.toLowerCase() === selectedDesignation.toLowerCase())
    ? [...designations, { id: 'legacy-designation', name: selectedDesignation }]
    : designations;
  const mobileError = /^[0-9]{10}$/.test(form.mobile || '') ? '' : 'Enter exactly 10 digits for the mobile number.';
  const emailError = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email || '') ? '' : 'Enter a valid email address, e.g. candidate@example.com.';

  async function save(event) {
    event.preventDefault();
    setValidate(true);
    if (mobileError || emailError || fileError) {
      action.clear();
      return;
    }
    const saved = await action.run(async () => {
      if (resume) await api('/files/upload-readiness');
      const record = await api(savedId ? '/recruitment/' + savedId : '/recruitment', { method: savedId ? 'PUT' : 'POST', body: form });
      setSavedId(record.id);
      if (resume) {
        try {
          const details = await api('/recruitment/' + record.id);
          await upload(details.resume ? '/files/' + details.resume.id : '/files/candidates/' + record.id + '/resume', resume, details.resume ? 'PUT' : 'POST');
        } catch (error) {
          throw new Error('Candidate details saved, but resume upload failed. Retry Save candidate without refreshing to avoid another record. ' + error.message);
        }
      }
      return record;
    });
    if (saved && id) onSaved('Candidate profile saved.');
    if (saved && !id) navigate('/recruitment/' + saved.id, { replace: true, state: { saved: true } });
  }

  return (
    <Panel title="Candidate details">
      <form onSubmit={save} onInvalid={() => setValidate(true)}>
        <fieldset className="hrms-fieldset" disabled={action.busy}>
          <Notice state={organization} />
          <div className="form-grid hrms-grid">
            <Field label="Candidate name" placeholder="Enter candidate's full name" required maxLength={160} {...field('full_name')} />
            <Field label="Mobile number" type="tel" inputMode="numeric" pattern="[0-9]{10}" placeholder="Enter 10-digit mobile number" maxLength={10} required
              attempted={validate} validationError={mobileError} {...field('mobile')} />
            <Field label="Email" type="email" pattern={'[^\\s@]+@[^\\s@]+\\.[^\\s@]+'} attempted={validate} validationError={emailError} placeholder="candidate@example.com" required maxLength={254} {...field('email')} />
            <Field label="Department" options={[[ '', 'Select a department' ], ...departmentOptions.map(item => [item.name, item.name])]} required
              value={form.department ?? ''} onChange={event => setForm(previous => ({ ...previous, department: event.target.value, designation: '' }))} />
            <Field label="Applied designation" options={[[ '', selectedDepartment ? 'Select a designation' : 'Select a department first', !selectedDepartment ], ...designationOptions.map(item => [item.name, item.name])]} required
              disabled={!selectedDepartment} value={form.designation ?? ''} onChange={event => setForm(previous => ({ ...previous, designation: event.target.value }))} />
            <Field label="Scheduled interview date" type="date" placeholder="Choose the scheduled interview date" required {...field('interview_date')} />
            <div>
              <Field key={inputKey} label="Upload resume" type="file" accept={resumeTypes} error={fileError} onChange={event => {
                const file = event.target.files[0];
                const error = file && !/\.(pdf|doc|docx)$/i.test(file.name) ? 'Choose a PDF, DOC or DOCX resume.' :
                  file && file.size > 8 * 1024 * 1024 ? 'Resume must be no larger than 8 MiB.' : '';
                setFileError(error); setResume(error ? null : file || null);
              }} />
              <small className="hrms-muted">PDF, DOC or DOCX, up to 8 MiB. Uploaded when you save the candidate.</small>
              {(resume || fileError) && <button type="button" className="hrms-text-button" onClick={() => { setResume(null); setFileError(''); setInputKey(value => value + 1); }}>Remove selected file</button>}
            </div>
          </div>
          <div className="hrms-form-actions">
            <Primary busy={action.busy}>Save candidate</Primary>
            {id ? <button type="button" className="btn btn-secondary" onClick={cancel}>Cancel</button> :
              <Link className="btn btn-secondary" to="/recruitment">Cancel</Link>}
          </div>
        </fieldset>
        <Notice state={action} />
      </form>
    </Panel>
  );
}

function FeedbackForm({ id, data, readOnly = false }) {
  const initial = data.feedback || { interview_date: data.candidate.interview_date };
  const [form, setForm] = useState(initial);
  const action = useAction();
  const downloadAction = useAction();
  const navigate = useNavigate();
  const field = name => bound(form, setForm, name);
  const ratings = [['', 'Select rating'], ...[1, 2, 3, 4, 5].map(value => [value, value + ' / 5'])];
  const rejected = form.result === 'Rejected';

  async function save(event) {
    event.preventDefault();
    const saved = await action.run(() => api('/recruitment/' + id + '/feedback', { method: 'PUT', body: form }));
    if (saved) navigate('/recruitment', { state: { feedbackSaved: true } });
  }

  async function downloadFeedback() {
    await downloadAction.run(async () => {
      try {
        const { createInterviewFeedbackPdf } = await import('../utils/interviewFeedbackPdf');
        const pdf = await createInterviewFeedbackPdf(data, formatDate(data.feedback.interview_date));
        addDownload(pdf, 'candidate-' + id + '-interview-feedback.pdf');
      } catch (error) {
        throw new Error('Could not download the feedback PDF. Please try again.', { cause: error });
      }
    });
  }

  if (readOnly) return <Panel title="Interview feedback">
    {data.feedback ? <>
      <DetailsList entries={[
        ['Interview date', formatDate(data.feedback.interview_date)], ['Interviewer name', data.feedback.interviewer],
        ['Technical skills', data.feedback.technical + ' / 5'], ['Communication skills', data.feedback.communication + ' / 5'],
        ['Experience', data.feedback.experience + ' / 5'], ['Interview result', data.feedback.result],
        ['Overall feedback', data.feedback.overall_feedback], ['Remarks', data.feedback.remarks || '—'],
        ...(data.feedback.result === 'Rejected' ? [['Reason for rejection', data.feedback.rejection_reason],
          ...(data.feedback.rejection_reason === 'Other' ? [['Other explanation', data.feedback.other_explanation]] : [])] : []),
      ]}/>
      <div className="hrms-form-actions"><button type="button" className="btn btn-secondary" disabled={downloadAction.busy} onClick={downloadFeedback}>Download feedback</button></div>
      <Notice state={downloadAction}/>
    </> : <p className="hrms-muted">Interview feedback has not been recorded yet.</p>}
  </Panel>;

  return (
    <Panel title="Interview feedback">
      <form onSubmit={save}>
        <fieldset className="hrms-fieldset" disabled={action.busy}>
          <div className="form-grid hrms-grid">
            <Field label="Candidate" value={data.candidate.full_name} readOnly />
            <Field label="Interview date" type="date" placeholder="Choose the actual interview date" required {...field('interview_date')} />
            <Field label="Interviewer name" placeholder="Enter interviewer's full name" required maxLength={160} {...field('interviewer')} />
            <Field label="Technical skills" required options={ratings} {...field('technical')} />
            <Field label="Communication skills" required options={ratings} {...field('communication')} />
            <Field label="Experience" required options={ratings} {...field('experience')} />
            <Field label="Interview result" required options={[['', 'Select an interview result'], 'Selected', 'Rejected', 'Hold']} {...field('result')} />
            {rejected && <Field label="Reason for rejection" required options={[['', 'Select a reason'], ...data.rejectionReasons]} {...field('rejection_reason')} />}
            {rejected && form.rejection_reason === 'Other' &&
              <Field label="Other explanation" placeholder="Explain why the candidate was rejected" required multiline maxLength={3000} {...field('other_explanation')} />}
            <Field label="Overall feedback" placeholder="Summarize the candidate's interview performance" required multiline maxLength={5000} {...field('overall_feedback')} />
            <Field label="Remarks" placeholder="Add any follow-up notes" multiline maxLength={5000} {...field('remarks')} />
          </div>
          <div className="hrms-form-actions">
            <Primary busy={action.busy}>Save feedback</Primary>
            <button type="button" className="btn btn-secondary" onClick={() => { setForm(initial); action.clear(); }}>Cancel changes</button>
            {data.feedback && <button type="button" className="btn btn-secondary" disabled={downloadAction.busy} onClick={downloadFeedback}>
              {downloadAction.busy ? 'Preparing PDF…' : 'Download feedback'}
            </button>}
          </div>
        </fieldset>
        <Notice state={action} />
        <Notice state={downloadAction} />
      </form>
    </Panel>
  );
}
