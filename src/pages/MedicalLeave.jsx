import React, { useEffect, useRef, useState } from 'react';
import { Camera, Upload, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api/hrms';
import { addDownload, PreviewDialog } from '../components/Documents';
import ReportActions from '../components/ReportActions';
import './MedicalLeave.css';
import { Field, Check, Notice, Panel, Table, Badge, useAction, useResource, formatDate } from '../components/Hrms';

function createRequestId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let i=0;i<bytes.length;i++) bytes[i]=Math.floor(Math.random()*256);
  bytes[6]=(bytes[6]&0x0f)|0x40; bytes[8]=(bytes[8]&0x3f)|0x80;
  const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
}

function MedicalReport({ id }) {
  const action = useAction();
  const [report, setReport] = useState(null);
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!report) return;
    const objectUrl = URL.createObjectURL(report);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [report]);

  async function open() {
    const blob = await action.run(() => api('/medical-leave/' + id + '/report', { blob: true }));
    if (blob) setReport(blob);
  }
  function close() {
    setReport(null);
    setUrl('');
  }
  function download() {
    const extension = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg' }[report.type];
    addDownload(report, 'medical-report-' + id + (extension ? '.' + extension : ''));
  }
  return <>
    <div className="hrms-inline"><button type="button" className="btn btn-secondary" disabled={action.busy} onClick={open}>
      {action.busy ? 'Loading report…' : 'View report'}
    </button></div>
    <Notice state={action}/>
    {report && url && <PreviewDialog name="Medical report" preview={{ url, image: report.type.startsWith('image/') }}
      close={close} download={download} action={action}/>}
  </>;
}

const emptyRequest={from_date:'',to_date:'',category:'Medical urgency',reason:'',remarks:''};

export function MedicalLeaveForm({ employee, onSubmitted }) {
  const [form,setForm]=useState(emptyRequest);
  const [file,setFile]=useState(null);
  const [fileError,setFileError]=useState('');
  const [requestId,setRequestId]=useState(createRequestId);
  const [completed,setCompleted]=useState(false);
  const [cameraOpen,setCameraOpen]=useState(false);
  const [cameraError,setCameraError]=useState('');
  const video=useRef(null),stream=useRef(null);
  const action=useAction();const browse=useRef(null),camera=useRef(null);
  useEffect(()=>{if(cameraOpen&&video.current)video.current.srcObject=stream.current;},[cameraOpen]);
  useEffect(()=>()=>stream.current?.getTracks().forEach(track=>track.stop()),[]);
  function closeCamera(){stream.current?.getTracks().forEach(track=>track.stop());stream.current=null;setCameraOpen(false);}
  async function startCamera(){
    setCameraError('');
    if(!navigator.mediaDevices?.getUserMedia){camera.current.click();return;}
    try{stream.current=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});setCameraOpen(true);}
    catch{setCameraError('Camera is unavailable or permission was denied. Use Upload medical report instead.');}
  }
  function capture(){
    if(!video.current?.videoWidth){setCameraError('Wait for the camera preview before taking the photo.');return;}
    const canvas=document.createElement('canvas');canvas.width=video.current.videoWidth;canvas.height=video.current.videoHeight;
    canvas.getContext('2d').drawImage(video.current,0,0);
    canvas.toBlob(blob=>{if(blob){choose(new File([blob],'medical-report.jpg',{type:'image/jpeg'}));closeCamera();}else setCameraError('Could not capture photo. Try uploading the report.');},'image/jpeg',0.9);
  }
  const days=form.from_date&&form.to_date&&form.to_date>=form.from_date?(Date.parse(form.to_date)-Date.parse(form.from_date))/86400000+1:'';
  const field=key=>({value:form[key],onChange:e=>setForm({...form,[key]:e.target.value})});
  function changeCategory(category){
    setForm(current=>({...current,category,reason:''}));
  }
  const other=form.category==='Other';
  function choose(f){
    const error=!f?'':! /\.(pdf|png|jpe?g)$/i.test(f.name)?'Choose PDF, JPG or PNG.':!f.size||f.size>8*1024*1024?'Medical report must be non-empty and no larger than 8 MiB.':'';
    setFileError(error);setFile(error?null:f);
  }
  async function submit(e){
    e.preventDefault();if(action.busy||completed)return;
    if(fileError||!form.reason.trim())return;
    const saved=await action.run(async()=>{
      const body=new FormData();
      for(const [key,value] of Object.entries({...form,request_id:requestId,employee_id:String(employee.id),employee_name:employee.full_name}))body.set(key,value);
      if(file)body.set('report',file);
      return api('/public/medical-leave/submit',{method:'POST',body});
    },'Leave request submitted. Awaiting HR approval.');
    if(saved){closeCamera();setCameraError('');setCompleted(true);onSubmitted?.();}
  }
  return <Panel title="Leave details"><form onSubmit={submit}>
    <fieldset className="hrms-fieldset" disabled={action.busy||completed}>
      <div className="form-grid hrms-grid">
        <Field label="Employee name" required readOnly value={employee.full_name}/>
        <Field label="Department" required readOnly value={employee.department}/>
        <Field label="Role / Designation" required readOnly value={employee.designation}/>
        <Field label="From date" type="date" required  {...field('from_date')}/>
        <Field label="To date" type="date" required min={form.from_date}  {...field('to_date')}/>
        <Field label="Number of leave days" readOnly required value={days}/>
        {!other&&<Field label="Leave category" required options={['Medical urgency','Other']}
          value={form.category} onChange={e=>changeCategory(e.target.value)}/>}
        <div className="hrms-span">
          {other&&<button type="button" className="hrms-text-button" onClick={()=>changeCategory('Medical urgency')}>
            Switch to Medical urgency
          </button>}
          <Field key={form.category} label={other?'Leave category — Other (enter reason)':'Medical urgency reason'}
            multiline required autoFocus={other} maxLength={3000} {...field('reason')}
            validationError={!form.reason.trim()?'Enter a leave reason.':''}
            placeholder={other?'Enter your reason for leave':'Explain the medical urgency'}/>
        </div>
        <Field label="Remarks (optional)" multiline maxLength={3000} placeholder="Additional information, if any"  {...field('remarks')}/>
      </div>
      <p>Medical report (optional) — PDF, JPG or PNG, up to 8 MiB. Choose camera or upload.</p>
      <div className="hrms-form-actions">
        <button type="button" className="btn btn-secondary" onClick={startCamera} disabled={cameraOpen}><Camera size={18}/>Camera</button>
        <button type="button" className="btn btn-secondary" onClick={()=>browse.current.click()}><Upload size={18}/>Upload medical report</button>
        <input ref={camera} aria-label="Capture medical report" type="file" accept="image/*" capture="environment" hidden onChange={e=>{choose(e.target.files[0]);e.target.value='';}}/>
        <input ref={browse} aria-label="Upload medical report" type="file" accept=".pdf,.jpg,.jpeg,.png" hidden onChange={e=>{choose(e.target.files[0]);e.target.value='';}}/>
      </div>
      <Notice state={{error:cameraError}}/>
      {cameraOpen&&<div role="group" aria-label="Camera preview"><video ref={video} autoPlay playsInline muted style={{width:'100%',maxWidth:480}}/><div className="hrms-form-actions"><button type="button" className="btn btn-primary" onClick={capture}>Take photo</button><button type="button" className="btn btn-secondary" onClick={closeCamera}>Close camera</button></div></div>}
      {file&&<p>{file.name} <button type="button" className="hrms-text-button" onClick={()=>choose(null)}><X size={16}/>Remove</button></p>}
      {fileError&&<p className="hrms-error" role="alert">{fileError}{' '}
        <button type="button" className="hrms-text-button" onClick={()=>choose(null)}>Continue without report</button>
      </p>}
      <div className="hrms-form-actions"><button type="submit" className="btn btn-primary">{action.busy?'Submitting…':'Submit for HR approval'}</button></div>
    </fieldset><Notice state={action}/>
    {completed&&<button type="button" className="btn btn-secondary" onClick={()=>{setForm(emptyRequest);choose(null);setCompleted(false);setRequestId(createRequestId());action.clear();}}>New request</button>}
  </form></Panel>;
}

export function MedicalLeaveRequests({ hr, onReviewed }) {
  const list=useResource('/medical-leave');
  const [selected,setSelected]=useState(null);
  const [identity,setIdentity]=useState(false);
  const [type,setType]=useState('CL');const [management,setManagement]=useState(false);
  const action=useAction();
  const reportRows=(list.data||[]).map(request=>[
    request.id, request.full_name, request.department, formatDate(request.from_date)+' to '+formatDate(request.to_date), request.days,
    request.category, request.status,
  ]);
  async function review(decision){
    if(action.busy)return;
    if(!window.confirm(decision==='Approved'?'Approve this request? Previously approved days will not be deducted again.':'Reject this leave request?'))return;
    if(await action.run(()=>api('/medical-leave/'+selected.id+'/review',{method:'POST',body:{decision,leave_type:type,approved_management:management,identity_confirmed:identity}}),'Request '+decision.toLowerCase()+'.')){list.reload();setSelected(null);onReviewed?.();}
  }
  return <>
    <Notice state={action}/>
    <div hidden={Boolean(selected)}><Panel
      title={hr ? 'Leave requests and logs' : 'My leave requests'}
      actions={hr ? <ReportActions title="Leave Management Requests" disabled={!list.data} sections={[
        { name: 'Leave requests', columns: ['Employee', 'Department', 'Requested dates', 'Days', 'Category', 'Status'], rows: reportRows.map(([, ...values]) => values), weights: [1.2, 1, 1.5, 0.55, 1, 0.85] },
      ]} /> : null}
    >
    <Notice state={list}/>
    {list.data&&<Table paginate columns={['Employee','Leave dates','Days','Category','Status','Action']} entries={list.data.map(r=>[
      r.id,r.full_name,formatDate(r.from_date)+' to '+formatDate(r.to_date),r.days,r.category,
      <Badge tone={r.status==='Pending'?'warning':r.status==='Approved'?'good':'neutral'}>{r.status}</Badge>,
      <button type="button" className="hrms-text-button" onClick={()=>{setSelected(r);setManagement(false);setIdentity(false);action.clear();}}>View request</button>
    ])} empty="No leave requests yet."/>}
    </Panel></div>
    {selected&&<section className="hrms-panel medical-review" aria-label="Review leave request">
      <div className="medical-review-header"><div><h3>{selected.full_name}</h3><p className="hrms-muted">{[selected.department,selected.designation].filter(Boolean).join(' · ')}</p></div><Badge tone={selected.status==='Pending'?'warning':'neutral'}>{selected.status}</Badge></div>
      <div className="medical-review-summary">
        <div><small>Requested leave</small><strong>{formatDate(selected.from_date)} to {formatDate(selected.to_date)}</strong></div>
        <div><small>Total days</small><strong>{selected.days} days</strong></div>
        <div><small>Leave category</small><strong>{selected.category}</strong></div>
      </div>
      <div><strong>Leave reason</strong><p>{selected.reason}</p>{selected.remarks&&<p className="hrms-muted">Remarks: {selected.remarks}</p>}</div>
      {Boolean(selected.has_report)&&<MedicalReport id={selected.id}/>}
      {hr&&selected.status==='Pending'&&<>
        <div className="medical-approval"><h4>Approval</h4>
          <Field label="Leave type" required options={[["PL","Paid Leave"],["CL","Casual Leave"]]} value={type} onChange={e=>{setType(e.target.value);}}/>
          {!selected.identity_verified && <Check key={selected.id + '-identity'} required name="identity" label="I confirmed this request with the employee" form={{identity}} setForm={next => setIdentity(next.identity)} />}
          <Check key={selected.id + '-management'} required name="management" label="Management has approved this leave" form={{management}} setForm={next => setManagement(next.management)} />
        </div>
        <p className="medical-approval-hint" role="status">{!selected.identity_verified&&!identity?'Confirm the request with the employee to continue.':!management?'Confirm Management approval to continue.':'Confirmations completed. Dates and available balance will be checked when you approve.'}</p>
        <div className="hrms-form-actions"><button type="button" className="btn btn-primary" disabled={action.busy||!management||(!selected.identity_verified&&!identity)} onClick={()=>review('Approved')}>Approve leave</button><button type="button" className="btn btn-secondary hrms-danger" disabled={action.busy} onClick={()=>review('Rejected')}>Reject request</button></div>
      </>}
      <button type="button" className="btn btn-secondary medical-close-request" onClick={()=>setSelected(null)}>Close request</button>
    </section>}
  </>;
}


export default function PublicMedicalLeave() {
  const [name,setName]=useState('');
  const [matches,setMatches]=useState(null);
  const [employee,setEmployee]=useState(null);
  const [revision,setRevision]=useState(0);
  const lookup=useAction();
  async function search(e){
    e.preventDefault();if(lookup.busy)return;
    const result=await lookup.run(()=>api('/public/medical-leave/employee',{method:'POST',body:{name:name.trim()}}));
    if(result){setMatches(result);setEmployee(result.length===1?result[0]:null);setRevision(v=>v+1);}
  }
  return <main className="medical-leave-public">
    <Link className="hrms-back" to="/login">Back to login</Link>
    <header className="medical-leave-intro"><h1>Leave Request</h1>
    <p>No login required. HR will review your request before approving leave.</p></header>
    <Panel title="Find employee"><form className="medical-employee-search" onSubmit={search}>
      <Field label="Search by employee name" required maxLength={160} readOnly={lookup.busy}
        placeholder="Enter first, middle or last name" value={name}
        onChange={e=>{setName(e.target.value);setEmployee(null);setMatches(null);lookup.clear();}}/>
      <button type="submit" className="btn btn-primary" disabled={lookup.busy}>{lookup.busy?'Searching…':'Find employee'}</button>
    </form><Notice state={lookup}/>
      {matches?.length===0&&<p role="status">No matching employee found. Check the spelling or try another part of the name.</p>}
      {matches?.length>1&&<fieldset className="medical-search-results">
        <legend>Select your employee record</legend>
        {matches.map(person=><label key={person.id} className="medical-search-result">
          <input type="radio" name="employee-match" checked={employee?.id===person.id} onChange={()=>setEmployee(person)}/>
          <span><strong>{person.full_name}</strong><small>{person.department} · {person.designation}</small></span>
        </label>)}
      </fieldset>}
    </Panel>
    {employee&&<MedicalLeaveForm key={employee.id+'-'+revision} employee={employee}/>}
  </main>;
}
