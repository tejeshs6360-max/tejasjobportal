import React, { useEffect, useMemo, useState } from 'react'
import API from './api'
import jwtDecode from 'jwt-decode'

const SALARY_BANDS = [
  { id: 'any', label: 'Any' },
  { id: '0-3', label: '₹0–3 LPA' },
  { id: '3-6', label: '₹3–6 LPA' },
  { id: '6-10', label: '₹6–10 LPA' },
  { id: '10-20', label: '₹10–20 LPA' },
  { id: '20+', label: '> ₹20 LPA' },
]
const EXPERIENCE = [
  { id: 'any', label: 'Any' }, { id: '0-1', label: '0–1 yrs' }, { id: '1-3', label: '1–3 yrs' },
  { id: '3-5', label: '3–5 yrs' }, { id: '5+', label: '> 5 yrs' },
]
const TYPES = ['any','Full-time','Part-time','Contract','Internship','Remote']

function useAuth() {
  const [token, setToken] = useState(localStorage.getItem('token') || '')
  const user = useMemo(() => token ? jwtDecode(token) : null, [token])
  function saveToken(t){ localStorage.setItem('token', t); setToken(t) }
  function logout(){ localStorage.removeItem('token'); setToken('') }
  return { token, user, saveToken, logout }
}

export default function App() {
  const { token, user, saveToken, logout } = useAuth()
  const [q, setQ] = useState('')
  const [loc, setLoc] = useState('')
  const [exp, setExp] = useState('any')
  const [sal, setSal] = useState('any')
  const [typ, setTyp] = useState('any')
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(false)
  const [showAuth, setShowAuth] = useState(false)
  const [showPost, setShowPost] = useState(false)

  async function fetchJobs(){
    setLoading(true)
    const params = {}
    if (q) params.q = q
    if (loc) params.loc = loc
    if (exp !== 'any') params.exp = exp
    if (sal !== 'any') params.sal = sal
    if (typ !== 'any') params.type = typ
    const res = await API.get('/jobs',{ params })
    setJobs(res.data)
    setLoading(false)
  }
  useEffect(()=>{ fetchJobs() },[])

  return (
    <div className='max-w-6xl mx-auto p-4'>
      <header className='flex items-center justify-between py-4'>
        <div className='flex items-center gap-2'>
          <div className='text-2xl font-bold'>JobFinder</div>
          <span className='chip'>Search • Apply • Get hired</span>
        </div>
        <div className='flex items-center gap-2'>
          {user ? (
            <>
              <span className='chip'>{user.email}</span>
              <button className='btn' onClick={logout}>Logout</button>
            </>
          ) : (
            <button className='btn btn-primary' onClick={()=>setShowAuth(true)}>Login / Sign up</button>
          )}
        </div>
      </header>

      <div className='grid grid-cols-1 md:grid-cols-3 gap-3'>
        <input className='input' placeholder='Job title, skills, or company' value={q} onChange={e=>setQ(e.target.value)} />
        <input className='input' placeholder='Location (e.g., Bengaluru)' value={loc} onChange={e=>setLoc(e.target.value)} />
        <div className='flex gap-2'>
          <button className='btn btn-primary' onClick={fetchJobs}>Search</button>
          {user && user.role === 'employer' && (
            <button className='btn' onClick={()=>setShowPost(true)}>Post a Job</button>
          )}
        </div>
      </div>

      <div className='flex flex-wrap gap-2 py-3'>
        <select className='input max-w-[160px]' value={exp} onChange={e=>setExp(e.target.value)}>
          {EXPERIENCE.map(o=> <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
        <select className='input max-w-[160px]' value={sal} onChange={e=>setSal(e.target.value)}>
          {SALARY_BANDS.map(o=> <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
        <select className='input max-w-[160px]' value={typ} onChange={e=>setTyp(e.target.value)}>
          {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <button className='btn' onClick={fetchJobs}>Apply Filters</button>
      </div>

      {loading ? <div className='p-6'>Loading...</div> : (
        <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
          {jobs.map(j => <JobCard key={j._id} job={j} token={token} />)}
          {jobs.length === 0 && <div className='card'>No jobs found.</div>}
        </div>
      )}

      {showAuth && <AuthModal onClose={()=>setShowAuth(false)} onSuccess={saveToken} />}
      {showPost && <PostJobModal onClose={()=>setShowPost(false)} token={token} onPosted={fetchJobs} />}
    </div>
  )
}

function JobCard({ job, token }){
  const [applied, setApplied] = useState(false)
  async function apply(){
    const name = prompt('Your name:')
    const email = prompt('Your email:')
    const coverNote = prompt('Cover note (optional):') || ''
    await API.post(`/jobs/${job._id}/apply`, { name, email, coverNote }, {
      headers: { Authorization: `Bearer ${token}` }
    })
    setApplied(true)
    alert('Applied successfully.')
  }
  return (
    <div className='card'>
      <div className='text-xl font-semibold'>{job.title}</div>
      <div className='text-sm opacity-70'>{job.company} • {job.location}</div>
      <div className='flex gap-2 my-2'>
        {job.tags?.slice(0,4).map(t => <span key={t} className='chip'>{t}</span>)}
      </div>
      <div className='text-sm'>Type: {job.type} • Exp: {job.experience} • Salary: {job.salaryText || job.salaryBand}</div>
      <p className='mt-2 text-sm line-clamp-3'>{job.description}</p>
      <div className='mt-3 flex gap-2'>
        <button className='btn btn-primary' onClick={apply} disabled={!token || applied}>{applied ? 'Applied' : 'Apply'}</button>
      </div>
    </div>
  )
}

function AuthModal({ onClose, onSuccess }){
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('candidate')
  async function submit(){
    try{
      if (mode === 'login'){
        const res = await API.post('/auth/login', { email, password })
        onSuccess(res.data.token); onClose()
      } else {
        const res = await API.post('/auth/register', { name, email, password, role })
        onSuccess(res.data.token); onClose()
      }
    }catch(e){ alert(e.response?.data?.error || 'Failed') }
  }
  return (
    <div className='fixed inset-0 bg-black/40 flex items-center justify-center p-4'>
      <div className='card max-w-md w-full'>
        <div className='flex justify-between items-center'>
          <div className='text-lg font-semibold'>{mode === 'login' ? 'Login' : 'Sign Up'}</div>
          <button onClick={onClose} className='btn'>Close</button>
        </div>
        {mode==='signup' && <input className='input mt-2' placeholder='Name' value={name} onChange={e=>setName(e.target.value)} />}
        <input className='input mt-2' placeholder='Email' value={email} onChange={e=>setEmail(e.target.value)} />
        <input className='input mt-2' type='password' placeholder='Password' value={password} onChange={e=>setPassword(e.target.value)} />
        {mode==='signup' && (
          <select className='input mt-2' value={role} onChange={e=>setRole(e.target.value)}>
            <option value='candidate'>Candidate</option>
            <option value='employer'>Employer</option>
          </select>
        )}
        <div className='mt-3 flex gap-2'>
          <button className='btn btn-primary' onClick={submit}>{mode==='login'?'Login':'Create account'}</button>
          <button className='btn' onClick={()=>setMode(mode==='login'?'signup':'login')}>{mode==='login'?'New here? Sign up':'Have an account? Login'}</button>
        </div>
      </div>
    </div>
  )
}

function PostJobModal({ onClose, token, onPosted }){
  const [title, setTitle] = useState('')
  const [company, setCompany] = useState('')
  const [location, setLocation] = useState('')
  const [type, setType] = useState('Full-time')
  const [experience, setExperience] = useState('1-3')
  const [salaryBand, setSalaryBand] = useState('3-6')
  const [salaryText, setSalaryText] = useState('')
  const [tags, setTags] = useState('')
  const [description, setDescription] = useState('')
  async function submit(){
    const body = { title, company, location, type, experience, salaryBand, salaryText, tags: tags.split(',').map(t=>t.trim()).filter(Boolean), description }
    await API.post('/jobs', body, { headers: { Authorization: `Bearer ${token}` } })
    onClose(); onPosted()
  }
  return (
    <div className='fixed inset-0 bg-black/40 flex items-center justify-center p-4'>
      <div className='card max-w-lg w-full'>
        <div className='flex justify-between items-center'>
          <div className='text-lg font-semibold'>Post a Job</div>
          <button onClick={onClose} className='btn'>Close</button>
        </div>
        <div className='grid grid-cols-1 md:grid-cols-2 gap-2 mt-2'>
          <input className='input' placeholder='Title' value={title} onChange={e=>setTitle(e.target.value)} />
          <input className='input' placeholder='Company' value={company} onChange={e=>setCompany(e.target.value)} />
          <input className='input' placeholder='Location' value={location} onChange={e=>setLocation(e.target.value)} />
          <select className='input' value={type} onChange={e=>setType(e.target.value)}>
            {TYPES.filter(t=>t!=='any').map(t=><option key={t} value={t}>{t}</option>)}
          </select>
          <select className='input' value={experience} onChange={e=>setExperience(e.target.value)}>
            {EXPERIENCE.filter(x=>x.id!=='any').map(x=><option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
          <select className='input' value={salaryBand} onChange={e=>setSalaryBand(e.target.value)}>
            {SALARY_BANDS.filter(s=>s.id!=='any').map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          <input className='input' placeholder='Salary text (optional)' value={salaryText} onChange={e=>setSalaryText(e.target.value)} />
          <input className='input md:col-span-2' placeholder='Tags (comma separated)' value={tags} onChange={e=>setTags(e.target.value)} />
          <textarea className='input md:col-span-2' rows='4' placeholder='Description' value={description} onChange={e=>setDescription(e.target.value)} />
        </div>
        <div className='mt-3 flex gap-2'>
          <button className='btn btn-primary' onClick={submit}>Publish</button>
          <button className='btn' onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  )
}
