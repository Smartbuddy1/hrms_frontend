import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Upload, FileSearch, X, Download, Eye, Plus, Pencil, Trash2 } from 'lucide-react';
import { api } from '../api/hrms';
import { Badge, Field, Heading, Notice, Panel, Table, useAction, useResource, formatDate } from '../components/Hrms';
import './ResumeMatching.css';
import ResumeCriteria from './ResumeCriteria';
import CriteriaDialog from '../components/CriteriaDialog';

const stages = [ ['queued','Resume uploaded'], ['extracting','Extracting resume information'], ['identifying','Identifying skills'],
  ['comparing','Comparing job requirements'], ['calculating','Calculating matching score'] ];
const complete = stage => ['completed','failed'].includes(stage);
const percent = value => value == null ? '—' : Number(value).toFixed(1) + '%';

function createRequestId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let index = 0; index < bytes.length; index++) bytes[index] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20);
}

function Evidence({ items, empty = 'Unknown — not identified in the resume.' }) {
  return items?.length ? <ul>{items.map((value,index)=><li key={index}>{value}</li>)}</ul> : <p className="hrms-muted">{empty}</p>;
}

export default function ResumeMatching() {
  const positions = useResource('/resume-matching/positions');
  const history = useResource('/resume-matching/results');
  const [params,setParams] = useSearchParams();
  const resultId = params.get('result');
  const [name,setName] = useState('');
  const [position,setPosition] = useState('');
  const [file,setFile] = useState(null);
  const [fileError,setFileError] = useState('');
  const [requestId,setRequestId] = useState(createRequestId);
  const [dragging,setDragging] = useState(false);
  const [result,setResult] = useState(null);
  const [resultError,setResultError] = useState('');
  const [revision,setRevision] = useState(0);
  const input = useRef(null);
  const submit = useAction();
  const review = useAction();
  const documents = useAction();
  const [configure,setConfigure] = useState(false);
  const [criteriaMessage,setCriteriaMessage] = useState('');
  const [editingPosition,setEditingPosition] = useState('');
  const [newPosition,setNewPosition] = useState('');
  const positionAction = useAction();
  async function addPosition(event) {
    event.preventDefault();
    if(positionAction.busy)return;
    const saved=await positionAction.run(()=>api('/resume-matching/positions',{method:'POST',body:{designation:newPosition.trim()}}),'Position added. Configure its criteria to enable analysis.');
    if(saved){setNewPosition('');positions.reload();setEditingPosition(saved.designation);setConfigure(true);}
  }
  async function deletePosition(item) {
    if(!window.confirm('Delete '+item.designation+' from positions? Existing analysis reports will be kept.'))return;
    if(await positionAction.run(()=>api('/resume-matching/positions/'+item.id,{method:'DELETE'}),'Position deleted.')){
      positions.reload();if(position===item.id)setPosition('');setConfigure(false);
    }
  }
  const criteria = positions.data?.find(item=>item.id===position)?.criteria;

  useEffect(()=>{
    if(!resultId) { setResult(null); setResultError(''); return; }
    let stopped=false, timer;
    const controller=new AbortController();
    setResult(null); setResultError(''); review.clear(); documents.clear();
    const poll=async()=>{
      try{
        const data=await api('/resume-matching/results/'+resultId,{signal:controller.signal});
        if(stopped)return;
        setResult(data); setResultError('');
        if(!complete(data.stage))timer=setTimeout(poll,2000);
        else history.reload();
      }catch(error){ if(!stopped)setResultError(error.message); }
    };
    poll();
    return ()=>{stopped=true;controller.abort();clearTimeout(timer);};
  },[resultId,revision]);

  function chooseFile(selected) {
    setRequestId(createRequestId()); submit.clear();
    const error=!selected?'':! /\.(pdf|docx)$/i.test(selected.name)?'Choose a PDF or DOCX file.':
      selected.size===0?'The resume is empty.':selected.size>8*1024*1024?'Resume must be no larger than 8 MiB.':'';
    setFileError(error);setFile(error?null:selected);
  }
  async function analyze(event){
    event.preventDefault();
    if(submit.busy||!file||fileError||!name.trim()||!position)return;
    const body=new FormData();body.set('candidate_name',name.trim());body.set('position_id',position);body.set('request_id',requestId);body.set('resume',file);
    const saved=await submit.run(()=>api('/resume-matching/analyze',{method:'POST',body}));
    if(saved){setParams({result:saved.id});setRevision(value=>value+1);history.reload();}
  }
  async function status(value){
    if(await review.run(()=>api('/resume-matching/'+resultId+'/status',{method:'PATCH',body:{status:value}}),'HR decision saved.')){
      setResult(current=>({...current,review_status:value}));history.reload();
    }
  }
  async function openResume(download){
    // Open on the click event, then navigate after an authorized short-lived link is issued.
    const tab=window.open('about:blank','_blank');if(tab)tab.opener=null;
    const link=await documents.run(()=>api('/resume-matching/results/'+resultId+'/resume'+(download?'?download=1':'')));
    if(link){ if(tab)tab.location.replace(link.url);else {
      await documents.run(()=>{throw new Error('Allow pop-ups for this app, then try again.');});
    }}else tab?.close();
  }
  const analysis=result?.analysis;
  const step=stages.findIndex(([stage])=>stage===result?.stage);
  return <div className="resume-matching">
    <Heading title="Resume Matching"><button type="button" className="btn btn-primary" disabled={!positions.data} onClick={()=>{setConfigure(true);setCriteriaMessage('');}}>Configure Criteria</button></Heading>
    <p className="hrms-muted">Analyze candidate resumes against existing job positions using AI.</p>
    <Notice state={{success:criteriaMessage}}/>
    {configure&&<CriteriaDialog onClose={()=>{setConfigure(false);setEditingPosition('');}}>
    {positions.data&&<ResumeCriteria key={editingPosition} positions={positions.data} initialPosition={editingPosition||positions.data?.find(p=>p.id===position)?.designation} onClose={()=>{setConfigure(false);setEditingPosition('');}} onSaved={saved=>{
      positions.reload();setPosition(saved.id);setRequestId(createRequestId());setConfigure(false);setCriteriaMessage('Criteria saved for '+saved.designation+'.');
    }}/>}
    {configure&&<div className="rm-positions"><Panel title="Positions">
      <form onSubmit={addPosition}><div className="rm-position-entry"><Field label="New position" required maxLength={160} placeholder="e.g. Java Developer" value={newPosition} onChange={e=>setNewPosition(e.target.value)}/><button type="submit" className="btn btn-primary" disabled={positionAction.busy}><Plus size={18}/>Add Position</button></div></form>
      <Notice state={positionAction}/><Notice state={positions}/>
      {positions.data&&<Table paginate columns={['Position','Criteria','Actions']} entries={positions.data.map(item=>[item.id,item.designation,<span className={'rm-position-status '+(item.configured?'ready':'pending')}>{item.configured?'Configured':'Not configured'}</span>,<div className="rm-position-actions"><button type="button" className="hrms-text-button" aria-label={'Edit position: '+item.designation} onClick={()=>{setEditingPosition(item.designation);setConfigure(true);}}><Pencil size={19}/></button><button type="button" className="hrms-text-button" aria-label={'Delete position: '+item.designation} disabled={positionAction.busy} onClick={()=>deletePosition(item)}><Trash2 size={19}/></button></div>])} empty="No positions yet. Add a position above."/>}
    </Panel></div>}
    </CriteriaDialog>}
    <Panel title="Candidate information">
      <Notice state={positions}/>
      {positions.data && !positions.data.some(p=>p.configured) && <p className="rm-warning">No position has approved matching criteria yet. Configure the existing position's job description and requirements before analyzing.</p>}
      <form onSubmit={analyze}>
        <fieldset className="hrms-fieldset" disabled={submit.busy}>
          <div className="form-grid hrms-grid">
            <Field label="Candidate name" placeholder="Enter candidate's full name" required maxLength={160} value={name} onChange={e=>{setName(e.target.value);setRequestId(createRequestId());}}/>
            <Field label="Existing position" required value={position} disabled={!positions.data}
              options={[['', 'Select existing position'], ...(positions.data || []).map((p, i) =>
                [p.id || 'unconfigured-' + i, p.designation + (p.configured ? '' : ' - Criteria not configured'), !p.configured])]}
              onChange={event => { setPosition(event.target.value); setRequestId(createRequestId()); }} />
          </div>
          {criteria && <details className="rm-criteria"><summary>View configured position criteria</summary><p>{criteria.job_description}</p><p>Required skills: {criteria.required_skills.join(', ')||'Not Configured'}</p><p>Experience: {criteria.experience_years==null?'Not Configured':criteria.experience_years+' years'}</p><p>Education (any one): {criteria.education_requirements.join(', ')||'Not Configured'}</p></details>}
          <div className={'rm-dropzone'+(dragging?' dragging':'')} onBlur={event => {
            if (!file && !event.currentTarget.contains(event.relatedTarget)) setFileError(current => current || 'Choose a resume.');
          }} onDragOver={e=>{e.preventDefault();if(!submit.busy)setDragging(true);}}
            onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);if(submit.busy)return;if(e.dataTransfer.files.length!==1){setFileError('Upload one resume at a time.');return;}chooseFile(e.dataTransfer.files[0]);}}>
            <Upload size={28} aria-hidden="true"/><p>Drag and drop one resume here <span className="hrms-required-star" aria-label="Required">*</span></p>
            <button type="button" className="btn btn-secondary" onClick={()=>input.current?.click()}>Browse Files</button>
            <input ref={input} className="rm-file-input" aria-label="Upload resume" type="file" accept=".pdf,.docx" onChange={e=>{chooseFile(e.target.files[0]||null);e.target.value='';}}/>
            <small>Text-based PDF or DOCX · Maximum 8 MiB · Scanned PDFs require OCR, which is not configured.</small>
          </div>
          {file && <div className="rm-file"><span>{file.name} · {(file.size/1024).toFixed(1)} KiB</span><button type="button" className="hrms-text-button" onClick={()=>chooseFile(null)}><X size={17}/>Remove</button></div>}
          {fileError&&<p className="hrms-error" role="alert">{fileError}</p>}
          <div className="hrms-form-actions"><button className="btn btn-primary" type="submit" disabled={submit.busy||!file||!position||!name.trim()||Boolean(fileError)}><FileSearch size={18}/>{submit.busy?'Uploading resume…':'Analyze Resume'}</button></div>
        </fieldset><Notice state={submit}/>
      </form>
    </Panel>
    {resultId&&<Panel title="Analysis result">
      {resultError&&<Notice state={{error:resultError,reload:()=>setRevision(v=>v+1)}}/>}
      {!result&&!resultError&&<p role="status">Loading saved analysis…</p>}
      {result&&<>
        {!complete(result.stage)&&<div role="status" aria-live="polite"><p>{result.stage==='uploading'?'Saving resume to private storage…':'Analysis is processing. You can leave this page and return to Recent analyses.'}</p><ol className="rm-stages">{stages.map(([key,label],i)=><li key={key} className={i<step?'done':i===step?'current':''}>{label}{i<step?' — Done':i===step?' — In progress':''}</li>)}</ol></div>}
        {result.stage==='failed'&&<Notice state={{error:result.error_message||'Analysis failed.',...(result.storage_ready?{reload:async()=>{if(await review.run(()=>api('/resume-matching/results/'+resultId+'/retry',{method:'POST'})))setRevision(v=>v+1);}}:{})}}/>}
        {analysis&&<>
          <div className="rm-score-grid"><div className="rm-overall"><span>Overall match</span><strong>{percent(analysis.final_score)}</strong><small>{analysis.provisional?'Provisional — missing evidence':'Indicative alignment'}</small></div>
            {Object.entries(analysis.breakdown).map(([key,value])=><div className="rm-score" key={key}><span>{key==='semantic'?'Semantic similarity':key.charAt(0).toUpperCase()+key.slice(1)+' match'}</span><strong>{percent(value.score)}</strong><small>{value.status}</small></div>)}
          </div>
          <Table columns={['Component','Score','Configured weight','Effective weight','Contribution']} entries={Object.entries(analysis.breakdown).map(([key,value])=>[key,key,percent(value.score),percent(value.configured_weight*100),percent(value.effective_weight*100),value.contribution.toFixed(2)])}/>
        </>}
      </>}
    </Panel>}
    <Panel title="Recent analyses"><p className="hrms-muted">Latest 100 analyses. Scores support HR review; no automatic rejection.</p><Notice state={history}/>
      {history.data&&<Table paginate columns={['Candidate','Position','Match','Processing','HR decision','Created','Action']} entries={history.data.map(row=>[row.id,row.candidate_name,row.criteria_snapshot.designation,percent(row.analysis?.final_score),row.stage,row.review_status,formatDate(row.created_at),<button type="button" className="hrms-text-button" onClick={()=>{setParams({result:row.id});setRevision(v=>v+1);}}>View analysis</button>])} empty="No analyses yet."/>}
    </Panel>
  </div>;
}
