import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Eye, GraduationCap, HardHat, Pencil, Trash2, Users } from 'lucide-react';
import { api, upload } from '../api/hrms';
import { DocumentGroup } from '../components/Documents';
import ReportActions from '../components/ReportActions';
import { ActionLink, bound, Check, DetailsList, Field, formatDate, Heading, Notice, Panel, Primary, Table, today, useAction, useResource } from '../components/Hrms';

const employeeMobilePattern = /^[0-9]{10}$/;
const employeeEmailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const aadhaarPattern = /^[0-9]{12}$/;

const sections = [
  { type: 'Employee', label: 'Employees', icon: Users },
  { type: 'Worker', label: 'Workers', icon: HardHat },
  { type: 'Intern', label: 'Interns', icon: GraduationCap },
];
function sectionQuery(type) {
  return type === 'Employee' ? '' : '?section=' + type.toLowerCase();
}
function useDirectorySection() {
  const [params] = useSearchParams();
  return sections.find(section => section.type.toLowerCase() === params.get('section')) || sections[0];
}

export function EmployeeDirectory() {
  const section = useDirectorySection();
  const navigate = useNavigate();
  const directory = useResource('/employees');
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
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
  const employees = (directory.data || []).filter(person => (person.record_type || 'Employee') === section.type);
  const departments = new Map();
  for (const employee of employees) {
    const label = employee.department?.trim();
    if (label && !departments.has(label.toLowerCase())) departments.set(label.toLowerCase(), label);
  }
  const selectedDepartment = departments.has(department) ? department : '';
  const query = search.trim().toLowerCase();
  const list = employees.filter(employee =>
    (!selectedDepartment || employee.department?.trim().toLowerCase() === selectedDepartment) &&
    [employee.full_name || section.type + ' #' + employee.id, employee.employee_number, employee.department, employee.designation]
      .some(value => value?.toLowerCase().includes(query)));
  const columns = ['Employee ID', 'Full name', 'Designation', 'Department', 'Joining date', 'Status'];
  const rows = list.map(person => [person.id, person.employee_number || '—', person.full_name || section.type + ' #' + person.id, person.designation || '—', person.department || '—', formatDate(person.joining_date), person.resigned ? 'Resigned' : 'Active']);
  return (
    <>
      <Heading title="Employee Master">
        <div className="hrms-inline">
          <ReportActions title={section.type + ' Master'} disabled={!directory.data} sections={[
            { name: section.label, columns, rows: rows.map(([, ...values]) => values), weights: [0.8, 1.35, 1.15, 0.85, 0.95, 0.65] },
          ]} />
          <ActionLink to={'/employees/new' + sectionQuery(section.type)} add>Add {section.type}</ActionLink>
        </div>
      </Heading>
      <nav className="leave-section-tabs" aria-label="Employee Master sections">
        {sections.map(({type, label, icon: Icon}) => <button key={type} type="button"
          className={type === section.type ? 'active' : ''} aria-pressed={type === section.type}
          onClick={() => { setDepartment(''); setSearch(''); navigate('/employees' + sectionQuery(type)); }}>
          <Icon size={20} aria-hidden="true" />{label}
        </button>)}
      </nav>
      <Panel title={section.type + ' directory'}>
        <div className="hrms-toolbar">
          <Field label={'Search ' + section.label.toLowerCase()} type="search" placeholder="Name, ID or department" value={search} onChange={event => setSearch(event.target.value)} />
          <Field label="Department" options={[['', 'All departments'], ...Array.from(departments).sort((a, b) => a[1].localeCompare(b[1]))]}
            value={selectedDepartment} onChange={event => setDepartment(event.target.value)} />
        </div>
        <Notice state={directory} />
        <Notice state={deletion} />
        {directory.data && <Table key={JSON.stringify([section.type, selectedDepartment, query])} paginate columns={[...columns, 'Actions']}
          entries={rows.map(([id, ...values]) => [id, ...values, <div className="hrms-inline">
              <Link className="hrms-icon" aria-label={'View profile: ' + values[1]} title="View profile" to={'/employees/' + id + sectionQuery(section.type)}><Eye size={20} /></Link>
              {values[5] === 'Active' && <Link className="hrms-icon" aria-label={'Edit employee: ' + values[1]} title="Edit employee" to={'/employees/' + id + '/edit' + sectionQuery(section.type)}><Pencil size={20} /></Link>}
              <button type="button" className="hrms-icon hrms-danger" aria-label={'Delete employee: ' + values[1]} title="Delete employee"
                disabled={deletion.busy} onClick={() => removeEmployee(id, values[1])}><Trash2 size={20} /></button>
            </div>])}
          empty={query || selectedDepartment ? 'No records match your filters.' : 'No ' + section.label.toLowerCase() + ' yet.'} />}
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
  const section = useDirectorySection();
  const type = isNew ? section.type : person?.record_type || 'Employee';
  const editing = isNew || edit;
  const profilePath = '/employees/' + id;
  return (
    <>
      <Link className="hrms-back" to={'/employees' + sectionQuery(type)}>← {type} directory</Link>
      <Heading title={isNew ? 'Add ' + type : person?.full_name || type + ' #' + id}>
        {!editing && person && <div className="hrms-inline">
          <EmployeePhoto employeeId={id} name={person.full_name} />
          <ActionLink to={profilePath + '/edit'}>Edit profile</ActionLink>
          <Link className="btn btn-secondary" to={'/onboarding?employee=' + id}>Onboarding documents</Link>
        </div>}
      </Heading>
      <Notice state={profile} />
      {person && !editing && location.state?.saved && <Notice state={{ success: type + ' profile saved.' }} />}
      {editing && (isNew || person) && <EmployeeForm key={id + type} type={type} id={isNew ? null : id} initial={person || {}} />}
      {person && !editing && <EmployeeProfile person={person} />}
      {person && !editing && <ProfileDocuments key={id} employeeId={id} />}
    </>
  );
}

function EmployeeProfile({ person }) {
  const recordType = person.record_type || 'Employee';
  const idLabel = recordType === 'Worker' ? 'Worker ID' : recordType === 'Intern' ? 'Intern ID' : 'Employee ID';
  return (
    <>
      <Panel title="Personal and employment details">
        <DetailsList entries={[
          [idLabel, person.employee_number], ['Full name', person.full_name],
          ['Designation', person.designation], ['Department', person.department], ['Joining date', formatDate(person.joining_date)],
          ['Birth date', formatDate(person.birth_date)],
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

function EmployeeForm({ id, initial, type }) {
  const worker = type === 'Worker';
  const organization = useResource('/settings/organization');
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
  const [sameAddress, setSameAddress] = useState(false);
  const action = useAction();
  const navigate = useNavigate();
  const field = name => bound(form, setForm, name);
  const isNew = !id;
  const married = form.marital_status === 'Married';
  const departmentOptions = organization.data?.departments || [];
  const currentDepartment = (form.department || '').trim();
  const availableDepartments = currentDepartment && !departmentOptions.some(item => item.name.toLowerCase() === currentDepartment.toLowerCase())
    ? [...departmentOptions, { id: 'legacy-department', name: currentDepartment }]
    : departmentOptions;
  const designationOptions = (organization.data?.designations || []).filter(item =>
    availableDepartments.some(department => String(department.id) === String(item.department_id) && department.name.toLowerCase() === currentDepartment.toLowerCase()));
  const currentDesignation = (form.designation || '').trim();
  const availableDesignations = currentDesignation && !designationOptions.some(item => item.name.toLowerCase() === currentDesignation.toLowerCase())
    ? [...designationOptions, { id: 'legacy-designation', name: currentDesignation }]
    : designationOptions;
  const permanentAddress = (sameAddress ? form.current_address : form.permanent_address) ?? '';
  const nameWords = (form.full_name || '').trim().split(/\s+/u);
  const nameError = worker ? '' : nameWords.length === 3 && nameWords.every(word => /^[\p{L}\p{M}]+(?:['’.-][\p{L}\p{M}]+)*\.?$/u.test(word))
    ? '' : 'Enter exactly 3 name words using letters (first, middle and last name).';
  const mobileError = (worker && !form.mobile) || employeeMobilePattern.test(form.mobile ?? '') ? '' : 'Enter exactly 10 digits for the mobile number.';
  const emergencyError = form.emergency_contact && !employeeMobilePattern.test(form.emergency_contact)
    ? 'Enter exactly 10 digits for the emergency contact number.' : '';
  const emailError = form.email && !employeeEmailPattern.test(form.email)
    ? 'Enter a valid email address.' : '';
  const aadhaarError = ((!worker && isNew) || form.aadhaar_number) && !aadhaarPattern.test(form.aadhaar_number ?? '')
    ? 'Enter exactly 12 digits for the Aadhaar number.' : '';
  const declarationError = worker || form.declaration ? '' : 'Confirm the declaration before saving.';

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
        body: { ...form, record_type: type, birth_date: form.birth_date || (worker ? null : undefined), permanent_address: permanentAddress, spouse_name: married ? form.spouse_name : null },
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
            <Field label={worker ? 'Worker ID' : type === 'Intern' ? 'Intern ID' : 'Employee ID'} placeholder={'Enter ' + (worker ? 'worker' : type === 'Intern' ? 'intern' : 'employee') + ' ID'} required={!worker} maxLength={40} {...field('employee_number')} />
            <Field label="Full name" placeholder="First name Middle name Last name" required={!worker} maxLength={160}
              attempted={validate} validationError={nameError} {...field('full_name')} />
            <Field label="Birth date" type="date" required={!worker && (isNew || Boolean(initial.birth_date))} max={today()} {...field('birth_date')} />
            <Field label="Joining date" type="date" placeholder="Choose the joining date" required={!worker} {...field('joining_date')} />
            <Field label="Annual paid leave allowance" type="number" min={0} max={366} step={1} required={!worker} placeholder="e.g. 10" {...field('paid_leave_allowance')} />
            <Field label="Annual casual leave allowance" type="number" min={0} max={366} step={1} required={!worker} placeholder="e.g. 6" {...field('casual_leave_allowance')} />
            <Field label="Department" options={[[ '', 'Select a department' ], ...availableDepartments.map(item => [item.name, item.name])]} required={!worker}
              value={form.department ?? ''} onChange={event => setForm(previous => ({ ...previous, department: event.target.value, designation: '' }))} />
            <Field label="Designation" options={[[ '', currentDepartment ? 'Select a designation' : 'Select a department first', !currentDepartment ], ...availableDesignations.map(item => [item.name, item.name])]} required={!worker}
              disabled={!currentDepartment} value={form.designation ?? ''} onChange={event => setForm(previous => ({ ...previous, designation: event.target.value }))} />
            <Field label="Mobile number" type="tel" inputMode="numeric" pattern={employeeMobilePattern.source}
              placeholder="Enter 10-digit mobile number" autoComplete="off"
              required={!worker} maxLength={10} attempted={validate} validationError={mobileError} {...field('mobile')} />
          </div>
          <h3 className="hrms-form-section">Contact and addresses</h3>
          <div className="form-grid hrms-grid">
            <Field label="Emergency contact number" type="tel" inputMode="numeric" pattern={employeeMobilePattern.source} placeholder="Enter 10-digit contact number" maxLength={10}
              attempted={validate} validationError={emergencyError} {...field('emergency_contact')} />
            <Field label="Email" type="email" pattern={employeeEmailPattern.source} placeholder="name@example.com" maxLength={254}
              attempted={validate} validationError={emailError} {...field('email')} />
            <label className="hrms-check hrms-span">
              <input type="checkbox" checked={sameAddress} onChange={event => setSameAddress(event.target.checked)} />
              Permanent address same as current address
            </label>
            <Field label="Current address" placeholder="House no., street, city, state and PIN" multiline maxLength={2000}
              required={!worker && (isNew || sameAddress)} {...field('current_address')} />
            <Field label="Permanent address" placeholder="House no., street, city, state and PIN" multiline maxLength={2000}
              required={!worker && isNew && !sameAddress} readOnly={sameAddress} {...field('permanent_address')} value={permanentAddress} />
          </div>
          <h3 className="hrms-form-section">Family, identity and declaration</h3>
          <div className="form-grid hrms-grid">
            <Field label="Father's name" placeholder="Enter father's full name" maxLength={160} {...field('father_name')} />
            <Field label="Mother's name" placeholder="Enter mother's full name" maxLength={160} {...field('mother_name')} />
            <Field label="Marital status" options={[['', 'Select marital status'], 'Married', 'Unmarried']} {...field('marital_status')} />
            {married && <Field label="Spouse name" placeholder="Enter spouse's full name" maxLength={160} required={!worker && isNew} {...field('spouse_name')} />}
            <Field label="Aadhaar number" placeholder="Enter 12-digit Aadhaar number" inputMode="numeric" pattern={aadhaarPattern.source}
              autoComplete="off" maxLength={12} required={!worker && isNew} attempted={validate} validationError={aadhaarError} {...field('aadhaar_number')} />
            <div className="hrms-span"><Check label="I confirm that the information provided above is true and correct to the best of my knowledge."
              name="declaration" form={form} setForm={setForm} required={!worker} attempted={validate} validationError={declarationError} /></div>
          </div>
          <div className="hrms-form-actions">
            <Primary busy={action.busy}>Save {type.toLowerCase()}</Primary>
            <Link className="btn btn-secondary" to={id ? '/employees/' + id : '/employees' + sectionQuery(type)}>Cancel</Link>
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
            [person.record_type === 'Worker' ? 'Worker ID' : person.record_type === 'Intern' ? 'Intern ID' : 'Employee ID']: person.employee_number, 'Full name': person.full_name, Designation: person.designation,
            Department: person.department, 'Joining date': formatDate(person.joining_date), 'Mobile number': person.mobile,
          }).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
        </dl>}
      </Panel>
    </>
  );
}
