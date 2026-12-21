import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, Check, Clock3, Coffee, Leaf, MapPin, Search, Sparkles, UserRound } from 'lucide-react';
import CompanyCard from './components/CompanyCard.jsx';
import { GlassButton, GlassIconButton, GlassPanel } from './components/GlassUI.jsx';
import { useMotion } from './hooks/useMotion.js';

const JungleScene = lazy(() => import('./components/JungleScene.jsx'));

const cities = [
  'Москва', 'Санкт-Петербург', 'Казань', 'Екатеринбург', 'Новосибирск',
  'Нижний Новгород', 'Краснодар', 'Самара', 'Уфа', 'Ростов-на-Дону',
  'Воронеж', 'Пермь', 'Волгоград', 'Красноярск', 'Челябинск', 'Омск',
  'Саратов', 'Тюмень', 'Тула', 'Калининград', 'Сочи', 'Владивосток', 'Ярославль', 'Иркутск',
];

const categories = [
  ['кофейня', 'Кофейни'], ['пекарня', 'Пекарни'], ['салон красоты', 'Салоны красоты'],
  ['барбершоп', 'Барбершопы'], ['стоматология', 'Стоматологии'], ['автосервис', 'Автосервисы'],
  ['цветочный магазин', 'Цветочные'], ['зоосалон', 'Зоосалоны'], ['фитнес-клуб', 'Фитнес-клубы'],
  ['ресторан', 'Рестораны'], ['детский центр', 'Детские центры'], ['клининг', 'Клининг'],
];

const SAVED_KEY = 'crema.saved.v1';

function readSaved() {
  try { return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]'); } catch { return []; }
}

function App() {
  const rootRef = useRef(null);
  const didInitialSearch = useRef(false);
  useMotion(rootRef);
  const [activeTab, setActiveTab] = useState('search');
  const [city, setCity] = useState('Москва');
  const [category, setCategory] = useState('кофейня');
  const [query, setQuery] = useState('кофейня Москва');
  const [recent, setRecent] = useState(false);
  const [withoutSite, setWithoutSite] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [saved, setSaved] = useState(readSaved);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [toast, setToast] = useState('');
  const savedIds = useMemo(() => new Set(saved.map((item) => item.id)), [saved]);

  const search = useCallback(async (value = query, overrides = {}) => {
    const text = value.trim();
    if (!text) return;
    setLoading(true);
    setNotice('');
    const params = new URLSearchParams({ q: text });
    if (overrides.recent ?? recent) {
      const date = new Date();
      date.setDate(date.getDate() - 90);
      params.set('openedAfter', date.toISOString().slice(0, 10));
    }
    if (overrides.withoutSite ?? withoutSite) params.set('withoutSite', '1');
    try {
      const response = await fetch(`/search?${params}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Не удалось получить результаты');
      setCompanies(data.rows || []);
      if (data.demo) setNotice('Подключи рабочий ключ 2ГИС в crema-settings.txt, чтобы искать реальные компании.');
      if (data.error) setNotice(data.error);
    } catch (error) {
      setCompanies([]);
      setNotice(error.message || 'Не удалось связаться с 2ГИС');
    } finally {
      setLoading(false);
    }
  }, [query, recent, withoutSite]);

  useEffect(() => {
    if (didInitialSearch.current) return;
    didInitialSearch.current = true;
    search('кофейня Москва');
  }, [search]);

  const handleSave = (company) => {
    const next = savedIds.has(company.id) ? saved.filter((item) => item.id !== company.id) : [company, ...saved];
    setSaved(next);
    localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    setToast(next.some((item) => item.id === company.id) ? 'Добавлено в подборку' : 'Убрано из подборки');
    window.setTimeout(() => setToast(''), 1800);
  };

  const switchTab = (next) => {
    setActiveTab(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const searchIdeas = (filter) => {
    setRecent(filter === 'recent' || recent);
    setWithoutSite(filter === 'site' || withoutSite);
    setActiveTab('search');
    search(query, { recent: filter === 'recent' || recent, withoutSite: filter === 'site' || withoutSite });
  };

  return (
    <div className="site-shell" ref={rootRef}>
      <Suspense fallback={<div className="scene-loading" aria-hidden="true" />}>
        <JungleScene />
      </Suspense>
      <div className="site-content">
        <header className="topbar">
          <a className="wordmark" href="#top" onClick={(event) => { event.preventDefault(); switchTab('search'); }}>
            <span className="wordmark__icon"><Coffee size={18} strokeWidth={1.6} /></span>
            crema<span className="wordmark__point">.</span>
          </a>
          <div className="topbar__edition font-mono uppercase tracking-[.18em] text-[10px]">FIELD NOTES / LOCAL BUSINESS</div>
          <GlassIconButton icon={Leaf} label="О бренде Crema" />
        </header>

        <main>
          {activeTab === 'search' && (
            <>
              <section className="hero" id="top">
                <div className="hero-copy">
                  <p className="eyebrow reveal"><span className="eyebrow__dot" /> LOCAL BUSINESS / 2ГИС</p>
                  <h1 className="hero-title reveal">Хорошие клиенты<br /><em>растут рядом.</em></h1>
                  <p className="hero-description reveal">Найди локальный бизнес, которому поможет сильный сайт. Без бесконечного скролла — только следующий точный контакт.</p>
                  <div className="hero-index font-mono uppercase tracking-[.16em] text-[10px] reveal"><span>24 города</span><i /><span>12 направлений</span><i /><span>LIVE / 2GIS</span></div>
                </div>
                <div className="hero-scroll font-mono uppercase tracking-[.14em] text-[9px]"><ArrowDown size={14} /> ПРОКРУТИ ВНИЗ</div>
              </section>

              <GlassPanel as="section" className="search-block" aria-label="Поиск компаний">
                <div className="search-block__heading"><div><p className="eyebrow">A GOOD PLACE TO BEGIN</p><h2>Кого ищем сегодня?</h2></div><span className="search-step font-mono uppercase tracking-[.14em] text-[9px]">01 — SEARCH</span></div>
                <form className="search-form" onSubmit={(event) => { event.preventDefault(); search(); }}>
                  <label className="field-label" htmlFor="city">Город</label>
                  <div className="field-control"><MapPin size={16} /><select id="city" value={city} onChange={(event) => { setCity(event.target.value); setQuery(`${category} ${event.target.value}`); }}><option value="" disabled>Выбери город</option>{cities.map((name) => <option key={name}>{name}</option>)}</select></div>
                  <label className="field-label" htmlFor="category">Направление</label>
                  <div className="field-control"><Leaf size={16} /><select id="category" value={category} onChange={(event) => { setCategory(event.target.value); setQuery(`${event.target.value} ${city}`); }}>{categories.map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></div>
                  <label className="field-label field-label--query" htmlFor="query">Точный запрос</label>
                  <div className="query-control"><Search size={17} /><input id="query" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Например, кофейня Москва" /><button className="search-submit" type="submit" disabled={loading}>{loading ? 'Ищем…' : 'Найти'}<ArrowUpRight size={16} /></button></div>
                </form>
                <div className="search-options">
                  <GlassButton icon={Leaf} className={withoutSite ? 'is-selected' : ''} onClick={() => setWithoutSite((value) => !value)}><span>{withoutSite && <Check size={12} />}</span> Без сайта</GlassButton>
                  <GlassButton icon={Clock3} className={recent ? 'is-selected' : ''} onClick={() => setRecent((value) => !value)}><span>{recent && <Check size={12} />}</span> Открылись за 90 дней</GlassButton>
                  <span className="source-note">{notice || 'Данные каталога 2ГИС'}</span>
                </div>
              </GlassPanel>

              <section className="results-section" aria-labelledby="results-title">
                <div className="section-heading reveal"><div><p className="eyebrow">CURATED PROSPECTS / 01</p><h2 id="results-title">Кому пригодится сайт</h2></div><span className="result-count font-mono uppercase tracking-[.16em] text-[10px]">{loading ? 'Обновляем' : `${companies.length} компаний`}</span></div>
                {loading ? <GlassPanel className="result-state">Готовим подборку<span className="loading-pulse" /></GlassPanel> : companies.length ? <div className="company-grid">{companies.map((company) => <CompanyCard key={company.id} company={company} saved={savedIds.has(company.id)} onSave={handleSave} />)}</div> : <GlassPanel className="result-state">Ничего не найдено. Попробуй изменить направление или город.</GlassPanel>}
              </section>
            </>
          )}

          {activeTab === 'ideas' && (
            <section className="secondary-page">
              <p className="eyebrow">FIELD GUIDE / 02</p><h1 className="secondary-title">Точные идеи<br /><em>для поиска.</em></h1>
              <div className="idea-grid">
                <GlassPanel as="article" className="idea-card"><span className="idea-index">01 / TIMING</span><h2>Свежие открытия</h2><p>Молодому бизнесу важно быстро рассказать о себе. Найди новые точки, которым нужен первый сайт.</p><button className="text-action" onClick={() => searchIdeas('recent')}>Найти новые места <ArrowUpRight size={14} /></button></GlassPanel>
                <GlassPanel as="article" className="idea-card"><span className="idea-index">02 / PRESENCE</span><h2>Точка без сайта</h2><p>Собери компании, которым не хватает простого пространства для меню, услуг, адреса и записи.</p><button className="text-action" onClick={() => searchIdeas('site')}>Искать без сайта <ArrowUpRight size={14} /></button></GlassPanel>
                <GlassPanel as="article" className="idea-card"><span className="idea-index">03 / FOCUS</span><h2>Начни с ниши</h2><p>Один город и одно направление помогают собрать понятное предложение и аккуратное портфолио.</p><button className="text-action" onClick={() => switchTab('search')}>Вернуться к поиску <ArrowUpRight size={14} /></button></GlassPanel>
              </div>
            </section>
          )}

          {activeTab === 'profile' && (
            <section className="secondary-page">
              <p className="eyebrow">YOUR PROFILE / 03</p><h1 className="secondary-title">Твой профиль<br /><em>и сохранённое.</em></h1>
              <GlassPanel className="profile-summary"><span className="profile-avatar"><UserRound size={23} /></span><div><strong>Мой профиль</strong><span>Твои сохранённые компании</span></div><b className="profile-count">{saved.length}</b></GlassPanel>
              <div className="profile-list-heading"><h2>Сохранённое</h2><span className="font-mono uppercase tracking-[.14em] text-[9px]">Из всех списков</span></div>
              {saved.length ? <div className="company-grid">{saved.map((company) => <CompanyCard key={company.id} company={company} saved onSave={handleSave} />)}</div> : <GlassPanel className="result-state">Здесь появятся компании, которые ты сохранишь из поиска и рекомендаций.</GlassPanel>}
              <p className="local-note">Список хранится в браузере на этом устройстве.</p>
            </section>
          )}
        </main>

        <footer className="site-footer font-mono uppercase tracking-[.15em] text-[9px]"><span>CREMA / 2026</span><span>GOOD WORK GROWS HERE</span><a href="https://2gis.ru" target="_blank" rel="noreferrer">SOURCE / 2ГИС <ArrowUpRight size={12} /></a></footer>
      </div>

      <nav className="bottom-nav" aria-label="Разделы">
        <button className={activeTab === 'search' ? 'nav-item is-active' : 'nav-item'} onClick={() => switchTab('search')}><Search size={18} /><span>Поиск</span></button>
        <button className={activeTab === 'ideas' ? 'nav-item is-active' : 'nav-item'} onClick={() => switchTab('ideas')}><Sparkles size={18} /><span>Идеи</span></button>
        <button className={activeTab === 'profile' ? 'nav-item is-active' : 'nav-item'} onClick={() => switchTab('profile')}><UserRound size={18} /><span>Профиль</span><b>{saved.length || ''}</b></button>
      </nav>
      <div className={toast ? 'toast is-visible' : 'toast'} role="status">{toast}</div>
    </div>
  );
}

export default App;
