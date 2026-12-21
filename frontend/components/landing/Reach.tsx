import { useI18n } from "@/lib/i18n";
import s from "./Reach.module.css";

export function Reach() {
  const { t } = useI18n();
  const beats = [
    [t("landing.reach1"), t("landing.reach2")],
    [t("landing.reach3"), t("landing.reach4")],
    [t("landing.reach5"), t("landing.reach6")],
  ];
  return (
    <section id="reach" className={s.track} aria-label={t("landing.reach0")}>
      <div className={s.stage}>
        {beats.map(([first, last], i) => (
          <h2 key={i}>
            <small><b dir="ltr">03</b> {t("landing.reach0")}</small>
            <span><em>{first}</em></span>
            <span><em>{last}</em></span>
          </h2>
        ))}
        <p className="sr-only">{t("landing.reach7")}</p>
        <div className={s.still} aria-hidden />
      </div>
    </section>
  );
}
