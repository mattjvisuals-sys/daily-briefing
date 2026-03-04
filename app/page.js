'use client';
import { useState, useEffect } from 'react';

const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function getDueClass(dateStr) {
  if (!dateStr) return '';
  const today = new Date(); today.setHours(0,0,0,0);
  const due = new Date(dateStr + 'T00:00:00');
  const diff = (due - today) / 86400000;
  if (diff < 0) return 'urgent';
  if (diff <= 1) return 'soon';
  return 'ok';
}

function formatDue(dateStr) {
  if (!dateStr) return null;
  const today = new Date(); today.setHours(0,0,0,0);
  const due = new Date(dateStr + 'T00:00:00');
  const diff = (due - today) / 86400000;
  if (diff < 0) return `OVERDUE ${Math.abs(Math.round(diff))}d`;
  if (diff === 0) return 'DUE TODAY';
  if (diff === 1) return 'DUE TOMORROW';
  return `DUE ${dateStr}`;
}

export default function Home() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastSync, setLastSync] = useState(null);
  const [expanded, setExpanded] = useState({});
  const [completed, setCompleted] = useState({});
  const [notes, setNotes] = useState('');
  const [dateStr, setDateStr] = useState('');

  useEffect(() => {
    const now = new Date();
    setDateStr(`${DAYS[now.getDay()]} ${MONTHS[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`);
    try {
      const saved = localStorage.getItem('briefing_notes_' + now.toDateString());
      if (saved) setNotes(saved);
    } catch(e) {}
  }, []);

  function saveNotes(val) {
    setNotes(val);
    try {
      localStorage.setItem('briefing_notes_' + new Date().toDateString(), val);
    } catch(e) {}
  }

  async function loadTasks() {
    setLoading(true);
    setError(null);
    setTasks([]);
    try {
      const res = await fetch('/api/briefing', { method: 'POST' });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setTasks(data.tasks || []);
      setLastSync(new Date().toLocaleTimeString());
    } catch(err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function toggleExpand(id) {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleComplete(id) {
    setCompleted(prev => ({ ...prev, [id]: !prev[id] }));
  }

  const doneCount = Object.values(completed).filter(Boolean).length;
  const today = new Date().toISOString().split('T')[0];
  const dueTodayCount = tasks.filter(t => t.due_on === today).length;
  const overdueCount = tasks.filter(t => t.due_on && t.due_on < today).length;

  const priorityColors = [
    { badge: '#00d4ff', bg: 'rgba(0,212,255,0.08)', border: 'rgba(0,212,255,0.2)', label: 'PRIORITY 01' },
    { badge: '#ffaa00', bg: 'rgba(255,170,0,0.08)', border: 'rgba(255,170,0,0.2)', label: 'PRIORITY 02' },
    { badge: '#00ff88', bg: 'rgba(0,255,136,0.06)', border: 'rgba(0,255,136,0.15)', label: 'PRIORITY 03' },
  ];

  const dueColors = { urgent: '#ff4466', soon: '#ffaa00', ok: '#00aa55' };

  return (
    <div style={s.page}>
      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        @keyframes scan { 0%{left:-100%} 100%{left:100%} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        body { background: #050810; }
        * { box-sizing: border-box; }
        ::placeholder { color: #2a4060; }
        textarea:focus { outline: none; border-left-color: #00d4ff !important; }
      `}</style>

      {/* Grid bg */}
      <div style={s.gridBg} />

      <div style={s.layout}>

        {/* HEADER */}
        <div style={s.header}>
          <div style={{display:'flex',alignItems:'center',gap:12}}>
            <div style={s.logoIcon}>
              <div style={{width:10,height:10,background:'#00d4ff',boxShadow:'0 0 12px #00d4ff',animation:'pulse 2s ease infinite'}} />
            </div>
            <div>
              <div style={s.logoText}>Daily Briefing</div>
              <div style={s.logoSub}>Matt Johnson // Bots 2 Convert</div>
            </div>
          </div>
          <div style={{textAlign:'right'}}>
            <div style={{display:'flex',alignItems:'center',gap:6,justifyContent:'flex-end',marginBottom:4}}>
              <div style={{width:6,height:6,background:'#00ff88',borderRadius:'50%',boxShadow:'0 0 8px #00ff88',animation:'pulse 1.5s ease infinite'}} />
              <span style={{fontFamily:'IBM Plex Mono',fontSize:9,letterSpacing:'0.2em',color:'#00ff88',textTransform:'uppercase'}}>Asana Live</span>
            </div>
            <div style={{fontFamily:'IBM Plex Mono',fontSize:11,color:'#2a4060',letterSpacing:'0.1em'}}>{dateStr}</div>
          </div>
        </div>

        {/* STATS */}
        <div style={s.statsRow}>
          {[
            {label:'Due Today', value: loading ? '—' : dueTodayCount, color:'#ffaa00'},
            {label:'Overdue', value: loading ? '—' : overdueCount, color:'#ff4466'},
            {label:'Completed', value: doneCount, color:'#00ff88'},
          ].map((stat, i) => (
            <div key={i} style={s.statCard}>
              <div style={s.statLabel}>{stat.label}</div>
              <div style={{...s.statValue, color:stat.color, textShadow:`0 0 20px ${stat.color}55`}}>{stat.value}</div>
            </div>
          ))}
        </div>

        {/* PANEL */}
        <div style={{animation:'fadeUp 0.5s 0.2s ease both'}}>
          <div style={s.panelHeader}>
            <div style={s.panelTitle}><span style={{color:'#2a4060'}}>//</span> Top 3 Priorities</div>
            <button style={s.loadBtn} onClick={loadTasks} disabled={loading}>
              {loading ? 'Loading...' : '⟳ Load from Asana'}
            </button>
          </div>

          {/* Loading */}
          {loading && (
            <div style={s.loadingBox}>
              <div style={{position:'relative',height:1,background:'#1a2540',overflow:'hidden',marginBottom:20}}>
                <div style={{position:'absolute',top:0,left:'-100%',width:'100%',height:'100%',background:'linear-gradient(90deg,transparent,#00d4ff,transparent)',animation:'scan 1.2s ease infinite'}} />
              </div>
              <div style={{fontFamily:'IBM Plex Mono',fontSize:11,color:'#2a4060',letterSpacing:'0.15em',textAlign:'center'}}>
                Fetching tasks<span style={{animation:'blink 1s step-end infinite'}}>_</span>
              </div>
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div style={s.errorBox}>
              <div style={{fontFamily:'IBM Plex Mono',fontSize:11,color:'#ff4466',letterSpacing:'0.1em'}}>// ERROR: {error}</div>
            </div>
          )}

          {/* Empty */}
          {!loading && !error && tasks.length === 0 && (
            <div style={s.emptyBox}>
              <div style={{fontSize:28,marginBottom:12,color:'#1a2540'}}>◈</div>
              <div style={{fontFamily:'IBM Plex Mono',fontSize:11,color:'#2a4060',letterSpacing:'0.2em',textTransform:'uppercase',marginBottom:6}}>No tasks loaded</div>
              <div style={{fontSize:12,color:'#2a4060',opacity:0.6}}>Hit "Load from Asana" to fetch your priorities</div>
            </div>
          )}

          {/* Tasks */}
          {tasks.slice(0,3).map((task, i) => {
            const p = priorityColors[i];
            const dueLabel = formatDue(task.due_on);
            const dueColor = dueColors[getDueClass(task.due_on)] || '#2a4060';
            const isExpanded = expanded[task.id];
            const isDone = completed[task.id];
            const subs = task.subtasks || [];

            return (
              <div key={task.id} style={{...s.taskCard, opacity: isDone ? 0.4 : 1, animation:`fadeUp 0.4s ${0.05 + i*0.1}s ease both`}}>
                <div style={{display:'inline-flex',alignItems:'center',gap:6,fontFamily:'IBM Plex Mono',fontSize:9,letterSpacing:'0.2em',textTransform:'uppercase',padding:'3px 10px',marginBottom:10,background:p.bg,color:p.badge,border:`1px solid ${p.border}`}}>
                  {p.label}
                </div>
                <div style={s.taskHeader} onClick={() => subs.length && toggleExpand(task.id)}>
                  <div
                    style={{...s.taskCheck, background: isDone ? '#00d4ff' : 'transparent', borderColor: isDone ? '#00d4ff' : '#1a2540'}}
                    onClick={e => { e.stopPropagation(); toggleComplete(task.id); }}
                  >
                    {isDone && <span style={{fontSize:10,color:'#050810',fontWeight:700}}>✓</span>}
                  </div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{...s.taskName, textDecoration: isDone ? 'line-through' : 'none', color: isDone ? '#2a4060' : '#c8d8f0'}}>{task.name}</div>
                    <div style={{display:'flex',gap:12,flexWrap:'wrap',marginTop:4}}>
                      {dueLabel && <span style={{fontFamily:'IBM Plex Mono',fontSize:9,letterSpacing:'0.1em',color:dueColor}}>◆ {dueLabel}</span>}
                      {subs.length > 0 && <span style={{fontFamily:'IBM Plex Mono',fontSize:9,letterSpacing:'0.1em',color:'#2a4060'}}>⊞ {subs.length} subtask{subs.length > 1 ? 's' : ''}</span>}
                    </div>
                  </div>
                  {subs.length > 0 && (
                    <div style={{fontSize:10,color:'#2a4060',transition:'transform 0.2s',transform: isExpanded ? 'rotate(90deg)' : 'none'}}>▶</div>
                  )}
                </div>
                {isExpanded && subs.length > 0 && (
                  <div style={s.subtasks}>
                    {subs.map((sub, si) => (
                      <div key={si} style={s.subtaskRow}>
                        <div style={{width:6,height:6,border:'1px solid #1a2540',flexShrink:0}} />
                        <div style={{fontSize:12,color:'#7a98b8'}}>{sub}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* NOTES */}
        <div style={{marginTop:32,animation:'fadeUp 0.5s 0.3s ease both'}}>
          <div style={s.panelTitle} ><span style={{color:'#2a4060'}}>//</span> Brain Dump</div>
          <textarea
            style={s.textarea}
            value={notes}
            onChange={e => saveNotes(e.target.value)}
            placeholder="// park ideas here — don't let them derail your sprint"
          />
        </div>

        {/* FOOTER */}
        <div style={s.footer}>
          <div style={{fontFamily:'IBM Plex Mono',fontSize:9,color:'#2a4060',letterSpacing:'0.15em',textTransform:'uppercase'}}>
            {lastSync ? `// last sync: ${lastSync}` : '// not synced yet'}
          </div>
          <button style={s.resetBtn} onClick={() => { setTasks([]); setError(null); setLastSync(null); setCompleted({}); setNotes(''); }}>
            ↺ reset
          </button>
        </div>

      </div>
    </div>
  );
}

const s = {
  page: { background:'#050810', minHeight:'100vh', position:'relative', overflowX:'hidden' },
  gridBg: { position:'fixed', inset:0, backgroundImage:'linear-gradient(rgba(0,212,255,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(0,212,255,0.03) 1px,transparent 1px)', backgroundSize:'40px 40px', pointerEvents:'none' },
  layout: { position:'relative', zIndex:1, maxWidth:960, margin:'0 auto', padding:'32px 24px 80px' },
  header: { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:40, paddingBottom:20, borderBottom:'1px solid #1a2540', animation:'fadeUp 0.5s ease both' },
  logoIcon: { width:32, height:32, border:'1px solid #0088aa', display:'flex', alignItems:'center', justifyContent:'center' },
  logoText: { fontFamily:'IBM Plex Mono', fontSize:11, fontWeight:600, letterSpacing:'0.25em', textTransform:'uppercase', color:'#00d4ff' },
  logoSub: { fontFamily:'IBM Plex Mono', fontSize:9, color:'#2a4060', letterSpacing:'0.15em', marginTop:2 },
  statsRow: { display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12, marginBottom:32, animation:'fadeUp 0.5s 0.1s ease both' },
  statCard: { background:'#080d1a', border:'1px solid #1a2540', padding:'14px 18px' },
  statLabel: { fontFamily:'IBM Plex Mono', fontSize:9, letterSpacing:'0.2em', textTransform:'uppercase', color:'#2a4060', marginBottom:6 },
  statValue: { fontFamily:'IBM Plex Mono', fontSize:28, fontWeight:600, lineHeight:1 },
  panelHeader: { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 },
  panelTitle: { fontFamily:'IBM Plex Mono', fontSize:10, letterSpacing:'0.25em', textTransform:'uppercase', color:'#00d4ff', display:'flex', alignItems:'center', gap:8, marginBottom:10 },
  loadBtn: { fontFamily:'IBM Plex Mono', fontSize:10, letterSpacing:'0.15em', textTransform:'uppercase', color:'#050810', background:'#00d4ff', border:'none', padding:'8px 20px', cursor:'pointer' },
  loadingBox: { padding:'60px 0', background:'#080d1a', border:'1px solid #1a2540' },
  errorBox: { padding:24, border:'1px solid rgba(255,68,102,0.3)', background:'rgba(255,68,102,0.05)' },
  emptyBox: { padding:'80px 0', border:'1px solid #1a2540', background:'#080d1a', textAlign:'center' },
  taskCard: { background:'#080d1a', border:'1px solid #1a2540', marginBottom:12, padding:'16px 20px', transition:'border-color 0.2s' },
  taskHeader: { display:'flex', alignItems:'center', gap:14, cursor:'pointer' },
  taskCheck: { width:18, height:18, border:'1px solid #1a2540', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.2s', cursor:'pointer' },
  taskName: { fontSize:14, fontWeight:500, lineHeight:1.3, marginBottom:4 },
  subtasks: { borderTop:'1px solid #1a2540', paddingTop:12, marginTop:12, paddingLeft:32 },
  subtaskRow: { display:'flex', alignItems:'center', gap:10, padding:'7px 0', borderBottom:'1px solid #0d1424' },
  textarea: { width:'100%', background:'#080d1a', border:'1px solid #1a2540', borderLeft:'2px solid #0088aa', color:'#c8d8f0', fontFamily:'IBM Plex Mono', fontSize:12, padding:'16px 18px', resize:'vertical', minHeight:90, lineHeight:1.7, letterSpacing:'0.02em', transition:'border-color 0.2s', marginTop:10 },
  footer: { marginTop:48, paddingTop:16, borderTop:'1px solid #1a2540', display:'flex', justifyContent:'space-between', alignItems:'center', animation:'fadeUp 0.5s 0.4s ease both' },
  resetBtn: { fontFamily:'IBM Plex Mono', fontSize:9, color:'#2a4060', letterSpacing:'0.15em', textTransform:'uppercase', cursor:'pointer', background:'none', border:'none' },
};
