// Fictional management accounts, April 2026. All amounts are whole USD.
// Illustrative allocation of the supplied $33,000 April collections.
export const invoices = [8500,7200,6400,7800,5600,4900,4300,3300].map((amount,i)=>({
  id:"INV-"+(101+i),amount,open:i===1||i===3
}));
const contractorPaid=5700;
const contractorBill=7200;
export const costs = [
  ["Payroll","حقوق",18000],
  ["Contractors","پیمانکاران",contractorBill],
  ["Office rent","اجاره دفتر",3000],
  ["Marketing","بازاریابی",2400],
  ["Software","نرم‌افزار",1200],
  ["Utilities","خدمات",600],
] as const;
const opening=18400, bank=26500, prior=6000;
const revenue=invoices.reduce((n,r)=>n+r.amount,0);
const collected=invoices.reduce((n,r)=>r.open?n:n+r.amount,0);
const receipts=prior+collected;
const expenses=costs.reduce((n,r)=>n+r[2],0);
const payable=contractorBill-contractorPaid;
const payments=expenses-payable;
const closing=opening+receipts-payments;
export const books={opening,bank,prior,revenue,collected,receipts,expenses,payable,payments,closing,
  contractorBill,contractorPaid,profit:revenue-expenses,receivable:prior+revenue-receipts,difference:closing-bank};
export const lanes=[revenue,receipts,expenses,payments];
export const usd=(n:number)=>"$"+n.toLocaleString("en-US");
