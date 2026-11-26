import React, { useState } from 'react';
import { Plus, Search, Calendar, Hash, Tag, Layers, ArrowUpDown, Send } from 'lucide-react';

// Mock Master Data for Auto-fill
const itemMasterData = {};

// Initial Mock Stock Out Data
const initialStockOut = [];

const StockOut = () => {
  const [stockEntries, setStockEntries] = useState(initialStockOut);

  // Form State
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newItemCode, setNewItemCode] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [newQuantity, setNewQuantity] = useState('');

  // Auto-fill logic when Item Code changes
  const handleItemCodeChange = (e) => {
    const code = e.target.value.toUpperCase();
    setNewItemCode(code);

    // Auto-populate item name if code exists in master data
    if (itemMasterData[code]) {
      setNewItemName(itemMasterData[code]);
    } else {
      setNewItemName('');
    }
  };

  const handleDispatchStock = () => {
    if (!newDate || !newItemCode || !newItemName || !newQuantity) {
      alert("Please fill all fields. Ensure Item Code is valid.");
      return;
    }

    const newEntry = {
      id: Date.now(),
      date: newDate,
      itemCode: newItemCode,
      itemName: newItemName,
      quantity: parseInt(newQuantity, 10)
    };

    setStockEntries([newEntry, ...stockEntries]);

    // Reset form fields
    setNewItemCode('');
    setNewItemName('');
    setNewQuantity('');
  };

  return (
    <div style={{ padding: '2rem', fontFamily: 'var(--font-sans)', backgroundColor: '#ffffff', minHeight: '100%' }}>

      {/* Header Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#0f172a', margin: 0 }}>Stock Out (Dispatch)</h1>
          <p style={{ color: '#64748b', marginTop: '0.25rem' }}>Record outgoing inventory and dispatches</p>
        </div>
      </div>

      {/* Data Entry Form Row */}
      <div style={{
        backgroundColor: '#f8fafc',
        padding: '1.5rem',
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        marginBottom: '2rem',
        display: 'flex',
        gap: '1rem',
        alignItems: 'flex-end',
        flexWrap: 'wrap'
      }}>
        <div style={{ flex: '1', minWidth: '150px' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', color: '#475569', marginBottom: '0.5rem' }}>Date</label>
          <div style={{ display: 'flex', alignItems: 'center', backgroundColor: 'white', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0 0.5rem' }}>
            <Calendar size={18} color="#64748b" />
            <input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              style={{ border: 'none', outline: 'none', padding: '0.65rem', width: '100%', fontSize: '0.95rem' }}
            />
          </div>
        </div>

        <div style={{ flex: '1', minWidth: '150px' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', color: '#475569', marginBottom: '0.5rem' }}>Item Code</label>
          <div style={{ display: 'flex', alignItems: 'center', backgroundColor: 'white', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0 0.5rem' }}>
            <Hash size={18} color="#64748b" />
            <input
              type="text"
              placeholder="e.g. E-001"
              value={newItemCode}
              onChange={handleItemCodeChange}
              style={{ border: 'none', outline: 'none', padding: '0.65rem', width: '100%', fontSize: '0.95rem' }}
            />
          </div>
        </div>

        <div style={{ flex: '2', minWidth: '200px' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', color: '#475569', marginBottom: '0.5rem' }}>Item Name (Auto)</label>
          <div style={{ display: 'flex', alignItems: 'center', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0 0.5rem' }}>
            <Tag size={18} color="#94a3b8" />
            <input
              type="text"
              placeholder="Auto-populated"
              value={newItemName}
              readOnly
              style={{ border: 'none', outline: 'none', padding: '0.65rem', width: '100%', fontSize: '0.95rem', backgroundColor: 'transparent', color: '#475569', fontWeight: '600' }}
            />
          </div>
        </div>

        <div style={{ flex: '1', minWidth: '150px' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', color: '#475569', marginBottom: '0.5rem' }}>Quantity Dispatched</label>
          <div style={{ display: 'flex', alignItems: 'center', backgroundColor: 'white', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0 0.5rem' }}>
            <Layers size={18} color="#64748b" />
            <input
              type="number"
              placeholder="Qty"
              value={newQuantity}
              onChange={(e) => setNewQuantity(e.target.value)}
              style={{ border: 'none', outline: 'none', padding: '0.65rem', width: '100%', fontSize: '0.95rem' }}
            />
          </div>
        </div>

        <button
          onClick={handleDispatchStock}
          style={{
            backgroundColor: '#ef4444', // Red for Dispatch/Out
            color: 'white',
            border: 'none',
            padding: '0.75rem 1.5rem',
            borderRadius: '8px',
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            cursor: 'pointer',
            height: '42px'
          }}
        >
          <Send size={18} />
          Stock Out
        </button>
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
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>DATE <ArrowUpDown size={14} /></div>
              </th>
              <th style={{ color: '#475569', padding: '1rem', fontWeight: 'bold', fontSize: '0.85rem', letterSpacing: '0.5px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>ITEM CODE <ArrowUpDown size={14} /></div>
              </th>
              <th style={{ color: '#475569', padding: '1rem', fontWeight: 'bold', fontSize: '0.85rem', letterSpacing: '0.5px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>ITEM NAME (AUTO) <ArrowUpDown size={14} /></div>
              </th>
              <th style={{ color: '#475569', padding: '1rem', fontWeight: 'bold', fontSize: '0.85rem', letterSpacing: '0.5px', textAlign: 'right' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'flex-end' }}>QUANTITY DISPATCHED <ArrowUpDown size={14} /></div>
              </th>
            </tr>
          </thead>
          <tbody>
            {stockEntries.map((entry) => (
              <tr key={entry.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '1.25rem 1rem', color: '#64748b', fontSize: '0.95rem' }}>{entry.date}</td>
                <td style={{ padding: '1.25rem 1rem', color: '#0f172a', fontWeight: 'bold', fontSize: '0.95rem' }}>{entry.itemCode}</td>
                <td style={{ padding: '1.25rem 1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{
                      width: '32px', height: '32px', borderRadius: '50%',
                      backgroundColor: '#e2e8f0', color: '#334155',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 'bold', fontSize: '0.8rem'
                    }}>{entry.itemName.charAt(0)}</div>
                    <span style={{ color: '#334155', fontWeight: '600', fontSize: '0.95rem' }}>{entry.itemName}</span>
                  </div>
                </td>
                <td style={{ padding: '1.25rem 1rem', textAlign: 'right' }}>
                  <span style={{
                    backgroundColor: '#fee2e2', color: '#b91c1c',
                    padding: '0.35rem 0.75rem', borderRadius: '20px',
                    fontWeight: 'bold', fontSize: '0.9rem'
                  }}>
                    - {entry.quantity}
                  </span>
                </td>
              </tr>
            ))}
            {stockEntries.length === 0 && (
              <tr>
                <td colSpan="4" style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
                  No stock out entries yet. Dispatch items using the form above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
};

export default StockOut;
