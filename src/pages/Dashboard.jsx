import React, { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, CalendarDays, ClipboardList, Clock3, Folder, GraduationCap, HardHat, UserPlus, Users } from 'lucide-react';
import { Badge, daysLabel, formatDate, Heading, Notice, Panel, Table, useResource } from '../components/Hrms';
import { hrRole, useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const hr = hrRole(user);
  const dashboard = useResource('/dashboard');
  return (
    <>
      <header className="hrms-dashboard-heading">
        <h1>Welcome to <span>Dashboard</span></h1>
        <p className="hrms-muted">Hello {hr ? 'HR' : user.name}, here is your {hr ? 'system' : 'personal'} overview.</p>
      </header>
      <Notice state={dashboard} />
      {hr && dashboard.data?.birthdays?.length > 0 && <BirthdayReminder
        key={user.id + '/' + dashboard.data.today + '/' + dashboard.data.birthdays.map(person => person.id).join(',')}
        userId={user.id} date={dashboard.data.today} people={dashboard.data.birthdays} />}
      {dashboard.data && (hr ? <HRDashboard data={dashboard.data} /> : <EmployeeDashboard data={dashboard.data} />)}
    </>
  );
}

function BirthdayReminder({ userId, date, people }) {
  const dialog = useRef(null);
  const storageKey = 'hrms:birthday-reminder:' + userId;
  const notice = date + '/' + people.map(person => person.id).join(',');
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(storageKey) === notice; } catch { return false; }
  });
  useEffect(() => {
    if (dismissed) return;
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, [dismissed]);

  function dismiss() {
    try { localStorage.setItem(storageKey, notice); } catch { /* Dismiss for this visit when storage is unavailable. */ }
    setDismissed(true);
  }
  if (dismissed) return null;
  return <dialog ref={dialog} className="hrms-dialog hrms-birthday-dialog" aria-labelledby="birthday-title"
    onCancel={event => { event.preventDefault(); dismiss(); }}>
    <header className="hrms-birthday-banner">
      <span className="hrms-birthday-cake" aria-hidden="true">🎂</span>
      <h2 id="birthday-title">Happy Birthday!</h2>
    </header>
    <div className="hrms-birthday-content">
      <time dateTime={date}>{formatDate(date)}</time>
      <ul aria-label="Today's birthdays">{people.map(person => <li key={person.id}>{person.full_name}</li>)}</ul>
      <p>Best wishes from everyone at Aarya Innovtech.</p>
      <button type="button" className="btn btn-secondary" onClick={dismiss}>Close</button>
    </div>
  </dialog>;
}

export function LocalDashboard() {
  return (
    <>
      <Heading title="HR Dashboard" />
      <p className="hrms-muted">Preview of the dashboard. Sign in to the backend-connected app to view and manage HR records.</p>
      <HRDashboard data={{ counts: {}, recent: [] }} preview />
    </>
  );
}

function Stats({ cards, preview }) {
  return <div className="stats-grid hrms-stats">{cards.map(([label, value, detail, color, Icon, href]) => {
    const linked = href && !preview;
    const Card = linked ? Link : 'article';
    const props = linked ? { to: href } : { 'aria-label': label };
    return (
      <Card className="stat-card hrms-stat" key={label} {...props}>
        <div className="stat-info"><p>{label}</p><h3>{value ?? '—'}</h3>
          <small className={'hrms-stat-badge hrms-stat-badge-' + color}>{detail}</small>
        </div>
        <span className={'stat-icon bg-' + color}><Icon size={34} aria-hidden="true" /></span>
      </Card>
    );
  })}</div>;
}

function QuickActions({ actions }) {
  const sectionId = useId();
  return (
    <section className="hrms-quick-actions" aria-labelledby={sectionId}>
      <h2 id={sectionId}>Quick Actions</h2>
      <div className="hrms-action-grid">
        {actions.map(({ title, description, href, color, icon: Icon }, index) => {
          const titleId = sectionId + '-title-' + index;
          const descriptionId = sectionId + '-description-' + index;
          return (
            <Link key={href} to={href} className="hrms-quick-link" aria-labelledby={titleId} aria-describedby={descriptionId}>
              <span className={'hrms-quick-icon bg-' + color} aria-hidden="true"><Icon size={34} /></span>
              <span className="hrms-quick-copy">
                <strong id={titleId}>{title}</strong>
                <span id={descriptionId}>{description}</span>
              </span>
              <ArrowRight className="hrms-quick-arrow" size={27} aria-hidden="true" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function HRDashboard({ data, preview = false }) {
  const { counts, recent } = data;
  const links = {
    Recruitment: id => '/recruitment/' + id,
    Onboarding: id => '/onboarding?employee=' + id,
    'Employee Master': (id, type) => '/employees/' + id + (type === 'Worker' ? '?section=worker' : type === 'Intern' ? '?section=intern' : ''),
    'Leave Management': () => '/leave',
    'Outdoor Duty': () => '/od',
  };
  return (
    <>
      <Stats preview={preview} cards={[
        ['Total Employees', counts.employees, 'Employee profiles', 'blue', Users, '/employees'],
        ['Total Workers', counts.workers, 'Worker profiles', 'emerald', HardHat, '/employees?section=worker'],
        ['Total Interns', counts.interns, 'Intern profiles', 'violet', GraduationCap, '/employees?section=intern'],
        ['Interviews', counts.interviews, 'This week', 'orange', ClipboardList, '/recruitment'],
        ['Pending Documents', counts.pending, 'To collect', 'violet', Folder, '/onboarding'],
        ['Outdoor Duty', counts.on_site, 'On site today', 'emerald', Briefcase, '/od'],
        ['Pending Leave Requests', counts.pending_leave_requests, 'Awaiting HR review', 'orange', Clock3, '/leave?tab=management'],
      ]} />
      {!preview && <QuickActions actions={[
        { title: 'Add Employee', description: 'Create a new employee profile', href: '/employees/new', color: 'emerald', icon: UserPlus },
        { title: 'Record Leave', description: 'Enter casual or paid leave', href: '/leave', color: 'blue', icon: CalendarDays },
        { title: 'Record Outdoor Duty', description: 'Log an employee site visit', href: '/od', color: 'orange', icon: Briefcase },
      ]} />}
      {data.pendingRequests?.length > 0 && (
        <Panel title="Pending leave requests" actions={<Link to="/leave?tab=management">Review requests</Link>}>
          <Table paginate columns={['Employee', 'Leave dates', 'Category', 'Reason']}
            entries={data.pendingRequests.map(request => [
              request.id, request.full_name, formatDate(request.from_date) + ' to ' + formatDate(request.to_date),
              request.category, <span style={{ overflowWrap: 'anywhere' }}>{request.reason}</span>,
            ])} />
        </Panel>
      )}
      <Panel title="Recent HR activity">
        <Table columns={['Date', 'Employee or candidate', 'Module', 'Activity']}
          empty={preview ? 'Recent activity is available after sign-in.' : undefined}
          entries={recent.map((record, index) => [index, formatDate(record.activity_at), record.full_name, record.module,
            <Link to={links[record.module](record.subject_id, record.record_type)}>{record.activity}</Link>])} />
      </Panel>
    </>
  );
}

function EmployeeDashboard({ data }) {
  return (
    <>
      <Stats cards={[
        ['Casual Leave', data.balance.CL, 'Days available', 'blue', CalendarDays],
        ['Paid Leave', data.balance.PL, 'Days available', 'orange', CalendarDays],
        ['Outdoor Duty', data.od_days, 'Days this month', 'violet', Briefcase],
        ['My Documents', data.documents, 'Available letters', 'emerald', Folder],
      ]} />
      <QuickActions actions={[
        { title: 'View leave balance', description: 'Check your remaining leave', href: '/leave', color: 'emerald', icon: CalendarDays },
        { title: 'View duty history', description: 'Review your outdoor duty entries', href: '/od', color: 'blue', icon: Briefcase },
        { title: 'Open my documents', description: 'Access your HR letters', href: '/documents', color: 'orange', icon: Folder },
      ]} />
      <Panel title="My recent records">
        <Table columns={['Date', 'Record', 'Duration', 'Status']}
          entries={data.recent.map(record => {
            const leave = Boolean(record.leave_type);
            const approved = Boolean(record.approved_management && (!leave || record.approved_hr));
            const name = leave ? (record.leave_type === 'CL' ? 'Casual leave' : 'Paid leave') : 'Site visit · ' + record.site;
            return [(leave ? 'leave' : 'od') + record.id, formatDate(record.from_date),
              <Link to={leave ? '/leave' : '/od'}>{name}</Link>, daysLabel(record.days),
              <Badge tone={approved ? 'good' : 'warning'}>{approved ? 'Approved' : 'Not approved'}</Badge>];
          })} />
      </Panel>
    </>
  );
}
