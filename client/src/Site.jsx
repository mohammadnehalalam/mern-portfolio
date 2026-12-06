import { useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import defaults from './defaultData.json';

const url = (u) => (/^(https:\/\/|mailto:)/i.test(u || '') ? u : '');
const img = (u) => (/^(https:\/\/|\/api\/img\/)/.test(u || '') ? u : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const Chips = ({ s }) => list(s).map((x) => <span className="chip" key={x}>{x}</span>);
const Ext = ({ u, t }) => url(u)
  ? <a className="lnk" href={u} target="_blank" rel="noopener noreferrer">{t} ↗</a> : null;

function Reveal({ id, n, title, children }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    if (!window.IntersectionObserver) return el.classList.add('in');
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add('in'); io.disconnect(); }
    }, { threshold: 0.08 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section id={id} ref={ref} className="reveal">
      <h2><i>0{n}</i>{title}</h2>
      {children}
    </section>
  );
}

export default function Site() {
  const [d, setD] = useState(defaults);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState({ n: '', e: '', m: '' });
  const [theme, setTheme] = useState(() => localStorage.getItem('th') || '');

  useEffect(() => { api('/portfolio').then((j) => setD({ ...defaults, ...j })).catch(() => {}); }, []);
  useEffect(() => { document.title = d.name + ' — Portfolio'; }, [d.name]);
  useEffect(() => {
    const r = document.documentElement;
    if (theme) { r.setAttribute('data-theme', theme); localStorage.setItem('th', theme); }
  }, [theme]);
  useEffect(() => {
    const bar = document.getElementById('bar'), glow = document.getElementById('glow');
    const sc = () => { bar.style.width = (100 * scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) + '%'; };
    const mv = (e) => { glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px'; };
    addEventListener('scroll', sc, { passive: true });
    addEventListener('pointermove', mv, { passive: true });
    return () => { removeEventListener('scroll', sc); removeEventListener('pointermove', mv); };
  }, []);

  const toggleTheme = () => {
    const dark = (theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark';
    setTheme(dark ? 'light' : 'dark');
  };

  const L = d.links || {};
  const email = L.email && !/^mailto:/i.test(L.email) ? 'mailto:' + L.email : L.email;
  const pills = [['GH', 'GitHub', L.github], ['in', 'LinkedIn', L.linkedin], ['@', 'Email', email], ['iD', 'ORCID', L.orcid]]
    .filter((x) => url(x[2]));
  const Pills = () => pills.map(([b, n, u]) => (
    <a className="pill" key={n} href={u} target="_blank" rel="noopener noreferrer"><b>{b}</b>{n}</a>));

  const send = () => {
    const to = String(L.email).replace(/^mailto:/i, '');
    window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent('Portfolio message from ' + msg.n)
      + '&body=' + encodeURIComponent(msg.m + '\n\n' + msg.e);
  };

  const S = [];
  if (d.about || d.photo) S.push(['about', 'About', (
    <div className="ab">
      {img(d.photo) && <img className="ph" src={d.photo} alt={d.name} />}
      <div><p className="lead">{d.about}</p></div>
    </div>)]);
  if (d.interests?.length) S.push(['interests', 'Research Interests', (
    <div className="grid">{d.interests.map((x, i) => (
      <div className="card" key={i}><span className="num">0{i + 1}</span><h3>{x}</h3></div>))}</div>)]);
  if (d.projects?.length) S.push(['projects', 'Projects', (
    <div className="grid">{d.projects.map((p, i) => (
      <article className="card" key={i}>
        <h3>{p.title}</h3>
        <p className="k">Question</p><p>{p.question}</p>
        <p className="k">Tools</p><div><Chips s={p.tools} /></div>
        <p className="k">Key output</p><p>{p.output}</p>
        <p style={{ marginTop: 16 }}><Ext u={p.github} t="GitHub" /><Ext u={p.colab} t="Colab" /><Ext u={p.live} t="Live" /></p>
      </article>))}</div>)]);
  if (d.skills?.length) S.push(['skills', 'Technical Skills', (
    <div className="grid">{d.skills.map((s, i) => (
      <div className="card" key={i}><h3>{s.group}</h3><div><Chips s={s.items} /></div></div>))}</div>)]);
  if (d.education?.length) S.push(['education', 'Education', (
    <div className="tl">{d.education.map((e, i) => (
      <div className="card" key={i}>
        <p className="k" style={{ marginTop: 0 }}>{e.years}</p><h3>{e.degree}</h3><p>{e.school}</p>
        {e.courses && <div style={{ marginTop: 8 }}><Chips s={e.courses} /></div>}
      </div>))}</div>)]);
  if (d.writing?.length) S.push(['writing', 'Publications & Writing', (
    <div className="grid">{d.writing.map((w, i) => (
      <div className="card" key={i}><h3>{w.title}</h3><p>{w.note}</p>
        <p style={{ marginTop: 12 }}><Ext u={w.url} t="Read" /></p></div>))}</div>)]);
  if (d.awards?.length) S.push(['awards', 'Achievements & Awards', (
    <div className="grid">{d.awards.map((a, i) => (
      <div className="card" key={i}><span className="num">✦</span><h3>{a.title}</h3><p>{a.detail}</p></div>))}</div>)]);
  if (d.certs?.length) S.push(['certs', 'Certifications', (
    <div className="grid">{d.certs.map((c, i) => (
      <div className="card cert" key={i}>
        {img(c.image) && <a href={c.image} target="_blank" rel="noopener noreferrer"><img src={c.image} alt={c.title} /></a>}
        <h3>{c.title}</h3><p>{c.issuer}{c.year ? ' · ' + c.year : ''}</p>
        <p style={{ marginTop: 10 }}><Ext u={c.link} t="Verify" /></p>
      </div>))}</div>)]);
  S.push(['contact', 'Contact', (
    <>
      <p className="lead">{d.contactNote || 'Open to research collaborations, mentorship and scholarship opportunities.'}</p>
      <div className="row"><Pills /></div>
      {url(email) && (
        <div className="cf">
          <input placeholder="Your name" value={msg.n} onChange={(e) => setMsg({ ...msg, n: e.target.value })} />
          <input placeholder="Your email" value={msg.e} onChange={(e) => setMsg({ ...msg, e: e.target.value })} />
          <textarea rows="4" placeholder="Message" value={msg.m} onChange={(e) => setMsg({ ...msg, m: e.target.value })} />
          <button className="btn" onClick={send}>Send message</button>
        </div>
      )}
    </>)]);

  return (
    <>
      <div className="orbs"><span /><span /></div><div id="glow" /><div id="bar" />
      <div id="site" onClick={(e) => { if (e.target.closest('nav a')) setOpen(false); }}>
        <nav className={open ? 'open' : ''}>
          <span className="brand">{(d.name || '').split(' ').map((w) => w[0]).slice(0, 3).join('')}</span>
          <div className="links">{S.map((s) => <a key={s[0]} href={'#' + s[0]}>{s[1].split(' ')[0]}</a>)}</div>
          <button className="tg" aria-label="Toggle theme" onClick={toggleTheme}>◐</button>
          <button className="tg mb" aria-label="Menu" onClick={() => setOpen(!open)}>☰</button>
        </nav>
        <header className="hero">
          <div className="helix">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ animationDelay: `-${(i * 0.24).toFixed(2)}s` }} />)}</div>
          <small>Portfolio</small>
          <h1>{d.name}</h1>
          <p className="tag">{d.tagline}</p>
          <p className="loc">{d.location}</p>
          <div className="row"><Pills /></div>
          <div className="row"><a className="btn" href={d.projects?.length ? '#projects' : '#about'}>Explore my work</a></div>
        </header>
        {S.map((s, i) => <Reveal key={s[0]} id={s[0]} n={i + 1} title={s[1]}>{s[2]}</Reveal>)}
        <footer>© {new Date().getFullYear()} {d.name}</footer>
      </div>
    </>
  );
}
