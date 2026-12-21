import { AskRiva } from "./AskRiva";
import { useI18n } from "@/lib/i18n";
import { books as b, costs, invoices, lanes, usd } from "./northstar";
import s from "./IntelligenceStory.module.css";

type Row = [string,number,string?];
function Lines({rows,plot=false,allocate=false}:{rows:Row[];plot?:boolean;allocate?:boolean}){
  return <dl>{rows.map(([name,value,sign])=>
    <div key={name} data-line="">
      <dt>{name}{allocate&&<span data-allocation="">{invoices.find(r=>r.id===name)?.open?"○":"✓"}</span>}</dt><dd dir="ltr">{sign}{usd(value)}</dd>
      {plot && <i style={{width:value/b.expenses*100+"%"}}/>}
    </div>)}</dl>;
}

export function IntelligenceStory(){
  const fa=useI18n().dir==="rtl";
  const l=(en:string,ir:string)=>fa?ir:en;
  const titles=[
    l("April’s records","اسناد آوریل"),
    l("Group the records","دسته‌بندی اسناد"),
    l("Match each payment","تطبیق پرداخت‌ها"),
    l("Separate profit from cash","تفکیک سود و وجه نقد"),
    l("Check the bank balance","بررسی مانده بانک"),
    l("Monthly summary","خلاصه ماهانه"),
    l("Operating expenses","هزینه‌های عملیاتی"),
    l("Cash and open balances","وجه نقد و مانده‌ها"),
    l("Executive note","یادداشت مدیریت"),
    l("Ask RIVA","از ریوا بپرسید"),
  ];
  const revenue=l("Revenue","درآمد"),expenses=l("Total expenses","کل هزینه‌ها");
  const profit=l("Operating profit","سود عملیاتی"),opening=l("Opening cash","وجه نقد اول دوره");
  const closing=l("Closing cash","وجه نقد پایان دوره"),ar=l("Accounts receivable","حساب‌های دریافتنی");
  const ap=l("Accounts payable","حساب‌های پرداختنی"),receipts=l("Customer receipts","دریافتی مشتریان");
  const paid=l("Expense payments","پرداخت هزینه‌ها"),sales=l("Sales invoices","فاکتورهای فروش");
  const bank=l("Bank statement","صورت‌حساب بانک");
  const costsRows:Row[]=costs.map(([en,ir,n])=>[l(en,ir),n]);
  const sourceCosts:Row[]=costsRows.map(([name,value],i)=>[
    [l("Payroll · PAY-04","حقوق · PAY-04"),l("Contractor · C-04","پیمانکار · C-04")][i]??name,value
  ]);
  const cash:Row[]=[[opening,b.opening],[receipts,b.receipts,"+"],[paid,b.payments,"−"],[closing,b.closing],
    [l("Bank difference","مغایرت بانک"),b.difference]];
  const inputs:[string,string,Row[],number][]=[
    [sales,"INV",invoices.map(r=>[r.id,r.amount]),b.revenue],
    [receipts,"RCPT-04",[[l("Prior invoices","مطالبات قبل"),b.prior],[l("April invoices","فروش آوریل"),b.collected]],b.receipts],
    [l("Bills & payroll","قبوض و حقوق"),"EXP-04",sourceCosts,b.expenses],
    [bank,"BANK-04",cash.slice(0,3),b.bank],
  ];
  const matches=[
    [invoices[0]!.id,invoices[0]!.amount,l("Receipt","دریافت"),invoices[0]!.amount],
    [l("6 paid invoices","۶ فاکتور تسویه"),b.collected,l("April receipts","وصول آوریل"),b.collected],
    [l("Prior + April","قبل و آوریل"),b.receipts,l("Bank deposits","واریز بانک"),b.receipts],
    [l("Contractor · C-04","پیمانکار · C-04"),b.contractorBill,l("Bank payment","پرداخت بانک"),b.contractorPaid],
  ] as const;
  const note=l(
    `Northstar Studio generated ${usd(b.revenue)} in revenue during April 2026 and recognized ${usd(b.expenses)} in operating expenses, resulting in ${usd(b.profit)} in operating profit. Cash increased from ${usd(b.opening)} to ${usd(b.closing)}, with the closing balance fully reconciled against the supplied bank records. Outstanding receivables total ${usd(b.receivable)}, while contractor payables stand at ${usd(b.payable)}.`,
    "در آوریل ۲۰۲۶ درآمد نورث‌استار ۴۸٬۰۰۰ دلار و هزینه‌های عملیاتی ۳۲٬۴۰۰ دلار بود. سود عملیاتی به ۱۵٬۶۰۰ دلار رسید. وجه نقد از ۱۸٬۴۰۰ به ۲۶٬۵۰۰ دلار افزایش یافت و با مانده بانک مطابقت داشت. مطالبات مشتریان ۱۵٬۰۰۰ دلار و بدهی به پیمانکاران ۱٬۵۰۰ دلار است.");
  const balances=<div className={s.balances}>
    <p>{ar}<bdi dir="ltr">{usd(b.receivable)}</bdi></p>
    <code dir="ltr">{usd(b.prior)} + {usd(b.revenue)} − {usd(b.receipts)}</code>
    <small>INV-102 + INV-104</small>
    <p>{ap}<bdi dir="ltr">{usd(b.payable)}</bdi></p>
    <code dir="ltr">{usd(b.contractorBill)} − {usd(b.contractorPaid)}</code>
    <small>{l("Unpaid contractor balance","مانده بدهی پیمانکار")}</small>
  </div>;
  return <section id="riva-ai" aria-label="RIVA AI · Northstar Studio" className={s.track}>
    <div className={s.stage}>
      <canvas data-core="" aria-hidden className={s.world}/>
      <div className={s.title}>
        <strong>Northstar Studio</strong>
        <span>{l("Fictional example · April 2026 · Accrual · USD","مثال فرضی · آوریل ۲۰۲۶ · تعهدی · دلار")}</span>
      </div>
      {titles.map((title,i)=><div className={s.copy} key={i} data-copy="">
        <small>RIVA AI　/　{String(i+1).padStart(2,"0")}　</small>
        {i===9 ? <>
          <h2 className={s.askTitle}><span>{l("Your business has answers.","کسب‌وکار شما پاسخ دارد.")}{" "}<br/>{title}{fa?"": "."}</span></h2>
          <div className={s.askLead}>{l("Go beyond reports. Ask questions. Understand every number.","فراتر از گزارش‌ها بروید. بپرسید و هر عدد را درک کنید.")}</div>
        </> : <h2><span>{title}</span></h2>}
      </div>)}
      <div className={s.bundle} data-bundle="">
        {inputs.map(([name,id,rows,total],i)=><article key={id} data-slip="">
          <header><span>{name}</span><code>{id} · 04/26</code></header>
          <Lines rows={rows} allocate={i===0}/>
          <footer><span>{i===3?closing:l("Total","جمع")}</span><bdi dir="ltr">{usd(total)}</bdi></footer>
        </article>)}
      </div>
      <div className={s.key} data-key="">{l("✓ Paid　○ Open　·　Sample allocation","✓ وصول‌شده　○ باز　·　نمونه تخصیص")}</div>
      <div className={s.matches} data-sheet="">
        <h3>{l("Sample payment allocation","نمونه تخصیص پرداخت‌ها")}</h3>
        {matches.map(([from,n,to,m],i)=><div key={from} data-pair="">
          <div>{from}<bdi dir="ltr">{usd(n)}</bdi></div>
          <i/><div>{to}<bdi dir="ltr">{usd(m)}</bdi></div>
          {i===0&&<small>{l("One of six paid April invoices","یکی از شش فاکتور تسویه‌شده")}</small>}
          {i===2&&<small dir="ltr">{usd(b.prior)} + {usd(b.collected)} = {usd(b.receipts)}</small>}
          {i===3&&<small>{l("Still payable","مانده پرداختنی")}　{usd(b.payable)}</small>}
        </div>)}
        <p>{l("Still due","مانده دریافتنی")}　<bdi>INV-102 + INV-104 = {usd(b.receivable)}</bdi></p>
      </div>
      <div className={s.labels} data-chart="">
        {[sales,receipts,expenses,paid].map((name,i)=><div key={name} data-lane="">{name}　<bdi dir="ltr">{usd(lanes[i]!)}</bdi></div>)}
        <div className={s.equations}>
          <p>{l("Expenses paid","هزینه‌های پرداخت‌شده")} <bdi dir="ltr">{usd(b.expenses)} − {usd(b.payable)} = {usd(b.payments)}</bdi></p>
          <p>{profit} <bdi dir="ltr">{usd(b.revenue)} − {usd(b.expenses)} = {usd(b.profit)}</bdi></p>
          <p>{l("Cash increase","افزایش نقدی")} <bdi dir="ltr">{usd(b.receipts)} − {usd(b.payments)} = {usd(b.closing-b.opening)}</bdi></p>
        </div>
      </div>
      <div className={s.review} data-sheet="">
        <h3>{l("Cash reconciliation","تطبیق بانک")}</h3>
        <Lines rows={[...cash.slice(0,4),[bank,b.bank],cash[4]!]}/>
        <p>{l("Calculated cash matches the bank statement.","مانده محاسبه‌شده با صورت‌حساب بانکی مطابقت دارد.")}</p>
      </div>
      <article className={s.report} data-report="">
        <header><b>Northstar Studio</b><span>{l("Sample accounting summary","خلاصه حسابداری نمونه")}</span></header>
        <small>{l("April 2026　/　Accrual basis　/　USD","آوریل ۲۰۲۶　/　تعهدی　/　دلار")}</small>
        {[
          <Lines key="summary" rows={[[revenue,b.revenue],[expenses,b.expenses],[profit,b.profit],[opening,b.opening],[closing,b.closing],[ar,b.receivable],[ap,b.payable]]}/>,
          <div key="expenses"><Lines plot rows={costsRows}/><footer>{expenses}<bdi dir="ltr">{usd(b.expenses)}</bdi></footer>
            <small>{l("C-04 · Contractors","C-04 · پیمانکاران")}　<bdi dir="ltr">{usd(b.contractorPaid)} + {usd(b.payable)} = {usd(b.contractorBill)}</bdi></small>
            <small>{l("Paid + outstanding","پرداخت‌شده + پرداختنی")}</small>
          </div>,
          <div key="cash"><Lines rows={cash}/>{balances}</div>,
          <div key="note"><p className={s.note}>{note}</p><small>{l("Illustrative management summary only.","صرفاً نمونه گزارش مدیریتی")}</small></div>
        ].map((content,i)=><div data-page="" key={i}><h3>{titles[i+5]}<code>0{i+1} / 04</code></h3>{content}</div>)}
      </article>
      <AskRiva fa={fa}/>
      <div className={s.transfers} aria-hidden data-transfers=""/>
      <div className={s.rule} aria-hidden><i data-progress=""/></div>
    </div>
  </section>;
}
