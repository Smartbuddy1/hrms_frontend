import React, { useState } from 'react';
import { api } from '../api/hrms';
import { Field, Notice, Panel, useAction } from '../components/Hrms';

export default function ResumeCriteria({ positions, initialPosition, onSaved, onClose }) {
  const [designation,setDesignation] = useState(initialPosition || '');
  const [selectedId,setSelectedId] = useState(positions.find(p=>p.designation===initialPosition)?.id || '');
  const initial = positions.find(p=>p.designation===initialPosition)?.criteria;
  const values = criteria => ({ job_description:criteria?.job_description || '', required_skills:criteria?.required_skills?.join(', ') || '', experience_years:criteria?.experience_years ?? '', education_requirements:criteria?.education_requirements?.join('\n') || '' });
  const [form,setForm] = useState(()=>values(initial));
  const save = useAction();
  const bind = key => ({value:form[key],onChange:e=>{setForm({...form,[key]:e.target.value});save.clear();}});
  async function submit(event) {
    event.preventDefault();
    if(save.busy)return;
    const result = await save.run(()=>api('/resume-matching/positions/criteria',{method:'PUT',body:{
      id:selectedId, designation, job_description:form.job_description.trim(),
      required_skills:form.required_skills.split(/[,\n]/).map(s=>s.trim()).filter(Boolean),
      experience_years:form.experience_years===''?null:Number(form.experience_years),
      education_requirements:form.education_requirements.split('\n').map(s=>s.trim()).filter(Boolean)
    }}));
    if(result)onSaved(result);
  }
  return <Panel title="Configure Criteria">
    <p className="hrms-muted">Enter HR-approved requirements for an existing position. Changes apply to new analyses; saved reports keep their original criteria.</p>
    <form onSubmit={submit}>
      <fieldset className="hrms-fieldset" disabled={save.busy}>
        <div className="form-grid hrms-grid">
          <Field label="Position to configure" required options={[[ '', 'Select existing position'],...positions.map(p=>[p.id,p.designation])]} value={selectedId}
            onChange={e=>{const item=positions.find(p=>p.id===e.target.value);setSelectedId(e.target.value);setDesignation(item?.designation||'');setForm(values(item?.criteria));save.clear();}}/>
          <Field label="Position name" required maxLength={160} value={designation} onChange={e=>setDesignation(e.target.value)} placeholder="Enter position name"/>
          <Field label="Minimum experience (years)" type="number" min="0" max="60" step="0.1" placeholder="Leave blank if not configured" {...bind('experience_years')}/>
          <Field label="Job Description" multiline required minLength={30} maxLength={20000} placeholder="Enter responsibilities and job requirements (at least 30 characters)" {...bind('job_description')}/>
          <Field label="Required Skills" multiline maxLength={10000} placeholder="Separate skills with commas, e.g. Java, Spring Boot, SQL" {...bind('required_skills')}/>
          <Field label="Education Requirements (any one)" multiline maxLength={3000} placeholder="Enter one accepted qualification per line; leave blank if not configured" {...bind('education_requirements')}/>
        </div>
        <p className="hrms-muted">Blank skills, experience or education criteria are marked Not Configured when scoring.</p>
        <div className="hrms-form-actions"><button className="btn btn-primary" type="submit">{save.busy?'Saving…':'Save Criteria'}</button><button className="btn btn-secondary" type="button" onClick={onClose}>Cancel</button></div>
      </fieldset>
      <Notice state={save}/>
    </form>
  </Panel>;
}
