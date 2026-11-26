import React, { useEffect, useRef, useState } from 'react';
import { Camera, Upload, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api/hrms';
import './MedicalLeave.css';
import { Field, Notice, Panel, Table, Badge, useAction, useResource, formatDate } from '../components/Hrms';

function MedicalReport({ id }) {
  const action=useAction();
  const [url,setUrl]=useState(null);
  useEffect(()=>()=>{if(url)URL.revokeObjectURL(url);},[url]);
  async function open(download=false){
    const blob=await action.run(()=>api('/medical-leave/'+id+'/report'+(download?'?download=1':''),{blob:true}));
    if(!blob)return;
    if(download){const {addDownload}=await import('../components/Documents');addDownload(blob,'medical-report.'+(blob.type==='application/pdf'?'pdf':blob.type==='image/png'?'png':'jpg'));}
    else setUrl(URL.createObjectURL(blob));
  }
  return <><div className="hrms-inline"><button type="button" className="hrms-text-button" onClick={()=>open()}>View report</button><button type="button" className="hrms-text-button" onClick={()=>open(true)}>Download</button></div><Notice state={action}/>
    {url&&<div role="dialog" aria-label="Medical report preview"><button type="button" className="btn btn-secondary" onClick={()=>setUrl(null)}>Close report</button><iframe title="Medical report" src={url} style={{width:'100%',height:400}}/></div>}</>;
}

export function MedicalLeaveForm({ employee, onSubmitted }) {
  const [form,setForm]=useState({from_date:'',to_date:'',reason:'',remarks:''});
  const [file,setFile]=useState(null);
  const [fileError,setFileError]=useState('');
  const [requestId,setRequestId]=useState(()=>crypto.randomUUID());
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
  function choose(f){
    const error=!f?'':! /\.(pdf|png|jpe?g)$/i.test(f.name)?'Choose PDF, JPG or PNG.':!f.size||f.size>8*1024*1024?'Medical report must be non-empty and no larger than 8 MiB.':'';
    setFileError(error);setFile(error?null:f);
  }
  async function submit(e){
    e.preventDefault();if(action.busy||completed)return;
    if(!file){setFileError('A medical report is required. Use camera or upload.');return;}
    const saved=await action.run(async()=>{
      const body=new FormData();
      for(const [key,value] of Object.entries({...form,request_id:requestId,employee_id:String(employee.id),employee_name:employee.full_name}))body.set(key,value);
      body.set('report',file);
      return api('/public/medical-leave/submit',{method:'POST',body});
    },'Medical leave request submitted. Awaiting HR approval.');
    if(saved){setCompleted(true);onSubmitted?.();}
  }
  return <Panel title="Medical Leave Request"><form onSubmit={submit}>
    <fieldset className="hrms-fieldset" disabled={action.busy||completed}>
      <div className="form-grid hrms-grid">
        <Field label="Employee name" required readOnly value={employee.full_name}/>
        <Field label="Department" required readOnly value={employee.department}/>
        <Field label="Role / Designation" required readOnly value={employee.designation}/>
        <Field label="From date" type="date" required  {...field('from_date')}/>
        <Field label="To date" type="date" required min={form.from_date}  {...field('to_date')}/>
        <Field label="Number of leave days" readOnly required value={days}/>
        <Field label="Leave category" readOnly required value="Medical urgency"/>
        <Field label="Medical urgency reason" multiline required maxLength={3000} placeholder="Explain the medical urgency"  {...field('reason')}/>
        <Field label="Remarks (optional)" multiline maxLength={3000} placeholder="Additional information, if any"  {...field('remarks')}/>
      </div>
      <p>Medical report required — PDF, JPG or PNG, up to 8 MiB. Choose camera or upload.</p>
      <div className="hrms-form-actions">
        <button type="button" className="btn btn-secondary" onClick={startCamera} disabled={cameraOpen}><Camera size={18}/>Camera</button>
        <button type="button" className="btn btn-secondary" onClick={()=>browse.current.click()}><Upload size={18}/>Upload medical report</button>
        <input ref={camera} aria-label="Capture medical report" type="file" accept="image/*" capture="environment" hidden onChange={e=>{choose(e.target.files[0]);e.target.value='';}}/>
        <input ref={browse} aria-label="Upload medical report" type="file" accept=".pdf,.jpg,.jpeg,.png" hidden onChange={e=>{choose(e.target.files[0]);e.target.value='';}}/>
      </div>
      <Notice state={{error:cameraError}}/>
      {cameraOpen&&<div role="group" aria-label="Camera preview"><video ref={video} autoPlay playsInline muted style={{width:'100%',maxWidth:480}}/><div className="hrms-form-actions"><button type="button" className="btn btn-primary" onClick={capture}>Take photo</button><button type="button" className="btn btn-secondary" onClick={closeCamera}>Close camera</button></div></div>}
      {file&&<p>{file.name} <button type="button" className="hrms-text-button" onClick={()=>choose(null)}><X size={16}/>Remove</button></p>}
      {fileError&&<p className="hrms-error" role="alert">{fileError}</p>}
      <div className="hrms-form-actions"><button type="submit" className="btn btn-primary">{action.busy?'Submitting…':'Submit for HR approval'}</button></div>
    </fieldset><Notice state={action}/>
    {completed&&<button type="button" className="btn btn-secondary" onClick={()=>{setForm({from_date:'',to_date:'',reason:'',remarks:''});setFile(null);setCompleted(false);setRequestId(crypto.randomUUID());action.clear();}}>New request</button>}
  </form></Panel>;
}

export function MedicalLeaveRequests({ hr, onReviewed }) {
  const list=useResource('/medical-leave');
  const [selected,setSelected]=useState(null);
  const [linkExisting,setLinkExisting]=useState(false);
  const overlaps=useResource(selected?.status==='Pending'?'/medical-leave/'+selected.id+'/overlaps':null);
  const existing=overlaps.data?.length===1?overlaps.data[0]:null;
  const [identity,setIdentity]=useState(false);
  const [type,setType]=useState('CL');const [management,setManagement]=useState(false);
  const linkable=existing&&!existing.already_linked&&existing.approved_management&&existing.approved_hr&&existing.leave_type===type&&existing.from_date<=selected.from_date&&existing.to_date>=selected.to_date;
  const events=useResource(selected?'/medical-leave/'+selected.id+'/events':null);
  const action=useAction();
  async function review(decision){
    if(action.busy)return;
    if(!window.confirm(decision==='Approved'?(linkExisting?'Approve and link to the existing leave without deducting additional days?':'Approve this request and record leave?'):'Reject this medical leave request?'))return;
    if(await action.run(()=>api('/medical-leave/'+selected.id+'/review',{method:'POST',body:{decision,leave_type:type,approved_management:management,identity_confirmed:identity,existing_leave_id:linkExisting&&linkable?existing.id:undefined}}),'Request '+decision.toLowerCase()+'.')){list.reload();events.reload();setSelected(null);onReviewed?.();}
  }
  return <Panel title={hr?'Medical leave requests and logs':'My medical leave requests'}>
    <Notice state={list}/><Notice state={action}/>
    {list.data&&<Table columns={['Employee','Department','Role','From','To','Days','Reason','Remarks','Status','Action']} entries={list.data.map(r=>[r.id,r.full_name,r.department,r.designation,formatDate(r.from_date),formatDate(r.to_date),r.days,r.reason,r.remarks||'—',<Badge>{r.status}</Badge>,<button type="button" className="hrms-text-button" onClick={()=>{setSelected(r);setLinkExisting(false);setManagement(false);setIdentity(false);action.clear();}}>View request</button>])} empty="No medical leave requests yet."/>}
    {selected&&<section><h3>{selected.full_name} — {selected.status}</h3>
      {Boolean(selected.has_report)&&<MedicalReport id={selected.id}/>}
      {hr&&selected.status==='Pending'&&<>{!selected.identity_verified&&<><p className="hrms-muted">Submitted without login. Confirm this request directly with the employee.</p><label className="hrms-check"><input type="checkbox" checked={identity} onChange={e=>setIdentity(e.target.checked)}/>Request confirmed with employee</label></>}<Field label="Charge approved leave to" options={[["PL","Paid Leave"],["CL","Casual Leave"]]} value={type} onChange={e=>{setType(e.target.value);setLinkExisting(false);}}/><label className="hrms-check"><input type="checkbox" checked={management} onChange={e=>setManagement(e.target.checked)}/>Approved by Management</label>
        <Notice state={overlaps}/>
        {overlaps.data?.length>0&&<div className="hrms-panel" aria-label="Existing leave records">
          <h4>Existing leave for these dates</h4>
          <p>Requested dates: {formatDate(selected.from_date)} to {formatDate(selected.to_date)}. Avoid recording the same days twice.</p>
          <Table columns={['Record','From','To','Leave type','Approval']} entries={overlaps.data.map(r=>[r.id,'#'+r.id,formatDate(r.from_date),formatDate(r.to_date),r.leave_type==='PL'?'Paid Leave':'Casual Leave',r.approved_management&&r.approved_hr?'Approved':'Pending approval'])}/>
          {linkable?<label className="hrms-check"><input type="checkbox" checked={linkExisting} onChange={e=>setLinkExisting(e.target.checked)}/>Link this request to the existing approved leave. Do not deduct days again.</label>:<p>The existing leave must cover all requested dates, have the same leave type, be fully approved and not already linked to another request. Correct conflicting records before approval.</p>}
          <Link to="/leave?tab=records">Review Leave Records</Link>
        </div>}
        <div className="hrms-form-actions"><button type="button" className="btn btn-primary" disabled={action.busy||overlaps.loading||Boolean(overlaps.error)||(overlaps.data?.length>0&&!(linkable&&linkExisting))||!management||(!selected.identity_verified&&!identity)} onClick={()=>review('Approved')}>Approve leave</button><button type="button" className="btn btn-secondary" disabled={action.busy} onClick={()=>review('Rejected')}>Reject request</button></div></>}
      <Notice state={events}/>{events.data&&<Table columns={['Event','By','Date']} entries={events.data.map((v,i)=>[i,v.event,v.actor||'Public submission',formatDate(v.occurred_at)])}/>}
      <button type="button" className="btn btn-secondary" onClick={()=>setSelected(null)}>Close request</button>
    </section>}
  </Panel>;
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
    <header className="medical-leave-intro"><h1>Medical Leave Request</h1>
    <p>No login required. Submit a medical report for HR review. Submission does not mean leave is approved.</p></header>
    <Panel title="Find employee"><form className="medical-employee-search" onSubmit={search}><Field label="Employee full name" required maxLength={160} placeholder="Enter full name as recorded in Employee Master" value={name} onChange={e=>{setName(e.target.value);setEmployee(null);setMatches(null);lookup.clear();}}/><button type="submit" className="btn btn-primary" disabled={lookup.busy}>{lookup.busy?'Finding employee?':'Find employee'}</button></form><Notice state={lookup}/>
      {matches?.length===0&&<p role="status">No matching employee found. Check the full name or contact HR.</p>}
      {matches?.length>1&&<Field label="Select your employee record" required value={employee?.id||''} options={[['','Select department and role'],...matches.map(e=>[e.id,e.full_name+' ? '+e.department+' ? '+e.designation])]} onChange={e=>{setEmployee(matches.find(p=>String(p.id)===e.target.value)||null);setRevision(v=>v+1);}}/>}
    </Panel>
    {employee&&<MedicalLeaveForm key={employee.id+'-'+revision} employee={employee}/>}
  </main>;
}
