import "./entry-review.css";
/** A pre-submission visualization of the actual debit and credit account
 * selections. Equal amounts are the proposed entry, not a posted transaction. */
export function EntryReview({ debit, credit, amount, fa }: {debit?:string;credit?:string;amount?:string;fa:boolean}) {
  const ready=Boolean(debit&&credit&&amount);
  return <section className="entry-review" data-ready={ready} aria-label={fa?"پیش‌نمایش سند حسابداری":"Proposed journal entry"}>
    <div className="entry-review-heading"><span>{fa?"پیش‌نمایش سند":"Proposed journal entry"}</span><small>{ready?(fa?"مبالغ برابر":"Equal entry amounts"):(fa?"هنوز ثبت نشده":"Not posted" )}</small></div>
    <div className="entry-review-pair">
      <div><span>{fa?"بدهکار":"Debit"}</span><strong>{debit||(fa?"حساب را انتخاب کنید":"Select account")}</strong><bdi>{amount||"—"}</bdi></div>
      <span className="entry-review-equation" aria-hidden="true"><i/> = <i/></span>
      <div><span>{fa?"بستانکار":"Credit"}</span><strong>{credit||(fa?"حساب را انتخاب کنید":"Select account")}</strong><bdi>{amount||"—"}</bdi></div>
    </div>
    <p>{fa?"سند هنگام ثبت، توسط سیستم حسابداری اعتبارسنجی می‌شود.":"The accounting engine validates the entry when you record it."}</p>
  </section>;
}
