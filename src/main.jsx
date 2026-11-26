import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './hrms.css';
import App from './App.jsx';
import { NotificationsProvider } from './components/Notifications';
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <NotificationsProvider><App /></NotificationsProvider>
  </React.StrictMode>,
);
