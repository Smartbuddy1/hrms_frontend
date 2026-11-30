import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DocumentGroup } from '../components/Documents';
import { employeeOptions, Field, Heading, Notice, Panel, useResource } from '../components/Hrms';
import { hrRole, useAuth } from '../context/AuthContext';
import { Download } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { addDownload } from '../components/Documents';

export default function Onboarding() {
  const { user } = useAuth();
  const hr = hrRole(user);
  const [params, setParams] = useSearchParams();
  const id = hr ? params.get('employee') : user.employee_id;
  const directory = useResource(hr ? '/employees' : null);
  const docs = useResource(id ? '/files/employees/' + id : null);
  const [feedback, setFeedback] = useState(null);
  const person = directory.data?.find(employee => String(employee.id) === id);
  const activeEmployees = (directory.data || []).filter(employee => !employee.resigned);
  async function downloadBundle() {
    if (!docs.data) return;
    const files = docs.data.checklist.flatMap(group => group.files.map(file => ({...file, label: group.label})));
    const pdfs = files.filter(file => file.mime_type === 'application/pdf');
    const images = files.filter(file => file.mime_type?.startsWith('image/'));
    const unsupported = files.length - pdfs.length - images.length;
    if (!pdfs.length && !images.length) {
      setFeedback({id, message: unsupported ? 'No PDF or image documents are available to combine.' : 'No uploaded documents to export.'});
      return;
    }
    const output = await PDFDocument.create();
    let included=0;
    for (const file of files) {
      if (file.mime_type === 'application/pdf') {
        try {
          const {api}=await import('../api/hrms');
          const blob=await api('/files/'+file.id+'/download',{blob:true});
          const source=await PDFDocument.load(await blob.arrayBuffer());
          const pages=await output.copyPages(source,source.getPageIndices());
          pages.forEach(page=>output.addPage(page)); included+=pages.length;
        } catch { unsupported++; }
      } else if(file.mime_type?.startsWith('image/')) {
        try {
          const {api}=await import('../api/hrms');
          const blob=await api('/files/'+file.id+'/download',{blob:true});
          const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});
          const image=file.mime_type.includes('png')?await output.embedPng(data):await output.embedJpg(data);
          const page=output.addPage();const size=image.scale(Math.min(500/image.width,650/image.height));
          page.drawImage(image,{x:(page.getWidth()-size.width)/2,y:(page.getHeight()-size.height)/2,width:size.width,height:size.height});included++;
        } catch { unsupported++; }
      }
    }
    if(!included){setFeedback({id,message:'No supported readable documents could be combined.'});return;}
    addDownload(new Blob([await output.save()],{type:'application/pdf'}), 'employee-documents-'+id+'.pdf');
    setFeedback({id,message: unsupported ? 'PDF downloaded. Some unreadable or Word documents were skipped; download those individually.' : 'All uploaded PDF and image documents downloaded as one PDF. Word documents are available individually.'});
  }

  return (
    <>
      <Heading title={hr ? 'Employee Onboarding' : 'My Documents'}>
        {person && <Link className="btn btn-secondary" to={'/employees/' + id}>Employee profile</Link>}
      </Heading>
      {hr && <Panel title="Employee">
        <Notice state={directory} />
        {directory.data && (activeEmployees.length ?
          <div className="hrms-toolbar"><Field label="Employee" options={employeeOptions(activeEmployees, 'Select employee for onboarding')} value={id || ''}
            onChange={event => setParams(event.target.value ? { employee: event.target.value } : {})} /></div> :
          <p className="hrms-muted"><Link to="/employees/new">Add an employee</Link> to start an onboarding checklist.</p>)}
      </Panel>}
      <Panel title={hr ? 'Joining checklist' : 'Company-issued letters'}>
        <Notice state={docs} />
        {feedback?.id === id && <Notice state={{ success: feedback.message }} />}
        {!id && <p className="hrms-muted">Select an employee to see their documents.</p>}
        {id && docs.data?.checklist?.some(group=>group.files.length>0) && <div className="hrms-onboarding-export"><button type="button" className="btn hrms-report-button pdf" onClick={downloadBundle}><Download size={17}/>Download all documents (PDF)</button></div>}
        {docs.data && (docs.data.checklist.length ?
          <DocumentGroup documents={docs.data.checklist} employeeId={id} editable={hr}
            onSaved={message => { setFeedback({ id, message }); docs.reload(); }} /> :
          <p className="hrms-muted">There are no letters available yet.</p>)}
      </Panel>
    </>
  );
}
