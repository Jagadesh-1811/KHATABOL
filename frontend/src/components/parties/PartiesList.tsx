'use client';

import { useState } from 'react';
import { Party } from '@/lib/types';
import { addParty } from '@/lib/firestore/parties';
import { formatINR } from '@/lib/utils/dates';

interface PartiesListProps {
  uid: string;
  parties: Party[];
}

export default function PartiesList({ uid, parties }: PartiesListProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [type, setType] = useState<'customer' | 'supplier'>('customer');
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = parties.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.phone || '').includes(search)
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    await addParty(uid, { name: name.trim(), phone: phone.trim() || undefined, type });
    setName('');
    setPhone('');
    setLoading(false);
    setShowAdd(false);
  };

  return (
    <div className="space-y-3">
      {/* Search & Add Bar */}
      <div className="flex gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Naam dhundein..."
          className="flex-1 bg-white border border-[#e8dfd3] rounded-2xl px-3.5 py-2 text-xs text-[#1c1c18] placeholder-[#8c7d70] outline-none"
        />
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="bg-[#b84a28] text-white font-bold px-3.5 py-2 rounded-2xl text-xs active:scale-95 transition"
        >
          + Add
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="bg-white border border-[#e8dfd3] rounded-2xl p-3.5 space-y-2.5 shadow-xs">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Naam (e.g. Ramesh Bhai)"
            className="w-full bg-[#fcf9f3] border border-[#e8dfd3] rounded-xl px-3 py-2 text-xs text-[#1c1c18] outline-none"
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            placeholder="Mobile (optional)"
            className="w-full bg-[#fcf9f3] border border-[#e8dfd3] rounded-xl px-3 py-2 text-xs text-[#1c1c18] outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'customer', label: 'Grahak' },
              { id: 'supplier', label: 'Supplier' },
            ].map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setType(id as any)}
                className={`py-1.5 rounded-lg text-xs font-semibold border ${
                  type === id ? 'bg-[#ffdbd1] border-[#b84a28] text-[#973312]' : 'border-[#e8dfd3] text-[#8c7d70]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={loading || !name.trim()}
            className="w-full bg-[#b84a28] text-white font-bold py-2 rounded-xl text-xs"
          >
            {loading ? 'Adding...' : 'Save'}
          </button>
        </form>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#e8dfd3] rounded-2xl p-6 text-center text-[#8c7d70] text-xs">
          Koi record nahi mila
        </div>
      ) : (
        <div className="space-y-1.5">
          {filtered.map((party) => (
            <div
              key={party.id}
              className="bg-white border border-[#e8dfd3] rounded-2xl p-3 flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#f0eee8] text-[#1c1c18] font-num font-bold text-xs flex items-center justify-center">
                  {party.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h4 className="font-semibold text-xs text-[#1c1c18]">{party.name}</h4>
                  <p className="text-[10px] text-[#8c7d70]">
                    {party.type === 'customer' ? 'Grahak' : 'Supplier'}
                    {party.phone ? ` • ${party.phone}` : ''}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span
                  className={`font-num font-bold text-xs ${
                    party.balance > 0 ? 'text-[#2c694d]' : party.balance < 0 ? 'text-[#943330]' : 'text-[#8c7d70]'
                  }`}
                >
                  {party.balance === 0 ? 'Clear' : formatINR(Math.abs(party.balance))}
                </span>
                {party.balance !== 0 && (
                  <p className="text-[9px] text-[#8c7d70]">
                    {party.balance > 0 ? 'Lena' : 'Dena'}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
