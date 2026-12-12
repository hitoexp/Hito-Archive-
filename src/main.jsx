import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { supabase, isConfigured } from './supabase'
import { Camera, LockKeyhole, Plus, LogOut, Upload, Trash2, ArrowUpRight, Image as ImageIcon, X, ChevronLeft } from 'lucide-react'
import './style.css'

function slugify(value) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

function Header({ admin = false }) {
  return <header className="topbar">
    <a href="/" className="brand">HITO<span>.</span></a>
    <div className="top-right">{admin ? <span className="eyebrow">CONTROL ROOM</span> : <span className="eyebrow">MEMORY ARCHIVE</span>}</div>
  </header>
}

function SetupNotice() {
  return <main className="center-wrap"><div className="setup-card">
    <span className="kicker">HITO MEMORY / SETUP</span>
    <h1>La galería está<br/><em>casi lista.</em></h1>
    <p>Falta conectar este proyecto con tu espacio de Supabase. Sigue la guía incluida en el proyecto y añade las dos variables de entorno.</p>
    <div className="setup-code">VITE_SUPABASE_URL<br/>VITE_SUPABASE_ANON_KEY</div>
    <a className="button dark" href="https://supabase.com" target="_blank" rel="noreferrer">Abrir Supabase <ArrowUpRight size={16}/></a>
  </div></main>
}

function PublicGallery({ slug }) {
  const [event, setEvent] = useState(null)
  const [photos, setPhotos] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    let alive = true
    async function load() {
      const { data: ev, error } = await supabase.from('events').select('*').eq('slug', slug).eq('published', true).maybeSingle()
      if (!alive) return
      if (error || !ev) { setNotFound(true); setLoading(false); return }
      setEvent(ev)
      const { data: rows } = await supabase.from('photos').select('id, storage_path, caption, created_at').eq('event_id', ev.id).order('created_at', { ascending: false })
      if (!alive) return
      const withUrls = (rows || []).map(p => ({ ...p, url: supabase.storage.from('event-photos').getPublicUrl(p.storage_path).data.publicUrl }))
      setPhotos(withUrls)
      setLoading(false)
    }
    load()
    return () => { alive = false }
  }, [slug])

  if (loading) return <div className="loading">HITO<span>.</span></div>
  if (notFound) return <main className="center-wrap"><div className="not-found"><span className="kicker">404 / NO RECORD FOUND</span><h1>Este recuerdo<br/><em>aún no existe.</em></h1><p>Comprueba el enlace o vuelve más tarde.</p><a href="/" className="text-link">Volver al archivo ↗</a></div></main>

  return <div className="public-page">
    <Header/>
    <main>
      <section className="event-hero">
        <div className="hero-meta"><span>HITO EXPERIENCE</span><span>{event.location || 'MALLORCA'}</span></div>
        <div className="hero-title-row"><span className="event-number">{event.number || '001'}</span><span className="orange-mark">✳</span></div>
        <h1>{event.title}</h1>
        <div className="hero-bottom"><p>{event.event_date ? new Date(event.event_date + 'T12:00:00').toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' }).toUpperCase() : 'A COLLECTION OF MOMENTS'}</p><p>{photos.length.toString().padStart(2, '0')} PHOTOGRAPHS</p></div>
      </section>
      <section className="gallery-section">
        <div className="section-heading"><div><span className="kicker">THE NIGHT WE REMEMBER</span><h2>Momentos que<br/><em>merecen quedarse.</em></h2></div><span className="section-index">01 — {String(photos.length).padStart(2,'0')}</span></div>
        {photos.length ? <div className="photo-grid">{photos.map((photo, i) => <button className={`photo-tile tile-${i % 5}`} key={photo.id} onClick={() => setSelected(photo)} aria-label="Ampliar fotografía"><img src={photo.url} alt={photo.caption || `Fotografía ${i+1}`} loading="lazy"/><span className="photo-open"><ArrowUpRight size={18}/></span></button>)}</div> : <div className="empty-gallery"><Camera size={26}/><p>Las fotografías de este momento<br/>aparecerán aquí muy pronto.</p></div>}
      </section>
      <footer className="footer"><div className="brand footer-brand">HITO<span>.</span></div><p>YOU HAD TO BE THERE.</p><span>EXPERIENCE · CONNECTION · MEMORY</span></footer>
    </main>
    {selected && <div className="lightbox" onClick={() => setSelected(null)}><button className="close-lightbox" aria-label="Cerrar"><X/></button><img src={selected.url} alt={selected.caption || 'Fotografía HITO'} onClick={e => e.stopPropagation()}/></div>}
  </div>
}

function Admin() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [events, setEvents] = useState([])
  const [active, setActive] = useState(null)
  const [photos, setPhotos] = useState([])
  const [title, setTitle] = useState('')
  const [number, setNumber] = useState('001')
  const [date, setDate] = useState('')
  const [location, setLocation] = useState('MALLORCA')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setSession(session))
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => { if (session) loadEvents() }, [session])
  async function loadEvents() {
    const { data, error } = await supabase.from('events').select('*').order('created_at', { ascending: false })
    if (error) setMessage(error.message)
    else setEvents(data || [])
  }
  async function loadPhotos(ev) {
    setActive(ev)
    const { data, error } = await supabase.from('photos').select('*').eq('event_id', ev.id).order('created_at', { ascending: false })
    if (error) setMessage(error.message)
    else setPhotos((data || []).map(p => ({...p, url: supabase.storage.from('event-photos').getPublicUrl(p.storage_path).data.publicUrl})))
  }
  async function login(e) {
    e.preventDefault(); setBusy(true); setMessage('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false); if (error) setMessage(error.message)
  }
  async function createEvent(e) {
    e.preventDefault()
    if (!title.trim()) return
    setBusy(true); setMessage('')
    const slug = slugify(`${number}-${title}`)
    const { data, error } = await supabase.from('events').insert({ title, number, slug, event_date: date || null, location, published: true }).select().single()
    setBusy(false)
    if (error) setMessage(error.message)
    else { setTitle(''); setDate(''); setMessage('Evento creado.'); await loadEvents(); await loadPhotos(data) }
  }
  async function uploadFiles(e) {
    const files = Array.from(e.target.files || [])
    if (!active || !files.length) return
    setBusy(true); setMessage('')
    let errors = []
    for (const file of files) {
      if (!file.type.startsWith('image/')) { errors.push(`${file.name}: no es una imagen`); continue }
      if (file.size > 15 * 1024 * 1024) { errors.push(`${file.name}: supera 15 MB`); continue }
      const ext = file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
      const path = `${active.id}/${crypto.randomUUID()}.${ext}`
      const { error: upErr } = await supabase.storage.from('event-photos').upload(path, file, { upsert: false, contentType: file.type })
      if (upErr) { errors.push(`${file.name}: ${upErr.message}`); continue }
      const { error: rowErr } = await supabase.from('photos').insert({ event_id: active.id, storage_path: path, caption: file.name })
      if (rowErr) { await supabase.storage.from('event-photos').remove([path]); errors.push(`${file.name}: ${rowErr.message}`) }
    }
    await loadPhotos(active); setBusy(false); setMessage(errors.length ? errors.join(' · ') : `${files.length} archivo(s) procesado(s).`)
    e.target.value = ''
  }
  async function deletePhoto(photo) {
    if (!confirm('¿Eliminar esta fotografía?')) return
    const { error: rowErr } = await supabase.from('photos').delete().eq('id', photo.id)
    if (rowErr) { setMessage(rowErr.message); return }
    const { error: storageErr } = await supabase.storage.from('event-photos').remove([photo.storage_path])
    if (storageErr) setMessage(`Registro eliminado; revisa el archivo: ${storageErr.message}`)
    await loadPhotos(active)
  }
  async function togglePublished(ev) {
    const { error } = await supabase.from('events').update({ published: !ev.published }).eq('id', ev.id)
    if (error) setMessage(error.message); else loadEvents()
  }

  if (!session) return <div className="admin-page"><Header admin/><main className="login-wrap"><div className="login-card"><span className="kicker">HITO / PRIVATE ACCESS</span><h1>Control<br/><em>room.</em></h1><p>Acceso exclusivo para el equipo HITO.</p><form onSubmit={login}><label>EMAIL<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="username"/></label><label>CONTRASEÑA<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required autoComplete="current-password"/></label><button className="button dark full" disabled={busy}>{busy ? 'ENTRANDO…' : <><LockKeyhole size={16}/> ENTRAR</>}</button></form>{message && <p className="message">{message}</p>}</div></main></div>

  return <div className="admin-page"><Header admin/><main className="admin-wrap">
    <div className="admin-heading"><div><span className="kicker">HITO / ADMINISTRATION</span><h1>Memory<br/><em>manager.</em></h1></div><button className="logout" onClick={()=>supabase.auth.signOut()}><LogOut size={16}/> SALIR</button></div>
    {message && <div className="notice">{message}</div>}
    {!active ? <div className="admin-columns"><section className="admin-panel"><span className="kicker">01 / NEW EXPERIENCE</span><h2>Crear evento</h2><form onSubmit={createEvent} className="create-form"><label>NOMBRE DEL EVENTO<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ej. HITO #001" required/></label><div className="two-fields"><label>NÚMERO<input value={number} onChange={e=>setNumber(e.target.value)} placeholder="001"/></label><label>FECHA<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label></div><label>UBICACIÓN<input value={location} onChange={e=>setLocation(e.target.value)}/></label><button className="button orange full" disabled={busy}><Plus size={17}/> CREAR EVENTO</button></form></section><section className="admin-panel event-list"><span className="kicker">02 / YOUR ARCHIVE</span><h2>Eventos</h2>{events.length ? events.map(ev=><div className="event-row" key={ev.id}><button className="event-select" onClick={()=>loadPhotos(ev)}><span className="event-row-no">{ev.number || '—'}</span><span><strong>{ev.title}</strong><small>/{ev.slug}</small></span><ArrowUpRight size={17}/></button><button className={`publish ${ev.published ? 'is-live' : ''}`} onClick={()=>togglePublished(ev)}>{ev.published ? 'PUBLICADO' : 'OCULTO'}</button></div>) : <p className="muted">Todavía no has creado eventos.</p>}</section></div> :
      <section className="manage-panel"><button className="back-link" onClick={()=>setActive(null)}><ChevronLeft size={16}/> TODOS LOS EVENTOS</button><div className="manage-head"><div><span className="kicker">/{active.slug}</span><h2>{active.title}</h2></div><a className="text-link" href={`/${active.slug}`} target="_blank" rel="noreferrer">VER GALERÍA ↗</a></div><label className="upload-zone"><Upload size={24}/><strong>SUBIR FOTOGRAFÍAS</strong><span>Selecciona varias imágenes · máximo 15 MB por archivo</span><input type="file" accept="image/*" multiple onChange={uploadFiles} disabled={busy}/></label><div className="admin-photo-grid">{photos.map(photo=><div className="admin-photo" key={photo.id}><img src={photo.url} alt=""/><button onClick={()=>deletePhoto(photo)} aria-label="Eliminar fotografía"><Trash2 size={16}/></button></div>)}</div>{!photos.length && <p className="muted">Este evento todavía no tiene fotografías.</p>}</section>}
  </main></div>
}

function App() {
  if (!isConfigured) return <SetupNotice/>
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '')
  if (path === 'admin') return <Admin/>
  if (!path) return <div className="home-page"><Header/><main className="home-hero"><span className="kicker">A PRIVATE COLLECTION OF MOMENTS</span><h1>Some nights<br/>become <em>memories.</em></h1><p>HITO crea momentos que merecen quedarse.</p><a className="button orange" href="/admin">ADMIN ACCESS <ArrowUpRight size={16}/></a></main><footer className="footer"><div className="brand footer-brand">HITO<span>.</span></div><p>YOU HAD TO BE THERE.</p></footer></div>
  return <PublicGallery slug={path}/> }

createRoot(document.getElementById('root')).render(<App/>)
