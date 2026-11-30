import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Eye, Pencil, Trash2 } from 'lucide-react';
import { api, upload } from '../api/hrms';
import { DocumentGroup } from '../components/Documents';
import ReportActions from '../components/ReportActions';
import { ActionLink, bound, Check, DetailsList, Field, formatDate, Heading, Notice, Panel, Primary, Table, useAction, useResource } from '../components/Hrms';

const employeeMobilePattern = /^[0-9]{10}$/;
const employeeEmailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const aadhaarPattern = /^[0-9]{12}$/;

export function EmployeeDirectory() {
  const directory = useResource('/employees');
  const [search, setSearch] = useState('');
  const deletion = useAction();
  async function removeEmployee(id, name) {
    const messages = [
      `Confirmation 1 of 3: Delete employee ${name}?`,
      'Confirmation 2 of 3: Their profile, login, documents, leave and OD records will be permanently deleted. Continue?',
      `Confirmation 3 of 3: This cannot be undone. Permanently delete ${name}?`,
    ];
    for (const message of messages) if (!window.confirm(message)) return;
    if (await deletion.run(() => api('/employees/' + id, { method: 'DELETE', body: { confirmations: 3 } }), 'Employee deleted.')) directory.reload();
  }
  const list = (directory.data || []).filter(employee => [employee.full_name, employee.employee_number, employee.department, employee.designation]
    .some(value => value.toLowerCase().includes(search.trim().toLowerCase())));
  const columns = ['Employee ID', 'Full name', 'Designation', 'Department', 'Joining date', 'Status'];
  const rows = list.map(person => [person.id, person.employee_number, person.full_name, person.designation, person.department, formatDate(person.joining_date), person.resigned ? 'Resigned' : 'Active']);
  return (
    <>
      <Heading title="Employee Master">
        <div className="hrms-inline">
          <ReportActions title="Employee Master" disabled={!directory.data} sections={[
            { name: 'Employees', columns, rows: rows.map(([, ...values]) => values), weights: [0.8, 1.3, 1.2, 1, 0.9] },
          ]} />
          <ActionLink to="/employees/new" add>Add Employee</ActionLink>
        </div>
      </Heading>
      <Panel title="Employee directory">
        <div className="hrms-toolbar">
          <Field label="Search employees" type="search" placeholder="Name, ID or department" value={search} onChange={event => setSearch(event.target.value)} />
        </div>
        <Notice state={directory} />
        <Notice state={deletion} />
        {directory.data && <Table columns={[...columns, 'Actions']}
          entries={rows.map(([id, ...values]) => [id, ...values, <div className="hrms-inline">
              <Link className="hrms-icon" aria-label={'View profile: ' + values[1]} title="View profile" to={'/employees/' + id}><Eye size={20} /></Link>
              {!values[5] && <Link className="hrms-icon" aria-label={'Edit employee: ' + values[1]} title="Edit employee" to={'/employees/' + id + '/edit'}><Pencil size={20} /></Link>}
              <button type="button" className="hrms-icon hrms-danger" aria-label={'Delete employee: ' + values[1]} title="Delete employee"
                disabled={deletion.busy} onClick={() => removeEmployee(id, values[1])}><Trash2 size={20} /></button>
            </div>])}
          empty={search.trim() ? 'No employees match your search.' : 'No employees yet.'} />}
      </Panel>
    </>
  );
}

export function EmployeeDetails({ edit = false }) {
  const { id } = useParams();
  const isNew = id === 'new';
  const profile = useResource(isNew ? null : '/employees/' + id);
  const location = useLocation();
  const person = profile.data;
  const editing = isNew || edit;
  const profilePath = '/employees/' + id;
  return (
    <>
      <Link className="hrms-back" to="/employees">← Employee directory</Link>
      <Heading title={isNew ? 'Add Employee' : person?.full_name || 'Employee profile'}>
        {!editing && person && <div className="hrms-inline">
          <EmployeePhoto employeeId={id} name={person.full_name} />
          <ActionLink to={profilePath + '/edit'}>Edit profile</ActionLink>
          <Link className="btn btn-secondary" to={'/onboarding?employee=' + id}>Onboarding documents</Link>
        </div>}
      </Heading>
      <Notice state={profile} />
      {person && !editing && location.state?.saved && <Notice state={{ success: 'Employee profile saved.' }} />}
      {editing && (isNew || person) && <EmployeeForm key={id} id={isNew ? null : id} initial={person || {}} />}
      {person && !editing && <EmployeeProfile person={person} />}
      {person && !editing && <ProfileDocuments key={id} employeeId={id} />}
    </>
  );
}

function EmployeeProfile({ person }) {
  return (
    <>
      <Panel title="Personal and employment details">
        <DetailsList entries={[
          ['Employee ID', person.employee_number], ['Full name', person.full_name],
          ['Designation', person.designation], ['Department', person.department], ['Joining date', formatDate(person.joining_date)],
          ['Annual paid leave allowance', String(person.paid_leave_allowance ?? 6)],
          ['Annual casual leave allowance', String(person.casual_leave_allowance ?? 6)],
          ['Mobile number', person.mobile], ['Emergency contact number', person.emergency_contact], ['Email', person.email],
          ['Current address', person.current_address], ['Permanent address', person.permanent_address],
        ]} />
      </Panel>
      <Panel title="Family, identity and declaration">
        <DetailsList entries={[
          ["Father's name", person.father_name], ["Mother's name", person.mother_name], ['Marital status', person.marital_status],
          ...(person.marital_status === 'Married' ? [['Spouse name', person.spouse_name]] : []),
          ['Aadhaar number', person.aadhaar_number ? '•••• •••• ' + person.aadhaar_number.slice(-4) : null],
          ['Declaration', person.declaration ? 'Confirmed' : 'Pending'],
        ]} />
      </Panel>
    </>
  );
}

function EmployeeForm({ id, initial }) {
  const [savedId, setSavedId] = useState(id);
  const [photo, setPhoto] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoInputKey, setPhotoInputKey] = useState(0);
  const [removePhoto, setRemovePhoto] = useState(false);
  const photoDocs = useResource(savedId ? '/files/employees/' + savedId : null);
  const existingPhoto = photoDocs.data?.personal.find(item => item.kind === 'photo')?.files[0];
  useEffect(() => {
    if (!photo) { setPhotoPreview(''); return; }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  const [form, setForm] = useState(() => {
    const { id: employeeId, has_login, previous_employment, pf_applicable, esic_applicable, signature_date, ...details } = initial;
    return { ...details, paid_leave_allowance: details.paid_leave_allowance ?? 6, casual_leave_allowance: details.casual_leave_allowance ?? 6, declaration: Boolean(details.declaration) };
  });
  const [validate, setValidate] = useState(false);
  const suggestedId = useResource(!id ? '/employees/next-id' : null);
  useEffect(() => {
    if (!id && suggestedId.data) setForm(current => current.employee_number == null
      ? { ...current, employee_number: suggestedId.data.employee_number } : current);
  }, [id, suggestedId.data]);
  const [sameAddress, setSameAddress] = useState(false);
  const action = useAction();
  const navigate = useNavigate();
  const field = name => bound(form, setForm, name);
  const isNew = !id;
  const married = form.marital_status === 'Married';
  const permanentAddress = (sameAddress ? form.current_address : form.permanent_address) ?? '';
  const nameWords = (form.full_name || '').trim().split(/\s+/u);
  const nameError = nameWords.length === 3 && nameWords.every(word => /^[\p{L}\p{M}]+(?:['’.-][\p{L}\p{M}]+)*\.?$/u.test(word))
    ? '' : 'Enter exactly 3 name words using letters (first, middle and last name).';
  const mobileError = employeeMobilePattern.test(form.mobile ?? '') ? '' : 'Enter exactly 10 digits for the mobile number.';
  const emergencyError = (isNew || form.emergency_contact) && !employeeMobilePattern.test(form.emergency_contact || '')
    ? 'Enter exactly 10 digits for the emergency contact number.' : '';
  const emailError = (isNew || form.email) && !employeeEmailPattern.test(form.email ?? '')
    ? 'Enter a valid email address.' : '';
  const aadhaarError = (isNew || form.aadhaar_number) && !aadhaarPattern.test(form.aadhaar_number ?? '')
    ? 'Enter exactly 12 digits for the Aadhaar number.' : '';
  const declarationError = form.declaration ? '' : 'Confirm the declaration before saving.';

  async function save(event) {
    event.preventDefault();
    setValidate(true);
    if (nameError || mobileError || emergencyError || emailError || aadhaarError || declarationError || photoError) {
      action.clear();
      return;
    }
    const saved = await action.run(async () => {
      if (photo) {
        try {
          await api('/files/upload-readiness');
        } catch (error) {
          throw new Error('Photo upload is unavailable. No employee details were saved by this attempt. ' + error.message);
        }
      }
      const record = await api(savedId ? '/employees/' + savedId : '/employees', {
        method: savedId ? 'PUT' : 'POST',
        body: { ...form, permanent_address: permanentAddress, spouse_name: married ? form.spouse_name : null },
      });
      setSavedId(record.id);
      if (removePhoto && !photo) {
        try {
          const docs = await api('/files/employees/' + record.id);
          const existing = docs.personal.find(item => item.kind === 'photo')?.files[0];
          if (existing) await api('/files/' + existing.id, { method: 'DELETE' });
        } catch (error) {
          throw new Error('Employee details saved, but photo removal failed. Retry Save employee. ' + error.message);
        }
      }
      if (photo) {
        try {
          const docs = await api('/files/employees/' + record.id);
          const existing = docs.personal.find(item => item.kind === 'photo')?.files[0];
          await upload(existing ? '/files/' + existing.id : '/files/employees/' + record.id + '/photo', photo, existing ? 'PUT' : 'POST');
        } catch (error) {
          throw new Error('Employee details saved, but the photo was not uploaded. ' + error.message + ' Retry Save employee to upload it without creating another employee.');
        }
      }
      return record;
    });
    if (saved) navigate('/employees/' + saved.id, { replace: true, state: { saved: true } });
  }

  return (
    <Panel title="Personal and employment details">
      <Notice state={suggestedId} />
      <form onSubmit={save} onInvalid={() => setValidate(true)}>
        <fieldset className="hrms-fieldset" disabled={action.busy}>
          <div className="hrms-employee-photo-field">
            <Field key={photoInputKey} label="Add photo" type="file" accept=".jpg,.jpeg,.png" error={photoError} onChange={event => {
              const file = event.target.files[0];
              const error = file && (!/\.(jpe?g|png)$/i.test(file.name) || !['image/jpeg', 'image/png'].includes(file.type))
                ? 'Choose a JPG or PNG photo.' : file && file.size > 8 * 1024 * 1024 ? 'Photo must be no larger than 8 MiB.' : '';
              setPhotoError(error);
              setPhoto(error ? null : file || null);
              if (file && !error) setRemovePhoto(false);
            }} />
            <small className="hrms-muted">JPG or PNG, up to 8 MiB. Uploaded when you save the employee.</small>
            {photoPreview && <img className="hrms-employee-photo" src={photoPreview} alt="Selected employee photo" />}
            {!photoPreview && existingPhoto && !removePhoto && <EmployeePhoto employeeId={savedId} name={form.full_name || 'Employee'} />}
            {(photo || photoError || (existingPhoto && !removePhoto)) && <button type="button" className="btn btn-secondary hrms-danger" onClick={() => {
              setPhoto(null); setPhotoError(''); setRemovePhoto(true); setPhotoInputKey(value => value + 1);
            }}>Remove photo</button>}
            {removePhoto && existingPhoto && <p className="hrms-muted">Photo will be removed when you save. Cancel keeps the existing photo.</p>}
            <Notice state={photoDocs} />
          </div>
          <div className="form-grid hrms-grid">
            <Field label="Employee ID" placeholder="Enter employee ID" required maxLength={40} {...field('employee_number')} />
            <Field label="Full name" placeholder="First name Middle name Last name" required maxLength={160}
              error={validate && nameError} {...field('full_name')} />
            <Field label="Joining date" type="date" placeholder="Choose the joining date" required {...field('joining_date')} />
            <Field label="Annual paid leave allowance" type="number" min={0} max={366} step={1} required placeholder="e.g. 10" {...field('paid_leave_allowance')} />
            <Field label="Annual casual leave allowance" type="number" min={0} max={366} step={1} required placeholder="e.g. 6" {...field('casual_leave_allowance')} />
            <Field label="Designation" placeholder="e.g. Service Engineer" required maxLength={120} {...field('designation')} />
            <Field label="Department" placeholder="e.g. Field Service" required maxLength={120} {...field('department')} />
            <Field label="Mobile number" type="tel" inputMode="numeric" pattern={employeeMobilePattern.source}
              placeholder="Enter 10-digit mobile number" autoComplete="off"
              required maxLength={10} error={validate && mobileError} {...field('mobile')} />
          </div>
          <h3 className="hrms-form-section">Contact and addresses</h3>
          <div className="form-grid hrms-grid">
            <Field label="Emergency contact number" type="tel" inputMode="numeric" pattern={employeeMobilePattern.source} placeholder="Enter 10-digit contact number" maxLength={10}
              required={isNew} error={validate && emergencyError} {...field('emergency_contact')} />
            <Field label="Email" type="email" pattern={employeeEmailPattern.source} placeholder="name@example.com" maxLength={254}
              required={isNew} error={validate && emailError} {...field('email')} />
            <label className="hrms-check hrms-span">
              <input type="checkbox" checked={sameAddress} onChange={event => setSameAddress(event.target.checked)} />
              Permanent address same as current address
            </label>
            <Field label="Current address" placeholder="House no., street, city, state and PIN" multiline maxLength={2000}
              required={isNew || sameAddress} {...field('current_address')} />
            <Field label="Permanent address" placeholder="House no., street, city, state and PIN" multiline maxLength={2000}
              required={isNew && !sameAddress} readOnly={sameAddress} {...field('permanent_address')} value={permanentAddress} />
          </div>
          <h3 className="hrms-form-section">Family, identity and declaration</h3>
          <div className="form-grid hrms-grid">
            <Field label="Father's name" placeholder="Enter father's full name" maxLength={160} required={isNew} {...field('father_name')} />
            <Field label="Mother's name" placeholder="Enter mother's full name" maxLength={160} required={isNew} {...field('mother_name')} />
            <Field label="Marital status" options={[['', 'Select marital status'], 'Married', 'Unmarried']} required={isNew} {...field('marital_status')} />
            {married && <Field label="Spouse name" placeholder="Enter spouse's full name" maxLength={160} required={isNew} {...field('spouse_name')} />}
            <Field label="Aadhaar number" placeholder="Enter 12-digit Aadhaar number" inputMode="numeric" pattern={aadhaarPattern.source}
              autoComplete="off" maxLength={12} required={isNew} error={validate && aadhaarError} {...field('aadhaar_number')} />
            <div className="hrms-span"><Check label="I confirm that the information provided above is true and correct to the best of my knowledge."
              name="declaration" form={form} setForm={setForm} required error={validate && declarationError} /></div>
          </div>
          <div className="hrms-form-actions">
            <Primary busy={action.busy}>Save employee</Primary>
            <Link className="btn btn-secondary" to={id ? '/employees/' + id : '/employees'}>Cancel</Link>
          </div>
        </fieldset>
        <Notice state={action} />
      </form>
    </Panel>
  );
}

function EmployeePhoto({ employeeId, name }) {
  const [url, setUrl] = useState('');
  const [state, setState] = useState({ loading: true });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl;
    setUrl('');
    setState({ loading: true });
    (async () => {
      try {
        const docs = await api('/files/employees/' + employeeId, { signal: controller.signal });
        const file = docs.personal.find(item => item.kind === 'photo')?.files[0];
        if (file) {
          const blob = await api('/files/' + file.id + '/view', { blob: true, signal: controller.signal });
          if (controller.signal.aborted) return;
          objectUrl = URL.createObjectURL(blob);
          setUrl(objectUrl);
        }
        setState({});
      } catch (error) {
        if (!controller.signal.aborted) setState({ error: 'Could not load employee photo.' });
      }
    })();
    return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [employeeId, attempt]);
  return <div className="hrms-employee-photo-box">
    {url ? <img className="hrms-employee-photo" src={url} alt={name + ' photo'} /> :
      <div className="hrms-employee-photo hrms-photo-placeholder">{state.loading ? 'Loading photo…' : state.error ? 'Photo unavailable' : 'No photo'}</div>}
    {state.error && <button type="button" className="hrms-text-button" onClick={() => setAttempt(value => value + 1)}>Retry photo</button>}
  </div>;
}

function ProfileDocuments({ employeeId }) {
  const docs = useResource('/files/employees/' + employeeId);
  const uploaded = docs.data?.checklist.filter(item => item.status === 'Uploaded');
  return (
    <>
      <Notice state={docs} />
      {uploaded && <Panel title="Uploaded onboarding documents">
        {uploaded.length ? <DocumentGroup documents={uploaded} employeeId={employeeId} /> :
          <p className="hrms-muted">There are no onboarding documents for this employee yet.</p>}
      </Panel>}
    </>
  );
}

export function MyProfile() {
  const profile = useResource('/profile');
  const person = profile.data;
  return (
    <>
      <Heading title="My Profile" />
      <Panel title="Employment details">
        <Notice state={profile} />
        {person && <dl className="hrms-details">
          {Object.entries({
            'Employee ID': person.employee_number, 'Full name': person.full_name, Designation: person.designation,
            Department: person.department, 'Joining date': formatDate(person.joining_date), 'Mobile number': person.mobile,
          }).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
        </dl>}
      </Panel>
    </>
  );
}
