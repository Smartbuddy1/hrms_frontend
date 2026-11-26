import React, { useState } from 'react';
import { Plus, Search, ArrowUpDown, Edit, Trash2, X } from 'lucide-react';

// Mock Data
const mockItems = [];

const ItemMaster = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div style={{ padding: '2rem', fontFamily: 'var(--font-sans)', backgroundColor: '#ffffff', minHeight: '100%' }}>
      
      {/* Header Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#0f172a', margin: 0 }}>Item Master</h1>
          <p style={{ color: '#64748b', marginTop: '0.25rem' }}>Manage all items and their minimum stock levels</p>
        </div>
        
        <div style={{ display: 'flex', gap: '1rem' }}>
          <div style={{ position: 'relative' }}>
            <Search size={18} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            <input 
              type="text" 
              placeholder="Search items..." 
              style={{
                padding: '0.5rem 1rem 0.5rem 2.5rem',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                outline: 'none',
                width: '250px'
              }}
            />
          </div>
          <button type="button" className="btn btn-primary btn-add" onClick={() => setIsModalOpen(true)}>
            <Plus size={18} aria-hidden="true" />
            Add Item
          </button>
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
              <th style={{ color: '#475569', padding: '1rem', fontWeight: 'bold', fontSize: '0.85rem', letterSpacing: '0.5px' }}>ID</th>
              <th style={{ color: '#475569', padding: '1rem', fontWeight: 'bold', fontSize: '0.85rem', letterSpacing: '0.5px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>ITEM CODE <ArrowUpDown size={14} /></div>
              </th>
              <th style={{ color: '#475569', padding: '1rem', fontWeight: 'bold', fontSize: '0.85rem', letterSpacing: '0.5px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>ITEM NAME <ArrowUpDown size={14} /></div>
              </th>
              <th style={{ color: '#475569', padding: '1rem', fontWeight: 'bold', fontSize: '0.85rem', letterSpacing: '0.5px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>CATEGORY <ArrowUpDown size={14} /></div>
              </th>
              <th style={{ color: '#475569', padding: '1rem', fontWeight: 'bold', fontSize: '0.85rem', letterSpacing: '0.5px' }}>MIN STOCK</th>
              <th style={{ color: '#475569', padding: '1rem', fontWeight: 'bold', fontSize: '0.85rem', letterSpacing: '0.5px', textAlign: 'right' }}>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {mockItems.map((item, index) => (
              <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '1.25rem 1rem', color: '#64748b', fontSize: '0.95rem' }}>{index + 1}</td>
                <td style={{ padding: '1.25rem 1rem', color: '#64748b', fontSize: '0.95rem' }}>{item.code}</td>
                <td style={{ padding: '1.25rem 1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ 
                      width: '36px', height: '36px', borderRadius: '50%', 
                      backgroundColor: '#e2e8f0', color: '#334155',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 'bold', fontSize: '0.9rem'
                    }}>{item.name.charAt(0)}</div>
                    <span style={{ color: '#0f172a', fontWeight: 'bold', fontSize: '0.95rem' }}>{item.name}</span>
                  </div>
                </td>
                <td style={{ padding: '1.25rem 1rem', color: '#475569', fontSize: '0.9rem', fontWeight: 'bold' }}>{item.category.toUpperCase()}</td>
                <td style={{ padding: '1.25rem 1rem', color: '#0f172a', fontWeight: '600', fontSize: '0.95rem' }}>{item.minStock}</td>
                <td style={{ padding: '1.25rem 1rem', textAlign: 'right' }}>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                    <button style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '0.5rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569' }}><Edit size={16} /></button>
                    <button style={{ backgroundColor: '#ef4444', border: 'none', borderRadius: '6px', padding: '0.5rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff' }}><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {/* Pagination */}
        <div style={{ padding: '1.5rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b', fontSize: '0.875rem' }}>
          <span>Showing 1 to {mockItems.length} of {mockItems.length} entries</span>
          <div style={{ display: 'flex', gap: '0.25rem' }}>
            <button style={{ padding: '0.35rem 0.75rem', border: '1px solid #e2e8f0', borderRadius: '4px', backgroundColor: 'white', cursor: 'pointer', color: '#64748b' }}>Previous</button>
            <button style={{ padding: '0.35rem 0.75rem', border: '1px solid #3b82f6', borderRadius: '4px', backgroundColor: '#3b82f6', color: 'white', cursor: 'pointer' }}>1</button>
            <button style={{ padding: '0.35rem 0.75rem', border: '1px solid #e2e8f0', borderRadius: '4px', backgroundColor: 'white', cursor: 'pointer', color: '#64748b' }}>Next</button>
          </div>
        </div>
      </div>

      {/* Add Item Modal */}
      {isModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: '1rem'
        }}>
          <div style={{
            backgroundColor: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '500px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', overflow: 'hidden'
          }}>
            {/* Modal Header */}
            <div style={{ padding: '1.5rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#0f172a', margin: 0 }}>Add New Item</h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b', display: 'flex' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#475569', fontWeight: '600', fontSize: '0.875rem' }}>Item Name</label>
                <input 
                  type="text" 
                  placeholder="e.g. CWX-VALVE- 1 inch"
                  style={{
                    width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1',
                    outline: 'none', fontSize: '0.95rem', boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#475569', fontWeight: '600', fontSize: '0.875rem' }}>Select Category</label>
                <select style={{
                  width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1',
                  outline: 'none', fontSize: '0.95rem', boxSizing: 'border-box', backgroundColor: 'white'
                }}>
                  <option value="">-- Select a Category --</option>
                  <option value="Electrical">Electrical</option>
                  <option value="Hardware">Hardware</option>
                  <option value="Plumbing">Plumbing</option>
                  <option value="Tools">Tools</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#475569', fontWeight: '600', fontSize: '0.875rem' }}>Minimum Stock Alert Level</label>
                <input 
                  type="number" 
                  placeholder="e.g. 5"
                  style={{
                    width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1',
                    outline: 'none', fontSize: '0.95rem', boxSizing: 'border-box'
                  }}
                />
              </div>
              
            </div>

            {/* Modal Footer */}
            <div style={{ padding: '1.5rem', backgroundColor: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
              <button 
                onClick={() => setIsModalOpen(false)}
                style={{
                  padding: '0.6rem 1.5rem', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: 'white',
                  color: '#475569', fontWeight: '600', cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button 
                onClick={() => setIsModalOpen(false)}
                style={{
                  padding: '0.6rem 1.5rem', borderRadius: '8px', border: 'none', backgroundColor: '#3b82f6',
                  color: 'white', fontWeight: '600', cursor: 'pointer'
                }}
              >
                Save Item
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ItemMaster;
