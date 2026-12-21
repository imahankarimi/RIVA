import { useState } from "react";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { ArrowUpRight, MessagesSquare } from "lucide-react";
import { books as b, costs, invoices, usd } from "./northstar";
import s from "./AskRiva.module.css";

type Measure = [label:string, value:number, source:string];
type Example = {question:string; answer:string; measures:Measure[]};

// A local presentation of the fictional books, never a request to /api/chat.
export function AskRiva({fa}:{fa:boolean}){
  const [selected,setSelected]=useState(0);
  const l=(en:string,ir:string)=>fa?ir:en;
  const profit:Measure=[l("Operating profit","سود عملیاتی"),b.profit,l("Revenue − expenses","درآمد − هزینه‌ها")];
  const cash:Measure=[l("Closing cash","وجه نقد پایان ماه"),b.closing,"BANK-04"];
  const amounts:Measure[]=[
    [l("Accounts receivable","دریافتنی"),b.receivable,invoices.filter(i=>i.open).map(i=>i.id).join(" + ")],
    [l("Accounts payable","پرداختنی"),b.payable,"C-04"],
  ];
  const examples:Example[]=[
    {
      question:l("How healthy is my business right now?","وضعیت فعلی کسب‌وکارم چطور است؟"),
      answer:l(
        `Northstar Studio generated ${usd(b.profit)} in operating profit during April. Its closing cash balance is ${usd(b.closing)}, fully reconciled against the supplied bank records. Outstanding customer receivables total ${usd(b.receivable)}, while contractor payables stand at ${usd(b.payable)}.`,
        `سود عملیاتی نورث‌استار در آوریل ${usd(b.profit)} بود. مانده نقدی پایان ماه ${usd(b.closing)} است و با سوابق بانکی مطابقت دارد. مطالبات مشتریان ${usd(b.receivable)} و بدهی به پیمانکاران ${usd(b.payable)} است.`),
      measures:[profit,cash,...amounts]
    },{
      question:l("How did my business perform in April?","عملکرد کسب‌وکارم در آوریل چطور بود؟"),
      answer:l(
        `Northstar Studio earned ${usd(b.revenue)} in April and recognized ${usd(b.expenses)} in expenses. That left ${usd(b.profit)} in operating profit.`,
        `درآمد آوریل ${usd(b.revenue)} و هزینه‌ها ${usd(b.expenses)} بود. سود عملیاتی به ${usd(b.profit)} رسید.`),
      measures:[[l("Revenue","درآمد"),b.revenue,"INV-101 – 108"],[l("Expenses","هزینه‌ها"),b.expenses,"EXP-04"],profit]
    },{
      question:l("How much are we still owed?","چقدر از مشتریان طلب داریم؟"),
      answer:l(
        `Customers still owe ${usd(b.receivable)}. Northstar started April with ${usd(b.prior)} to collect, issued ${usd(b.revenue)} in invoices and received ${usd(b.receipts)} in payments.`,
        `مانده مطالبات ${usd(b.receivable)} است. به مانده اول دوره ${usd(b.prior)}، مبلغ ${usd(b.revenue)} فروش اضافه و ${usd(b.receipts)} وصول شد.`),
      measures:[[l("Opening balance","مانده اول دوره"),b.prior,"RCPT-04"],[l("Invoiced","فروش"),b.revenue,"INV-101 – 108"],[l("Collected","وصول‌شده"),b.receipts,"RCPT-04"],amounts[0]!]
    },{
      question:l("What contributed most to operating expenses?","بزرگ‌ترین هزینه عملیاتی چه بود؟"),
      answer:l(
        `Payroll was the largest expense at ${usd(costs[0][2])} out of ${usd(b.expenses)}. Contractors came next at ${usd(b.contractorBill)}, including ${usd(b.payable)} still unpaid.`,
        `از مجموع ${usd(b.expenses)} هزینه، حقوق با ${usd(costs[0][2])} بیشترین سهم را داشت. هزینه پیمانکاران ${usd(b.contractorBill)} بود که ${usd(b.payable)} آن هنوز پرداخت نشده است.`),
      measures:costs.slice(0,4).map(([en,ir,n],i)=>[l(en,ir),n,["PAY-04","C-04"][i]??"EXP-04"])
    }
  ];
  const current=examples[selected]!;
  const peak=Math.max(...current.measures.map(row=>row[1]));
  const response=current.answer.replace(/\$[\d,]+/g,amount=>`**\u2066${amount}\u2069**`);
  return <div data-chat="" className={s.ask}>
    <section className={s.conversation} aria-label="RIVA AI Assistant">
      <div className={s.heading}>
        <MessagesSquare size={18} aria-hidden/>
        <strong>{l("RIVA AI Assistant","دستیار هوش مصنوعی ریوا")}</strong>
        <span>{l("Sample chat · Apr 2026","گفت‌وگوی نمونه · آوریل ۲۰۲۶")}</span>
      </div>
      <div className={s.question} data-question="">
        <ChatMessage message={{id:"northstar-question",kind:"text",role:"user",text:current.question}}/>
      </div>
      <div className={s.reply} data-answer="">
        <div aria-live="polite" aria-atomic="true">
          <ChatMessage message={{id:"northstar-answer",kind:"text",role:"assistant",text:response}}/>
        </div>
        <div className={s.details}>
          <div className={s.graph} role="list" aria-label={l("April amounts in USD and supporting records","مبالغ آوریل به دلار و اسناد مرتبط")}>
            {current.measures.map(([label,value,source],i)=>
              <div key={i} role="listitem" className={s.line}>
                <span aria-label={label}>{label.startsWith("Accounts ")?<><span className={s.account}>Accounts </span>{label.slice(9)}</>:label}</span>
                <div className={s.axis} aria-hidden><div data-grow=""><i style={{width:value/peak*100+"%"}}/></div></div>
                <bdi dir="ltr">{usd(value)}</bdi>
                <span className={s.record} dir="auto">{source.replaceAll("INV-","INV‑")}</span>
              </div>)}
          </div>
          <div className={s.suggestions} data-prompts="" role="group" aria-label={l("Explore sample questions","پرسش‌های نمونه")}>
            {examples.map((item,i)=>({item,i})).filter(({i})=>i!==selected).map(({item,i},slot)=>
              <button type="button" key={slot} onClick={()=>setSelected(i)}>
                <ArrowUpRight size={15} aria-hidden/>{item.question}
              </button>)}
          </div>
        </div>
      </div>
    </section>
    <div className={s.close} data-close="">{l("Your numbers. Your questions. Your clarity.","اعداد شما. پرسش‌های شما. شفافیت برای شما.")}</div>
  </div>;
}
