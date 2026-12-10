import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DocumentGroup } from '../components/Documents';
import { employeeOptions, Field, Heading, Notice, Panel, useResource } from '../components/Hrms';
import { hrRole, useAuth } from '../context/AuthContext';
import { Download } from 'lucide-react';
import { onboardingPdf } from '../utils/onboardingPdf';
import { api } from '../api/hrms';
import { addDownload } from '../components/Documents';

export default function Onboarding() {
  const { user } = useAuth();
  const hr = hrRole(user);
  const [params, setParams] = useSearchParams();
  const id = hr ? params.get('employee') : user.employee_id;
  const directory = useResource(hr ? '/employees' : null);
  const docs = useResource(id ? '/files/employees/' + id : null);
  const [feedback, setFeedback] = useState(null);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const person = directory.data?.find(employee => String(employee.id) === id);
  const activeEmployees = (directory.data || []).filter(employee => !employee.resigned);
  const matchingEmployees = activeEmployees.filter(employee =>
    [employee.full_name, employee.employee_number, employee.department, employee.designation]
      .some(value => value?.toLowerCase().includes(employeeSearch.trim().toLowerCase())));
  const [exporting, setExporting] = useState(false);
  async function downloadBundle() {
    if (!docs.data || exporting) return;
    const files = docs.data.checklist.flatMap(group => group.files.map(file => ({ ...file, label: group.label })));
    setExporting(true);
    setFeedback(null);
    try {
      const bytes = await onboardingPdf(files, async file => {
        const blob = await api('/files/' + file.id + '/download', { blob: true });
        return blob.arrayBuffer();
      });
      addDownload(new Blob([bytes], { type: 'application/pdf' }), 'employee-documents-' + id + '.pdf');
      setFeedback({ id, success: 'All documents included in the PDF.' });
    } catch (error) {
      setFeedback({ id, error: error.message || 'Could not create the PDF. Try again.' });
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <Heading title={hr ? 'Employee Onboarding' : 'My Documents'}>
        {person && <Link className="btn btn-secondary" to={'/employees/' + id}>Employee profile</Link>}
      </Heading>
      {hr && <Panel title="Employee">
        <Notice state={directory} />
        {directory.data && (activeEmployees.length ?
          <div className="hrms-toolbar">
            <Field label="Search employees, workers or interns" type="search" placeholder="Enter name or ID" value={employeeSearch} onChange={event => setEmployeeSearch(event.target.value)} />
            <Field label="Select employee, worker or intern" options={employeeOptions(matchingEmployees, 'Select a record for onboarding')} value={id || ''}
              onChange={event => setParams(event.target.value ? { employee: event.target.value } : {})} />
          </div> :
          <p className="hrms-muted"><Link to="/employees/new">Add an employee</Link> to start an onboarding checklist.</p>)}
      </Panel>}
      <Panel title={hr ? 'Joining checklist' : 'Company-issued letters'}>
        <Notice state={docs} />
        {feedback && feedback.id === id && <Notice state={feedback} />}
        {!id && <p className="hrms-muted">Select an employee to see their documents.</p>}
        {id && docs.data?.checklist?.some(group=>group.files.length>0) && <div className="hrms-onboarding-export"><button type="button" className="btn hrms-report-button pdf" disabled={exporting} onClick={downloadBundle}><Download size={17}/>{exporting ? 'Preparing PDF?' : 'Download all documents (PDF)'}</button></div>}
        {docs.data && (docs.data.checklist.length ?
          <DocumentGroup documents={docs.data.checklist} employeeId={id} editable={hr} autoUpload
            onSaved={message => { setFeedback({ id, success: message }); docs.reload(); }} /> :
          <p className="hrms-muted">There are no letters available yet.</p>)}
      </Panel>
    </>
  );
}
