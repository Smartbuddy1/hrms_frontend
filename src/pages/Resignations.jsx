import React, { useState } from 'react';
import { api } from '../api/hrms';
import { bound, employeeOptions, Field, formatDate, Heading, Notice, Panel, Primary, Table, useAction, useResource } from '../components/Hrms';
import ReportActions from '../components/ReportActions';
const states = ['Pending', 'In progress', 'Complete'];
const empty = { employee: '', received: '', proposed: '', confirmed: '', handover: 'Pending', assets: 'Pending', handover_to_id: '' };
export default function Resignations() {
  const directory = useResource('/employees');
  const records = useResource('/resignations');
  const [draft, setDraft] = useState(empty);
  const action = useAction();
  const availableEmployees = (directory.data || []).filter(person => String(person.id) === draft.employee || !(records.data || []).some(record => String(record.employee_id) === String(person.id)));
  const field = name => bound(draft, setDraft, name);
  const recipients = (directory.data || []).filter(person => !person.resigned && String(person.id) !== draft.employee);
  const dateError = (draft.proposed && draft.proposed < draft.received) || (draft.confirmed && draft.confirmed < draft.received)
    ? 'Last working days must be on or after the resignation received date.' : '';
  const columns = ['Employee', 'Employee no.', 'Resignation received', 'Proposed last day', 'Confirmed last day', 'Handover to', 'Handover', 'Asset clearance'];
  const values = row => [row.full_name, row.employee_number, formatDate(row.received), formatDate(row.proposed), formatDate(row.confirmed), row.handover_to_display || 'Not assigned', row.handover, row.assets];
  async function submit(event) {
    event.preventDefault();
    if (dateError) return;
    const saved = await action.run(() => api('/resignations', { method: 'POST', body: {
      id: draft.id, employee_id: draft.employee, received: draft.received, proposed: draft.proposed, confirmed: draft.confirmed, handover: draft.handover, assets: draft.assets, handover_to_id: draft.handover_to_id,
    } }), 'Resignation submitted successfully.');
    if (saved) { records.reload(); directory.reload(); setDraft(empty); }
  }
  return <>
    <Heading title="Resignations"><ReportActions title="Resignations" disabled={!records.data} sections={[
      { name: 'Saved exit records', columns, rows: (records.data || []).map(values) },
    ]} /></Heading>
    <Panel title="Exit record">
      <p className="hrms-muted">One resignation per employee. Use Load record below to update an existing resignation.</p>
      <Notice state={directory} />
      <form onSubmit={submit}>
        <fieldset className="hrms-fieldset" disabled={action.busy}>
          <div className="form-grid hrms-grid hrms-form-section">
            <Field label="Employee" required options={employeeOptions(availableEmployees, 'Select employee')} disabled={!directory.data || !records.data || Boolean(draft.id)} {...field('employee')}
              onChange={event => setDraft({ ...draft, employee: event.target.value, handover_to_id: draft.handover_to_id === event.target.value ? '' : draft.handover_to_id })} />
            <Field label="Resignation received" type="date" required {...field('received')} />
            <Field label="Proposed last working day" type="date" required min={draft.received} {...field('proposed')} />
            <Field label="Confirmed last working day" type="date" required min={draft.received} {...field('confirmed')} />
            <Field label="Handover status" required options={states} {...field('handover')} />
            <Field label="Handover to" required options={employeeOptions(recipients, 'Select handover recipient')} disabled={!directory.data} {...field('handover_to_id')} />
            <Field label="Asset clearance" required options={states} {...field('assets')} />
          </div>
          <div className="hrms-form-actions">
            <Primary busy={action.busy} disabled={!directory.data || !records.data || Boolean(dateError)}>{draft.id ? 'Update exit record' : 'Submit exit record'}</Primary>
            <button className="btn btn-secondary" type="button" onClick={() => { setDraft(empty); action.clear(); }}>Clear form</button>
          </div>
        </fieldset>
        <Notice state={action} />
      </form>
    </Panel>
    <Panel title="Submitted resignations">
      <Notice state={records} />
      {records.data && <Table paginate columns={[...columns, 'Actions']} empty="No resignations submitted yet." entries={records.data.map(row => [row.id, ...values(row),
        <button type="button" className="hrms-text-button" disabled={action.busy} onClick={() => {
          setDraft({ id: row.id, employee: String(row.employee_id), received: row.received, proposed: row.proposed, confirmed: row.confirmed, handover: row.handover, assets: row.assets, handover_to_id: row.handover_to_id ? String(row.handover_to_id) : '' });
          action.clear(); document.querySelector('.hrms-content')?.scrollTo({ top: 0, behavior: 'smooth' });
        }}>Load record</button>,
      ])} />}
    </Panel>
  </>;
}
