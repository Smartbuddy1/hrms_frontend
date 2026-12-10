import React, { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { api } from '../api/hrms';
import { Field, Heading, Notice, Panel, Primary, Table, useAction, useResource } from '../components/Hrms';

export default function Settings() {
  const settings = useResource('/settings/organization');
  const departments = settings.data?.departments || [];
  const designations = settings.data?.designations || [];
  const [departmentName, setDepartmentName] = useState('');
  const [designationName, setDesignationName] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [editingDesignation, setEditingDesignation] = useState(null);
  const departmentAction = useAction();
  const designationAction = useAction();
  const maintenanceAction = useAction();
  const departmentById = new Map(departments.map(item => [String(item.id), item.name]));
  const departmentRows = departments.map(item => [item.id, item.name, <div className="hrms-inline">
    <button type="button" className="hrms-icon" title="Edit department" aria-label={'Edit department ' + item.name} onClick={() => {
      setEditingDepartment(item); setDepartmentName(item.name); departmentAction.clear();
    }}><Pencil size={19} /></button>
    <button type="button" className="hrms-icon hrms-danger" title="Delete department" aria-label={'Delete department ' + item.name}
      onClick={() => removeDepartment(item)}><Trash2 size={19} /></button>
  </div>]);
  const designationRows = designations.map(item => [item.id, departmentById.get(String(item.department_id)) || 'Department unavailable', item.name, <div className="hrms-inline">
    <button type="button" className="hrms-icon" title="Edit designation" aria-label={'Edit designation ' + item.name} onClick={() => {
      setEditingDesignation(item); setDepartmentId(String(item.department_id)); setDesignationName(item.name); designationAction.clear();
    }}><Pencil size={19} /></button>
    <button type="button" className="hrms-icon hrms-danger" title="Delete designation" aria-label={'Delete designation ' + item.name}
      onClick={() => removeDesignation(item)}><Trash2 size={19} /></button>
  </div>]);

  async function removeDepartment(item) {
    const attached = designations.filter(entry => String(entry.department_id) === String(item.id)).length;
    const detail = attached ? ` This will also delete ${attached} designation option(s) under it.` : '';
    if (!window.confirm(`Delete department "${item.name}"?${detail} Existing employee and candidate records will remain.`)) return;
    if (await maintenanceAction.run(() => api('/settings/organization/departments/' + item.id, { method: 'DELETE' }), 'Department deleted.')) {
      if (String(departmentId) === String(item.id)) { setDepartmentId(''); setEditingDesignation(null); setDesignationName(''); }
      if (editingDepartment?.id === item.id) { setEditingDepartment(null); setDepartmentName(''); }
      settings.reload();
    }
  }

  async function removeDesignation(item) {
    if (!window.confirm(`Delete designation "${item.name}"? Existing employee and candidate records will remain.`)) return;
    if (await maintenanceAction.run(() => api('/settings/organization/designations/' + item.id, { method: 'DELETE' }), 'Designation deleted.')) {
      if (editingDesignation?.id === item.id) { setEditingDesignation(null); setDesignationName(''); }
      settings.reload();
    }
  }

  async function addDepartment(event) {
    event.preventDefault();
    const name = departmentName.trim();
    if (!name) return;
    const saved = await departmentAction.run(() => api(editingDepartment
      ? '/settings/organization/departments/' + editingDepartment.id
      : '/settings/organization/departments', { method: editingDepartment ? 'PATCH' : 'POST', body: { name } }),
    editingDepartment ? 'Department updated.' : 'Department created.');
    if (saved) {
      setDepartmentName('');
      setEditingDepartment(null);
      setDepartmentId(String(saved.id));
      settings.reload();
    }
  }

  async function addDesignation(event) {
    event.preventDefault();
    const name = designationName.trim();
    if (!departmentId || !name) return;
    const saved = await designationAction.run(() => api(editingDesignation
      ? '/settings/organization/designations/' + editingDesignation.id
      : '/settings/organization/designations', {
      method: editingDesignation ? 'PATCH' : 'POST', body: { department_id: Number(departmentId), name },
    }), editingDesignation ? 'Designation updated.' : 'Designation added to the selected department.');
    if (saved) {
      setDesignationName('');
      setEditingDesignation(null);
      settings.reload();
    }
  }

  return <>
    <Heading title="Settings" />
    <Panel title="Departments and designations">
      <p className="hrms-muted">Create departments first, then add each designation under its department. These choices appear in Employee Master.</p>
      <div className="hrms-settings-forms">
        <form className="hrms-settings-form" onSubmit={addDepartment}>
          <h3>{editingDepartment ? 'Edit department' : 'Add department'}</h3>
          <Field label="Department name" placeholder="e.g. Engineering" maxLength={120} required value={departmentName} onChange={event => setDepartmentName(event.target.value)} />
          <div className="hrms-inline"><Primary busy={departmentAction.busy}>{editingDepartment ? 'Save department' : 'Add department'}</Primary>
            {editingDepartment && <button type="button" className="btn btn-secondary" onClick={() => { setEditingDepartment(null); setDepartmentName(''); departmentAction.clear(); }}>Cancel edit</button>}</div>
          <Notice state={departmentAction} />
        </form>
        <form className="hrms-settings-form" onSubmit={addDesignation}>
          <h3>{editingDesignation ? 'Edit designation' : 'Add designation'}</h3>
          <Field label="Department" options={[[ '', 'Select a department', true ], ...departments.map(item => [String(item.id), item.name])]} required
            value={departmentId} onChange={event => setDepartmentId(event.target.value)} />
          <Field label="Designation name" placeholder="e.g. Software Engineer" maxLength={120} required value={designationName} onChange={event => setDesignationName(event.target.value)} />
          <div className="hrms-inline"><Primary busy={designationAction.busy} disabled={!departmentId}>{editingDesignation ? 'Save designation' : 'Add designation'}</Primary>
            {editingDesignation && <button type="button" className="btn btn-secondary" onClick={() => { setEditingDesignation(null); setDesignationName(''); designationAction.clear(); }}>Cancel edit</button>}</div>
          <Notice state={designationAction} />
        </form>
      </div>
    </Panel>
    <Panel title="Organization structure">
      <Notice state={settings} />
      <Notice state={maintenanceAction} />
      {settings.data && <>
        <h3>Departments</h3>
        <Table columns={['Department', 'Actions']} entries={departmentRows} empty="No departments yet. Add a department above." />
        <h3 className="hrms-form-section">Designations</h3>
        <Table columns={['Department', 'Position / designation', 'Actions']} entries={designationRows} empty="No designations yet. Add a designation above." />
      </>}
    </Panel>
  </>;
}
