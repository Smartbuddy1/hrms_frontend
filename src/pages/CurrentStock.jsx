import React, { useState } from 'react';
import { Search, ArrowUpDown, AlertTriangle, CheckCircle, AlertCircle } from 'lucide-react';

// Mock Data
const currentStockData = [];

const CurrentStock = () => {
  const [searchTerm, setSearchTerm] = useState('');

  // Determine status based on quantity
  const getStatus = (current, min) => {
    if (current === 0) return { label: 'OUT OF STOCK', color: '#ef4444', bg: '#fee2e2', icon: AlertTriangle };
    if (current <= min) return { label: 'LOW STOCK', color: '#f59e0b', bg: '#fef3c7', icon: AlertCircle };
    return { label: 'IN STOCK', color: '#10b981', bg: '#dcfce7', icon: CheckCircle };
  };

  const filteredData = currentStockData.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    item.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{ padding: '2rem', fontFamily: 'var(--font-sans)', backgroundColor: '#ffffff', minHeight: '100%' }}>
      
      {/* Header Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#0f172a', margin: 0 }}>Current Stock</h1>
          <p style={{ color: '#64748b', marginTop: '0.25rem' }}>Real-time inventory levels and alerts</p>
        </div>
        
        <div style={{ display: 'flex', gap: '1rem' }}>
          <div style={{ position: 'relative' }}>
            <Search size={18} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            <input 
              type="text" 
              placeholder="Search items or code..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                padding: '0.5rem 1rem 0.5rem 2.5rem',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                outline: 'none',
                width: '250px'
              }}
            />
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div style={{
        backgroundColor: '#ffffff',
        border: 'none',
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
              <th style={{ color: '#475569', padding: '1rem', fontWeight: 'bold', fontSize: '0.85rem', letterSpacing: '0.5px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>ITEM CODE <ArrowUpDown size={14} /></div>
              </th>
              <th style={{ color: '#475569', padding: '1rem', fontWeight: 'bold', fontSize: '0.85rem', letterSpacing: '0.5px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>ITEM NAME <ArrowUpDown size={14} /></div>
              </th>
              <th style={{ color: '#475569', padding: '1rem', fontWeight: 'bold', fontSize: '0.85rem', letterSpacing: '0.5px' }}>
                CATEGORY
              </th>
              <th style={{ color: '#475569', padding: '1rem', fontWeight: 'bold', fontSize: '0.85rem', letterSpacing: '0.5px' }}>
                MIN STOCK
              </th>
              <th style={{ color: '#475569', padding: '1rem', fontWeight: 'bold', fontSize: '0.85rem', letterSpacing: '0.5px' }}>
                CURRENT QTY
              </th>
              <th style={{ color: '#475569', padding: '1rem', fontWeight: 'bold', fontSize: '0.85rem', letterSpacing: '0.5px', textAlign: 'right' }}>
                STATUS
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map((item) => {
              const status = getStatus(item.currentQty, item.minStock);
              const StatusIcon = status.icon;
              
              return (
                <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '1.25rem 1rem', color: '#0f172a', fontWeight: 'bold', fontSize: '0.95rem' }}>
                    {item.code}
                  </td>
                  <td style={{ padding: '1.25rem 1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ 
                        width: '36px', height: '36px', borderRadius: '50%', 
                        backgroundColor: '#e2e8f0', color: '#334155',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 'bold', fontSize: '0.9rem'
                      }}>
                        {item.name.charAt(0)}
                      </div>
                      <span style={{ color: '#334155', fontWeight: '600', fontSize: '0.95rem' }}>
                        {item.name}
                      </span>
                    </div>
                  </td>
                  <td style={{ padding: '1.25rem 1rem', color: '#475569', fontSize: '0.9rem', fontWeight: 'bold' }}>
                    {item.category.toUpperCase()}
                  </td>
                  <td style={{ padding: '1.25rem 1rem', color: '#64748b', fontWeight: '600', fontSize: '0.95rem' }}>
                    {item.minStock}
                  </td>
                  <td style={{ padding: '1.25rem 1rem', color: '#0f172a', fontWeight: 'bold', fontSize: '1.1rem' }}>
                    {item.currentQty}
                  </td>
                  <td style={{ padding: '1.25rem 1rem', textAlign: 'right' }}>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      backgroundColor: status.bg,
                      color: status.color,
                      padding: '0.4rem 0.8rem',
                      borderRadius: '20px',
                      fontWeight: 'bold',
                      fontSize: '0.85rem'
                    }}>
                      <StatusIcon size={16} />
                      {status.label}
                    </span>
                  </td>
                </tr>
              )
            })}
            
            {filteredData.length === 0 && (
              <tr>
                <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
                  No items found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
};

export default CurrentStock;
