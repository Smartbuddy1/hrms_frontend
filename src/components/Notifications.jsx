import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import './Notifications.css';

const NotificationsContext=createContext(null);
function Toast({ item, dismiss }) {
  useEffect(()=>{const timer=setTimeout(()=>dismiss(item.id),3000);return ()=>clearTimeout(timer);},[item.id,dismiss]);
  const Icon=item.type==='error'?AlertCircle:item.type==='success'?CheckCircle2:Info;
  return <div className={'hrms-toast '+item.type} role={item.type==='error'?'alert':'status'}>
    <Icon size={21} aria-hidden="true"/>
    <div className="hrms-toast-message">{item.message}{item.retry&&<button type="button" onClick={()=>{dismiss(item.id);item.retry();}}>Retry</button>}</div>
    <button type="button" className="hrms-toast-close" aria-label="Dismiss notification" onClick={()=>dismiss(item.id)}><X size={17}/></button>
  </div>;
}
export function NotificationsProvider({ children }) {
  const [items,setItems]=useState([]);
  const sequence=useRef(0);
  const dismiss=useCallback(id=>setItems(current=>current.filter(item=>item.id!==id)),[]);
  const notify=useCallback((message,type='info',retry)=>{
    if(!message)return;
    const id=++sequence.current;
    setItems(current=>current.some(item=>item.message===message&&item.type===type)?current:[...current.slice(-3),{id,message,type,retry}]);
  },[]);
  return <NotificationsContext.Provider value={notify}>{children}{createPortal(
    <div className="hrms-toast-stack" aria-label="Notifications">{items.map(item=><Toast key={item.id} item={item} dismiss={dismiss}/>)}</div>,document.body
  )}</NotificationsContext.Provider>;
}
export const useNotify=()=>useContext(NotificationsContext);
