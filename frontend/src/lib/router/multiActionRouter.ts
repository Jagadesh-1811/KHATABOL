// Supplier message builder for Phase 2 router

export interface SupplierMessageParams {
  supplierName: string;
  items: { name: string; quantity: number; unit?: string }[];
  vendorName?: string;
  note?: string;
}

export function buildSupplierMessage(params: SupplierMessageParams): string {
  const { supplierName, items, vendorName, note } = params;
  const greeting = vendorName ? `Namaste, main ${vendorName} bol raha hoon.` : 'Namaste.';
  const itemLines = items.map((i) => `- ${i.name}: ${i.quantity}${i.unit ? ' ' + i.unit : ''}`).join('\n');
  const noteLine = note ? `\nNote: ${note}` : '';
  return `${greeting}\n${supplierName} ji, please bhej dijiye:\n${itemLines}${noteLine}\nShukriya 🙏`;
}

// Multi-action router: takes a parsed voice command with multiple actions
// and returns a summary of what will be done for the vendor to confirm
export function summarizeMultiAction(actions: { intent: string; party?: string; amount?: number; item?: string }[]): string {
  return actions.map((a, i) => {
    const prefix = `${i + 1}.`;
    switch (a.intent) {
      case 'add_credit_given':
        return `${prefix} ${a.party} ko ₹${a.amount} udhaar (${a.item || 'entry'})`;
      case 'add_borrowed':
        return `${prefix} ${a.party} se ₹${a.amount} udhaar liya`;
      case 'send_payment_link':
        return `${prefix} ${a.party} ko payment link (₹${a.amount || '?'})`;
      case 'supplier_message':
        return `${prefix} ${a.party} ko order message`;
      default:
        return `${prefix} ${a.intent}`;
    }
  }).join('\n');
}
