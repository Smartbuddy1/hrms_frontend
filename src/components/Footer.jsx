import React from 'react';

import { CalendarDays, ExternalLink, PhoneCall, ShieldCheck, Users } from 'lucide-react';
import logo from '../assets/logo.png';

export default function Footer() {
  return (
    <footer className="hrms-footer" role="contentinfo" aria-label="Aarya HRMS footer">
      <div className="hrms-footer-brand">
        <img src={logo} alt="Aarya Innovtech Pvt. Ltd." width={393} height={230} />
        <div>
          <p className="hrms-footer-title">Aarya <span>HRMS</span></p>
          <p>Human Resource Management System</p>
        </div>
      </div>

      <ul className="hrms-footer-features">
        <li className="hrms-footer-chip records"><Users size={16} aria-hidden="true" /> Employee &amp; Recruitment Records</li>
        <li className="hrms-footer-chip access"><ShieldCheck size={16} aria-hidden="true" /> Role-Based Access</li>
        <li className="hrms-footer-chip attendance"><CalendarDays size={16} aria-hidden="true" /> Leave &amp; Outdoor Duty</li>
        <li><a className="hrms-footer-chip support" href="tel:+919359604384"><PhoneCall size={16} aria-hidden="true" /> Support: 9359604384</a></li>
      </ul>

      <div className="hrms-footer-bottom">
        <p>© {new Date().getFullYear()} <strong>Aarya HRMS</strong>. All rights reserved.</p>
        <a href="https://aaryainnovtech.com/" target="_blank" rel="noreferrer">Aarya Innovtech Pvt. Ltd. <ExternalLink size={14} aria-hidden="true" /></a>
      </div>
    </footer>
  );
}
