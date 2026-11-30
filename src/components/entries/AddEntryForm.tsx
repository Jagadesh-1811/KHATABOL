'use client';

import { useState } from 'react';
import { addEntry } from '@/lib/firestore/entries';
import { addParty, getPartyByName } from '@/lib/firestore/parties';
import { EntryKind } from '@/lib/types';

interface AddEntryFormProps {
  uid: string;
  defaultKind: 'credit_given' | 'borrowed' | 'expense';
  onClose: () => void;
}

export default function AddEntryForm({ uid, defaultKind, onClose }: AddEntryFormProps) {
  const [kind, setKind] = useState<EntryKind>(defaultKind);
  const [partyName, setPartyName] = useState('');
  const [amount, setAmount] = useState('');
  const [item, setItem] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isExpense = kind === 'expense';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) {
      setError('Amount daalein');
      return;
    }
    if (!isExpense && !partyName.trim()) {
      setError('Naam daalein');
      return;
    }

    setLoading(true);
    setError('');

    try {
      let partyId: string | undefined;
      if (!isExpense && partyName.trim()) {
        const existing = await getPartyByName(uid, partyName.trim());
        partyId = existing?.id;
        if (!partyId) {
          partyId = await addParty(uid, {
            name: partyName.trim(),
            type: kind === 'credit_given' ? 'customer' : 'supplier',
          });
        }
      }

      await addEntry(uid, {
        partyId,
        partyName: partyName.trim() || undefined,
        kind,
        category: isExpense ? (item || 'Kharcha') : 'udhaar',
        amount: Number(amount),
        item: item.trim() || undefined,
        entryDate: new Date().toISOString(),
        dueDate: dueDate || undefined,
        recurrence: 'none',
      });

      onClose();
    } catch (err: unknown) {
      setError('Save nahi ho paya');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-[#e8dfd3]">
        <h3 className="font-num font-bold text-sm text-[#1c1c18]">Naya Hisaab</h3>
        <button
          type="button"
          onClick={onClose}
          className="w-7 h-7 rounded-full bg-[#f0eee8] text-[#8c7d70] hover:text-[#1c1c18] font-bold text-sm flex items-center justify-center"
        >
          ×
        </button>
      </div>

      {/* Pill Type Selector */}
      <div className="grid grid-cols-3 gap-2 bg-[#f0eee8] p-1 rounded-2xl">
        {[
          { id: 'credit_given', label: 'Udhaar Diya' },
          { id: 'borrowed', label: 'Udhaar Liya' },
          { id: 'expense', label: 'Kharcha' },
        ].map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setKind(id as EntryKind)}
            className={`py-2 rounded-xl text-xs font-bold transition ${
              kind === id ? 'bg-white text-[#1c1c18] shadow-xs' : 'text-[#8c7d70]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Name Input */}
      {!isExpense && (
        <div>
          <input
            value={partyName}
            onChange={(e) => setPartyName(e.target.value)}
            placeholder="Grahak ya Dukaan ka naam..."
            className="w-full bg-white border border-[#e8dfd3] rounded-2xl px-3.5 py-3 text-xs text-[#1c1c18] placeholder-[#8c7d70] outline-none"
          />
        </div>
      )}

      {/* Amount Input */}
      <div>
        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-num font-bold text-lg text-[#8c7d70]">₹</span>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            className="w-full bg-white border border-[#e8dfd3] font-num font-bold text-2xl text-[#1c1c18] rounded-2xl pl-9 pr-3.5 py-2.5 outline-none tracking-tight"
          />
        </div>
      </div>

      {/* Details (Item/Item Note) */}
      <div>
        <input
          value={item}
          onChange={(e) => setItem(e.target.value)}
          placeholder={isExpense ? "Chai patti, doodh, cylinder..." : "Item (e.g. 4 chai, bun maska)"}
          className="w-full bg-white border border-[#e8dfd3] rounded-2xl px-3.5 py-2.5 text-xs text-[#1c1c18] placeholder-[#8c7d70] outline-none"
        />
      </div>

      {/* Due Date */}
      {!isExpense && (
        <div>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full bg-white border border-[#e8dfd3] rounded-2xl px-3.5 py-2 text-xs text-[#8c7d70] outline-none"
          />
        </div>
      )}

      {error && <p className="text-xs text-[#ba1a1a] font-medium">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-[#b84a28] hover:bg-[#973312] text-white font-bold py-3.5 rounded-2xl text-xs active:scale-98 transition shadow-sm"
      >
        {loading ? 'Saving...' : 'Save Karein'}
      </button>
    </form>
  );
}
