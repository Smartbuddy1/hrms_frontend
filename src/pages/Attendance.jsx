import React, { useEffect, useState } from 'react';
import { api } from '../api/hrms';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, ClipboardList } from 'lucide-react';
import './Attendance.css';
import ReportActions from '../components/ReportActions';
import { approval, Badge, bound, daysLabel, employeeOptions, Field, formatDate, Heading, Notice, Panel, Primary, Table, today, useAction, useResource } from '../components/Hrms';
import { hrRole, useAuth } from '../context/AuthContext';
import { MedicalLeaveRequests } from './MedicalLeave';

const monthName = new Intl.DateTimeFormat('en-IN', { month: 'long', timeZone: 'UTC' });
const monthLabel = number => monthName.format(new Date(Date.UTC(2000, number - 1, 1)));
const yesNo = [['no', 'No'], ['yes', 'Yes']];
const leaveName = type => type === 'PL' ? 'Paid Leave' : 'Casual Leave';
const leaveTypes = [['CL', 'CL · Casual Leave'], ['PL', 'PL · Paid Leave']];

function attendanceColumns(leave) {
  return ['Employee', ...(leave ? ['Requested type', 'Application date'] : ['OD site']), 'From date', 'To date',
    'Days', ...(leave ? ['Reason'] : []), 'Management approval', ...(leave ? ['HR approval'] : [])];
}

function attendanceReport(data, leave) {
  const sections = [{
    name: leave ? 'Leave records' : 'Outdoor duty records',
    columns: attendanceColumns(leave),
    weights: leave ? [1.3, 0.9, 0.9, 0.9, 0.9, 0.55, 2.15, 1.1, 0.8] : [1.2, 1.7, 0.9, 0.9, 0.55, 1.15],
    rows: (data?.records || []).map(record => [
      record.full_name, ...(leave ? [leaveName(record.leave_type), formatDate(record.application_date)] : [record.site]),
      formatDate(record.from_date), formatDate(record.to_date), record.days, ...(leave ? [record.reason] : []),
      approval(record.approved_management), ...(leave ? [approval(record.approved_hr)] : []),
    ]),
  }];
  const summary = data?.summary;
  if (!summary) return sections;
  if (leave) {
    sections.push({
      name: 'Annual leave balance', columns: ['Leave type', 'Annual allocation', 'Used', 'Balance'],
      rows: ['CL', 'PL'].map(type => [leaveName(type), summary.allocated[type], summary.used[type], summary.balance[type]]),
    });
  }
  sections.push({
    name: leave ? 'Monthly leave usage' : 'Monthly OD totals',
    columns: leave ? ['Month', 'Casual leave used', 'Paid leave used'] : ['Month', 'OD days'],
    rows: summary.months.map(month => [monthLabel(month.month), ...(leave ? [month.CL, month.PL] : [month.days])]),
  });
  if (!leave) sections.at(-1).rows.push(['Yearly total', summary.total]);
  return sections;
}

export default function Attendance({ module }) {
  const { user } = useAuth();
  const hr = hrRole(user);
  const leave = module === 'leave';
  const [params,setParams] = useSearchParams();
  const tab = params.get('tab') === 'management' ? 'management' : 'records';
  const tabbed = hr && leave;
  function selectTab(value) { setParams(current=>{const next=new URLSearchParams(current);next.set('tab',value);return next;}); }
  const directory = useResource(hr ? '/employees' : null);
  const [filter, setFilter] = useState({ employee: '', year: today().slice(0, 4) });
  const [yearInput, setYearInput] = useState(filter.year);
  const linkedEmployee = params.get('employee');
  const linkedYear = params.get('year');
  useEffect(() => {
    if (linkedEmployee && /^\d{4}$/.test(linkedYear || '')) {
      setFilter({ employee: linkedEmployee, year: linkedYear });
      setYearInput(linkedYear);
    }
  }, [linkedEmployee, linkedYear]);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const records = useResource('/' + module + '?year=' + filter.year + (filter.employee ? '&employee_id=' + filter.employee : ''));
  const title = hr ? (leave ? 'Leave Management' : 'Outdoor Duty') : (leave ? 'My Leave' : 'My Outdoor Duty');

  function saved(form) {
    const year = form.from_date.slice(0, 4);
    setFilter({ employee: String(form.employee_id), year });
    setYearInput(year);
    setNotice(leave ? 'Leave entry saved.' : 'Outdoor duty entry saved.');
    setEditing(null);
    setRevision(value => value + 1);
    records.reload();
    if(tabbed)selectTab('records');
  }

  function applyFilter(event) {
    event.preventDefault();
    setFilter({ ...filter, year: yearInput });
  }

  return (
    <>
      <Heading title={title}>
        {hr && (!tabbed || tab === 'records') && <ReportActions title={leave ? 'Leave Records' : title} context={'Year: ' + filter.year} disabled={!records.data} sections={attendanceReport(records.data, leave)} />}
      </Heading>
      {tabbed&&<div className="leave-section-tabs" role="tablist" aria-label="Leave sections">
        {[[ 'records','Leave Records',ClipboardList ],[ 'management','Leave Management',CalendarDays ]].map(([value,label,Icon],index)=><button
          key={value} type="button" role="tab" id={'leave-tab-'+value} aria-controls={'leave-panel-'+value} aria-selected={tab===value}
          tabIndex={tab===value?0:-1} className={tab===value?'active':''} onClick={()=>selectTab(value)}
          onKeyDown={e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const next=e.key==='Home'?'records':e.key==='End'?'management':index===0?'management':'records';selectTab(next);document.getElementById('leave-tab-'+next)?.focus();}}}>
          <Icon size={21} aria-hidden="true"/>{label}
        </button>)}
      </div>}
      <div hidden={tabbed&&tab!=='management'} role={tabbed?'tabpanel':undefined} id="leave-panel-management" aria-labelledby={tabbed?'leave-tab-management':undefined}>
      {leave&&hr&&<MedicalLeaveRequests hr={hr} onReviewed={()=>records.reload()}/>}
      </div>
      <div hidden={tabbed&&tab!=='records'} role={tabbed?'tabpanel':undefined} id="leave-panel-records" aria-labelledby={tabbed?'leave-tab-records':undefined}>
      {hr && <Panel title={editing ? (leave ? 'Edit leave' : 'Edit outdoor duty') : (leave ? 'Record leave' : 'Record outdoor duty')}>
        <Notice state={directory} />
        <Notice state={{ success: notice }} />
        {directory.data && (directory.data.filter(person=>!person.resigned).length ?
          <AttendanceForm key={editing?.id || 'new-' + revision} module={module} entry={editing} employees={directory.data.filter(person=>!person.resigned)}
            selected={filter.employee} onSaved={saved} cancel={() => setEditing(null)} /> :
          <p className="hrms-muted">Add an employee in Employee Master to record {leave ? 'leave' : 'outdoor duty'}.</p>)}
      </Panel>}
      <Panel title={leave ? 'Leave records' : 'Outdoor duty records'}>
        <form onSubmit={applyFilter} className="hrms-toolbar" aria-label="Record filters">
          {hr && directory.data && <Field label="Filter employee" options={employeeOptions(directory.data.filter(person=>!person.resigned), 'All employees')}
            value={filter.employee} onChange={event => setFilter({ ...filter, employee: event.target.value })} />}
          <Field label="Year" type="number" placeholder="YYYY" min={1000} max={9998} required value={yearInput} onChange={event => setYearInput(event.target.value)} />
          <button className="btn btn-secondary" type="submit">Apply year</button>
        </form>
        <Notice state={records} />
        {records.data && <RecordTable list={records.data.records} leave={leave} editable={hr} onEdit={record => {
          setEditing(record);
          if(tabbed)selectTab('records');
          setNotice('');
          document.querySelector('.page-content')?.scrollTo({ top: 0, behavior: 'smooth' });
        }} />}
      </Panel>
      {records.data?.summary ? <Summary summary={records.data.summary} leave={leave} /> :
        hr && records.data && <p className="hrms-muted">Select an employee in the filter to see monthly and annual totals.</p>}
      </div>
    </>
  );
}

function AttendanceForm({ module, entry, employees, selected, onSaved, cancel }) {
  const leave = module === 'leave';
  const [form, setForm] = useState(entry ?
    { ...entry, approved_management: entry.approved_management ? 'yes' : 'no', approved_hr: entry.approved_hr ? 'yes' : 'no' } :
    { employee_id: selected, application_date: today(), approved_management: 'no', approved_hr: 'no', leave_type: 'CL' });
  const action = useAction();
  const field = name => bound(form, setForm, name);
  const employee = employees.find(person => String(person.id) === String(form.employee_id));
  const dateError = form.from_date && form.to_date && form.to_date < form.from_date ? 'To date must be on or after From date.' : '';
  const days = form.from_date && form.to_date && form.from_date <= form.to_date
    ? (Date.parse(form.to_date) - Date.parse(form.from_date)) / 86400000 + 1 : '';

  async function submit(event) {
    event.preventDefault();
    if (dateError) {
      action.clear();
      return;
    }
    const body = {
      employee_id: form.employee_id, from_date: form.from_date, to_date: form.to_date,
      approved_management: form.approved_management === 'yes',
      ...(leave ? {
        leave_type: form.leave_type, application_date: form.application_date, reason: form.reason, approved_hr: form.approved_hr === 'yes',
      } : { site: form.site }),
    };
    const saved = await action.run(() => api('/' + module + (entry ? '/' + entry.id : ''), {
      method: entry ? 'PUT' : 'POST', body,
    }));
    if (saved) onSaved(form);
  }

  return (
    <form onSubmit={submit}>
      <fieldset className="hrms-fieldset" disabled={action.busy}>
        <div className="form-grid hrms-grid">
          <Field label="Employee" options={employeeOptions(employees)} required {...field('employee_id')} />
          <Field label="Designation" placeholder="Select an employee first" readOnly value={employee?.designation || ''} />
          <Field label="Department" placeholder="Select an employee first" readOnly value={employee?.department || ''} />
          {leave ? <>
            <Field label="Leave type" options={leaveTypes} required {...field('leave_type')} />
            <Field label="Application date" type="date" placeholder="Choose the leave application date" required {...field('application_date')} />
          </> : <Field label="OD site" placeholder="Enter the site name or location" required maxLength={160} {...field('site')} />}
          <Field label="From date" type="date" placeholder="Choose the start date" required {...field('from_date')} />
          <Field label="To date" type="date" placeholder="Choose the end date" required error={dateError} {...field('to_date')} />
          <Field label={leave ? 'Total leave days' : 'Total OD days'} placeholder="Calculated from the date range" readOnly value={days} />
          {leave && <Field label="Leave reason" placeholder="Briefly describe the reason for leave" required maxLength={3000} multiline {...field('reason')} />}
          <Field label="Approved by Management" required options={yesNo} {...field('approved_management')} />
          {leave && <Field label="Approved by HR" required options={yesNo} {...field('approved_hr')} />}
        </div>
        <div className="hrms-form-actions">
          <Primary busy={action.busy}>{leave ? 'Save leave entry' : 'Save duty entry'}</Primary>
          <button type="button" className="btn btn-secondary" onClick={entry ? cancel : () => {
            setForm({ employee_id: selected, application_date: today(), approved_management: 'no', approved_hr: 'no', leave_type: 'CL' });
            action.clear();
          }}>{entry ? 'Cancel edit' : 'Cancel'}</button>
        </div>
      </fieldset>
      <Notice state={action} />
    </form>
  );
}

function RecordTable({ list, leave, editable, onEdit }) {
  const columns = [...attendanceColumns(leave), ...(editable ? ['Actions'] : [])];
  return <Table paginate columns={columns}
    entries={list.map(record => [
      record.id, record.full_name, ...(leave ? [leaveName(record.leave_type), formatDate(record.application_date)] : [record.site]),
      formatDate(record.from_date), formatDate(record.to_date), daysLabel(record.days), ...(leave ? [record.reason] : []),
      <Badge tone={record.approved_management ? 'good' : 'warning'}>{approval(record.approved_management)}</Badge>,
      ...(leave ? [<Badge tone={record.approved_hr ? 'good' : 'warning'}>{approval(record.approved_hr)}</Badge>] : []),
      ...(editable ? [<button className="hrms-text-button" type="button" onClick={() => onEdit(record)}>Edit</button>] : []),
    ])} />;
}

function Summary({ summary, leave }) {
  return (
    <>
      {leave && <Panel title={'Annual leave balance · ' + summary.year}>
        <Table columns={['Leave type', 'Annual allocation', 'Used', 'Balance']}
          entries={['CL', 'PL'].map(type => [type, leaveName(type), daysLabel(summary.allocated[type]), daysLabel(summary.used[type]), daysLabel(summary.balance[type])])} />
        <p className="hrms-summary">Total remaining <strong>{daysLabel(summary.balance.CL + summary.balance.PL)}</strong></p>
        <p className="hrms-muted">Leave counts when both approvals are Yes. Paid leave beyond the annual allowance counts as Casual Leave.</p>
      </Panel>}
      <Panel title={(leave ? 'Monthly leave usage' : 'Monthly OD totals') + ' · ' + summary.year}>
        <Table columns={leave ? ['Month', 'Casual leave used', 'Paid leave used'] : ['Month', 'OD days']}
          entries={summary.months.map(month => [month.month, monthLabel(month.month), ...(leave ? [month.CL, month.PL] : [month.days])])} />
        {!leave && <p className="hrms-summary">Yearly total <strong>{daysLabel(summary.total)}</strong></p>}
      </Panel>
    </>
  );
}
