import { ArrowUpRight, Heart, MapPin, Sparkles } from 'lucide-react';

export default function CompanyCard({ company, saved, onSave }) {
  const badge = company.date
    ? `Новая точка · ${company.date}`
    : company.site
      ? 'Сайт указан'
      : company.site === ''
        ? 'В 2ГИС не указан сайт'
        : 'Контакт сайта не найден';

  return (
    <article className="company-card reveal">
      <div className="company-card__topline font-mono uppercase tracking-[.16em] text-[9px]">
        <span>2ГИС / FIELD NOTE</span>
        <span>{String(company.id).replace(/^dg/, '').slice(-5)}</span>
      </div>
      <h3>{company.name}</h3>
      <p className="company-card__address"><MapPin size={13} strokeWidth={1.6} aria-hidden="true" />{company.address || 'Адрес не указан'}</p>
      <div className="company-card__facts">
        <span className="company-card__badge">{badge}</span>
        <span className="company-card__rating"><Sparkles size={13} strokeWidth={1.5} aria-hidden="true" /> {company.rating || '—'} <i>·</i> {company.count || 0} отзывов</span>
      </div>
      <div className="company-card__actions">
        <button className={`save-button${saved ? ' is-saved' : ''}`} onClick={() => onSave(company)}>
          <Heart size={15} strokeWidth={1.7} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
          {saved ? 'В подборке' : 'Сохранить'}
        </button>
        {company.link && <a className="map-link" href={company.link} target="_blank" rel="noreferrer">Открыть в 2ГИС <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" /></a>}
      </div>
    </article>
  );
}
