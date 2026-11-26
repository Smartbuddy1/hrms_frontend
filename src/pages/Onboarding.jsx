import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DocumentGroup } from '../components/Documents';
import { employeeOptions, Field, Heading, Notice, Panel, useResource } from '../components/Hrms';
import { hrRole, useAuth } from '../context/AuthContext';

export default function Onboarding() {
  const { user } = useAuth();
  const hr = hrRole(user);
  const [params, setParams] = useSearchParams();
  const id = hr ? params.get('employee') : user.employee_id;
  const directory = useResource(hr ? '/employees' : null);
  const docs = useResource(id ? '/files/employees/' + id : null);
  const [feedback, setFeedback] = useState(null);
  const person = directory.data?.find(employee => String(employee.id) === id);

  return (
    <>
      <Heading title={hr ? 'Employee Onboarding' : 'My Documents'}>
        {person && <Link className="btn btn-secondary" to={'/employees/' + id}>Employee profile</Link>}
      </Heading>
      {hr && <Panel title="Employee">
        <Notice state={directory} />
        {directory.data && (directory.data.length ?
          <div className="hrms-toolbar"><Field label="Employee" options={employeeOptions(directory.data, 'Select employee for onboarding')} value={id || ''}
            onChange={event => setParams(event.target.value ? { employee: event.target.value } : {})} /></div> :
          <p className="hrms-muted"><Link to="/employees/new">Add an employee</Link> to start an onboarding checklist.</p>)}
      </Panel>}
      <Panel title={hr ? 'Joining checklist' : 'Company-issued letters'}>
        <Notice state={docs} />
        {feedback?.id === id && <Notice state={{ success: feedback.message }} />}
        {!id && <p className="hrms-muted">Select an employee to see their documents.</p>}
        {docs.data && (docs.data.checklist.length ?
          <DocumentGroup documents={docs.data.checklist} employeeId={id} editable={hr}
            onSaved={message => { setFeedback({ id, message }); docs.reload(); }} /> :
          <p className="hrms-muted">There are no letters available yet.</p>)}
      </Panel>
    </>
  );
}
