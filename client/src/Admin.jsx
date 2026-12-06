import { useEffect, useState } from 'react';
import { api } from './api.js';
import defaults from './defaultData.json';

const S = {
  name: 't', tagline: 't', location: 't',
  links: { github: 't', linkedin: 't', email: 't', orcid: 't' },
  photo: 't', about: 'a', contactNote: 'a', interests: ['t'],
  projects: [{ title: 't', question: 'a', tools: 't', output: 'a', github: 't', colab: 't', live: 't' }],
  skills: [{ group: 't', items: 'a' }],
  education: [{ degree: 't', school: 't', years: 't', courses: 't' }],
  writing: [{ title: 't', note: 'a', url: 't' }],
  awards: [{ title: 't', detail: 't' }],
  certs: [{ title: 't', issuer: 't', year: 't', link: 't', image: 't' }],
};
const blank = (s) => typeof s === 'string' ? '' : Array.isArray(s) ? []
  : Object.fromEntries(Object.keys(s).map((k) => [k, blank(s[k])]));
const getAt = (d, p) => (p ? p.split('.').reduce((o, k) => o[k], d) : d);
const setAt = (d, p, v) => { const a = p.split('.'), l = a.pop(); getAt(d, a.join('.'))[l] = v; };
const isImg = (k) => k === 'photo' || k === 'image';

function Node({ s, v, p, k, ctx }) {
  if (typeof s === 'string') {
    const Tag = s === 'a' ? 'textarea' : 'input';
    return (
      <>
        <label>{k}<Tag rows={s === 'a' ? 4 : undefined} value={v ?? ''} onChange={(e) => ctx.set(p, e.target.value)} /></label>
        {isImg(k) && (
          <label>Upload from your device
            <input type="file" accept="image/*" onChange={(e) => e.target.files[0] && ctx.up(p, e.target.files[0])} />
          </label>
        )}
        {isImg(k) && v && <img className="pv" src={v} alt="" />}
      </>
    );
  }
  if (Array.isArray(s)) {
    return (
      <div>
        <h4>{k}</h4>
        {(v || []).map((x, i) => (
          <div className="item" key={i}>
            <button className="x" onClick={() => ctx.del(p, i)}>Remove</button>
            <Node s={s[0]} v={x} p={p + '.' + i} k="" ctx={ctx} />
          </div>
        ))}
        <button onClick={() => ctx.add(p, s[0])}>+ Add</button>
      </div>
    );
  }
  return (
    <fieldset>
      {k && <legend>{k}</legend>}
      {Object.keys(s).map((q) => <Node key={q} s={s[q]} v={(v || {})[q]} p={p ? p + '.' + q : q} k={q} ctx={ctx} />)}
    </fieldset>
  );
}

async function shrink(file) {
  const im = await createImageBitmap(file);
  const sc = Math.min(1, 1400 / Math.max(im.width, im.height));
  const c = document.createElement('canvas');
  c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86));
}

export default function Admin() {
  const [token, setToken] = useState(() => localStorage.getItem('adm') || '');
  const [pw, setPw] = useState('');
  const [d, setD] = useState(null);
  const [st, setSt] = useState('');

  useEffect(() => { document.title = 'Admin'; }, []);
  useEffect(() => {
    if (token) api('/portfolio').then((j) => setD({ ...defaults, ...j })).catch((e) => setSt(e.message));
  }, [token]);

  const logout = () => { localStorage.removeItem('adm'); setToken(''); setD(null); };
  const fail = (e) => { if (e.status === 401) { logout(); } setSt(e.message); };

  const login = async () => {
    try {
      const j = await api('/login', { method: 'POST', body: { password: pw } });
      localStorage.setItem('adm', j.token); setToken(j.token); setPw(''); setSt('');
    } catch (e) { setSt(e.message); }
  };

  const ctx = {
    set: (p, v) => setD((o) => { const n = structuredClone(o); setAt(n, p, v); return n; }),
    add: (p, s) => setD((o) => { const n = structuredClone(o); getAt(n, p).push(blank(s)); return n; }),
    del: (p, i) => setD((o) => { const n = structuredClone(o); getAt(n, p).splice(i, 1); return n; }),
    up: async (p, file) => {
      setSt('Uploading…');
      try {
        const fd = new FormData();
        fd.append('file', await shrink(file), 'image.jpg');
        const res = await fetch('/api/upload', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw Object.assign(new Error(j.error || 'Upload failed'), { status: res.status });
        ctx.set(p, j.url); setSt('Uploaded. Press Save to keep it.');
      } catch (e) { fail(e); }
    },
  };

  const save = async () => {
    setSt('Saving…');
    try { await api('/portfolio', { method: 'PUT', body: d, token }); setSt('Saved. Your site is updated.'); }
    catch (e) { fail(e); }
  };

  if (!token) return (
    <div className="adm"><div className="login">
      <h3>Admin login</h3>
      <input type="password" placeholder="Password" value={pw} autoFocus
        onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && login()} />
      <button className="go" onClick={login}>Log in</button>
      <p className="msg">{st}</p>
    </div></div>
  );

  return (
    <div className="adm">
      <div className="bar">
        <b>Edit portfolio</b>
        <button className="go" onClick={save}>Save</button>
        <a href="/" target="_blank" rel="noopener noreferrer"><button>View site</button></a>
        <button onClick={logout}>Log out</button>
        <span className="msg" style={{ width: '100%' }}>{st}</span>
      </div>
      {d ? <Node s={S} v={d} p="" k="" ctx={ctx} /> : <p className="msg">Loading…</p>}
    </div>
  );
}
