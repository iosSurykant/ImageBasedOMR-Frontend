export const purchaseHistoryData = [
  { date: '12 Oct 2025', id: '#24985132889498', package: 'Free', credits: 30, price: '₹ 0', method: 'NA' },
  { date: '13 Oct 2024', id: '#9798324116060160', package: 'Pro', credits: 500, price: '₹ 100', method: 'UPI' },
  { date: '14 Oct 2023', id: '#76491312005560', package: 'Free', credits: 30, price: '₹ 0', method: 'NA' },
];


export const INITIAL_COMPARE_TOGGLES = {
  monthlyCreditLimit: { label: 'Monthly Credit Limit', value: '0', unit: 'Credits' },
  scanning: [
    { id: 'barcode', label: 'Bar Code Reading', value: false },
    { id: 'printable_text', label: 'Printable Text Reading', value: false },
  ],
  export: [
    { id: 'data_final', label: 'Data Finalization', value: false },
    { id: 'scanned_find', label: 'Scanned Find', value: false },
    { id: 'csv_export', label: 'CSV Export', value: false },
    { id: 'result_gen', label: 'Result Generation', value: false },
    { id: 'result_print', label: 'Result Printable', value: false },
  ],
  support: [
    { id: 'priority_sup', label: 'Priority Support', value: false },
    { id: 'live_chat', label: 'Live Chat & Email', value: false },
  ],
};