import React, { useEffect, useMemo, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const INITIAL_WORKSHOPS = [
  { title: 'React & Vite Essentials', category: 'Frontend', seats: 30 },
  { title: 'Node.js & Express APIs', category: 'Backend', seats: 25 },
  { title: 'MongoDB Schema Design', category: 'Database', seats: 20 },
];

export default function App() {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiStatus, setApiStatus] = useState('checking');
  const [statusMessage, setStatusMessage] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    studentName: '',
    email: '',
    workshopTitle: INITIAL_WORKSHOPS[0].title,
  });
  const [registrations, setRegistrations] = useState([]);

  useEffect(() => {
    let active = true;

    async function loadWorkshops() {
      try {
        const res = await fetch(`${API_BASE}/workshops`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const list = Array.isArray(data) ? data : data.workshops;
        if (active) {
          const finalList = list && list.length ? list : INITIAL_WORKSHOPS;
          setWorkshops(finalList);
          setForm((prev) => ({
            ...prev,
            workshopTitle: finalList[0]?.title || INITIAL_WORKSHOPS[0].title,
          }));
          setApiStatus('online');
        }
      } catch {
        if (active) {
          setWorkshops(INITIAL_WORKSHOPS);
          setApiStatus('fallback');
          setStatusMessage('Showing sample workshops; backend /api/workshops check needed.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadWorkshops();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set(['All']);
    workshops.forEach((w) => set.add(w.category || 'General'));
    return Array.from(set);
  }, [workshops]);

  const filteredWorkshops = useMemo(() => {
    return workshops.filter((w) => {
      const matchesCategory =
        selectedCategory === 'All' || (w.category || 'General') === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        (w.title || '').toLowerCase().includes(q) ||
        (w.category || '').toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [workshops, selectedCategory, searchQuery]);

  const totalSeats = useMemo(
    () => workshops.reduce((sum, w) => sum + Number(w.seats ?? 25), 0),
    [workshops]
  );

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setStatusMessage('');

    const entry = {
      ...form,
      id: Date.now(),
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    try {
      const res = await fetch(`${API_BASE}/registrations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const saved = await res.json();
      setRegistrations((prev) => [saved.data || saved || entry, ...prev]);
      setApiStatus('online');
      setStatusMessage(`Registered ${form.studentName} for ${form.workshopTitle}.`);
    } catch {
      setRegistrations((prev) => [entry, ...prev]);
      setStatusMessage('Saved in session preview (verify POST /api/registrations on backend).');
    } finally {
      setSubmitting(false);
      setForm((prev) => ({ ...prev, studentName: '', email: '' }));
    }
  }

  return (
    <div style={styles.page}>
      <header style={styles.hero}>
        <div style={styles.heroInner}>
          <div>
            <span style={styles.badge}>Campus Tech Portal</span>
            <h1 style={styles.heroTitle}>Student Skill &amp; Workshop Registration</h1>
            <p style={styles.heroSubtitle}>
              Explore hands-on tracks, reserve seats, and track live student registrations.
            </p>
          </div>
          <div style={styles.apiPill}>
            <span
              style={{
                ...styles.dot,
                backgroundColor:
                  apiStatus === 'online'
                    ? '#22c55e'
                    : apiStatus === 'fallback'
                    ? '#f59e0b'
                    : '#94a3b8',
              }}
            />
            <span>
              {apiStatus === 'online'
                ? 'API Connected'
                : apiStatus === 'fallback'
                ? 'Fallback Mode'
                : 'Checking API'}
            </span>
          </div>
        </div>

        <div style={styles.statsRow}>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{workshops.length}</div>
            <div style={styles.statLabel}>Workshops</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{totalSeats}</div>
            <div style={styles.statLabel}>Total Seats</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{registrations.length}</div>
            <div style={styles.statLabel}>Registrations</div>
          </div>
        </div>
      </header>

      <main style={styles.container}>
        {statusMessage && <div style={styles.alert}>{statusMessage}</div>}

        <div style={styles.grid}>
          <section>
            <div style={styles.sectionHeader}>
              <h2 style={styles.sectionTitle}>Available Workshops</h2>
              <input
                type="search"
                placeholder="Search workshops..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={styles.searchInput}
              />
            </div>

            <div style={styles.filterRow}>
              {categories.map((cat) => {
                const active = cat === selectedCategory;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    style={{
                      ...styles.chip,
                      ...(active ? styles.chipActive : {}),
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {loading ? (
              <div style={styles.card}>Loading workshops...</div>
            ) : filteredWorkshops.length === 0 ? (
              <div style={styles.card}>No workshops match your filter.</div>
            ) : (
              <div style={styles.cardList}>
                {filteredWorkshops.map((w, i) => {
                  const isSelected = form.workshopTitle === w.title;
                  return (
                    <div
                      key={w._id || w.id || i}
                      style={{
                        ...styles.workshopCard,
                        ...(isSelected ? styles.workshopCardSelected : {}),
                      }}
                    >
                      <div>
                        <span style={styles.categoryTag}>{w.category || 'General'}</span>
                        <h3 style={styles.workshopTitle}>{w.title}</h3>
                        <p style={styles.seatText}>{w.seats ?? 25} seats available</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, workshopTitle: w.title }))}
                        style={{
                          ...styles.selectBtn,
                          ...(isSelected ? styles.selectBtnActive : {}),
                        }}
                      >
                        {isSelected ? 'Selected' : 'Select'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <aside style={styles.sidebar}>
            <div style={styles.card}>
              <h2 style={styles.sectionTitle}>Register Student</h2>
              <p style={styles.cardHint}>Endpoint: {API_BASE}</p>

              <form onSubmit={handleSubmit} style={styles.form}>
                <label style={styles.label}>
                  Student Name
                  <input
                    type="text"
                    required
                    placeholder="e.g. Aarav Patel"
                    value={form.studentName}
                    onChange={(e) => setForm({ ...form, studentName: e.target.value })}
                    style={styles.input}
                  />
                </label>

                <label style={styles.label}>
                  College Email
                  <input
                    type="email"
                    required
                    placeholder="aarav@college.edu"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    style={styles.input}
                  />
                </label>

                <label style={styles.label}>
                  Workshop Track
                  <select
                    value={form.workshopTitle}
                    onChange={(e) => setForm({ ...form, workshopTitle: e.target.value })}
                    style={styles.input}
                  >
                    {workshops.map((w, i) => (
                      <option key={w._id || w.id || i} value={w.title}>
                        {w.title}
                      </option>
                    ))}
                  </select>
                </label>

                <button type="submit" disabled={submitting} style={styles.submitBtn}>
                  {submitting ? 'Submitting...' : 'Submit Registration'}
                </button>
              </form>
            </div>

            {registrations.length > 0 && (
              <div style={{ ...styles.card, marginTop: 18 }}>
                <h3 style={styles.subTitle}>Recent Registrations</h3>
                <ul style={styles.regList}>
                  {registrations.map((r, i) => (
                    <li key={r._id || r.id || i} style={styles.regItem}>
                      <div style={styles.regName}>{r.studentName}</div>
                      <div style={styles.regMeta}>
                        {r.email} · <strong>{r.workshopTitle}</strong>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#f4f6fb',
    color: '#0f172a',
  },
  hero: {
    background: 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 100%)',
    color: '#ffffff',
    padding: '36px 20px 28px',
  },
  heroInner: {
    maxWidth: 1080,
    margin: '0 auto',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 16,
    flexWrap: 'wrap',
  },
  badge: {
    display: 'inline-block',
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    backgroundColor: 'rgba(255,255,255,0.16)',
    padding: '4px 10px',
    borderRadius: 999,
    marginBottom: 10,
  },
  heroTitle: {
    margin: 0,
    fontSize: 30,
    lineHeight: 1.2,
  },
  heroSubtitle: {
    margin: '8px 0 0',
    color: 'rgba(255,255,255,0.85)',
    fontSize: 15,
  },
  apiPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(15,23,42,0.45)',
    border: '1px solid rgba(255,255,255,0.2)',
    padding: '8px 14px',
    borderRadius: 999,
    fontSize: 13,
    fontWeight: 500,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: '50%',
  },
  statsRow: {
    maxWidth: 1080,
    margin: '24px auto 0',
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
    gap: 12,
  },
  statCard: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    border: '1px solid rgba(255,255,255,0.18)',
    borderRadius: 12,
    padding: '14px 16px',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 700,
  },
  statLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.82)',
  },
  container: {
    maxWidth: 1080,
    margin: '24px auto',
    padding: '0 20px 40px',
  },
  alert: {
    backgroundColor: '#eff6ff',
    border: '1px solid #bfdbfe',
    color: '#1e3a8a',
    padding: '12px 16px',
    borderRadius: 10,
    marginBottom: 20,
    fontSize: 14,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: 24,
    alignItems: 'start',
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  sectionTitle: {
    margin: 0,
    fontSize: 20,
  },
  searchInput: {
    padding: '8px 12px',
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    backgroundColor: '#fff',
    minWidth: 200,
    fontSize: 14,
  },
  filterRow: {
    display: 'flex',
    gap: 8,
    flexWrap: 'wrap',
    marginBottom: 14,
  },
  chip: {
    padding: '6px 12px',
    borderRadius: 999,
    border: '1px solid #cbd5e1',
    backgroundColor: '#fff',
    color: '#334155',
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 500,
  },
  chipActive: {
    backgroundColor: '#1d4ed8',
    borderColor: '#1d4ed8',
    color: '#fff',
  },
  cardList: {
    display: 'grid',
    gap: 12,
  },
  workshopCard: {
    backgroundColor: '#fff',
    border: '1px solid #e2e8f0',
    borderRadius: 14,
    padding: 18,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 14,
    boxShadow: '0 2px 8px rgba(15,23,42,0.04)',
  },
  workshopCardSelected: {
    borderColor: '#1d4ed8',
    boxShadow: '0 0 0 2px rgba(29,78,216,0.14)',
  },
  categoryTag: {
    display: 'inline-block',
    fontSize: 11,
    fontWeight: 700,
    textTransform: 'uppercase',
    color: '#1d4ed8',
    backgroundColor: '#dbeafe',
    padding: '3px 8px',
    borderRadius: 6,
  },
  workshopTitle: {
    margin: '8px 0 4px',
    fontSize: 17,
  },
  seatText: {
    margin: 0,
    color: '#64748b',
    fontSize: 13,
  },
  selectBtn: {
    padding: '9px 14px',
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    backgroundColor: '#f8fafc',
    color: '#0f172a',
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: 13,
  },
  selectBtnActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
    color: '#fff',
  },
  sidebar: {
    position: 'sticky',
    top: 20,
  },
  card: {
    backgroundColor: '#fff',
    border: '1px solid #e2e8f0',
    borderRadius: 14,
    padding: 20,
    boxShadow: '0 2px 8px rgba(15,23,42,0.04)',
  },
  cardHint: {
    margin: '6px 0 16px',
    fontSize: 12,
    color: '#64748b',
    wordBreak: 'break-all',
  },
  form: {
    display: 'grid',
    gap: 14,
  },
  label: {
    display: 'grid',
    gap: 6,
    fontSize: 13,
    fontWeight: 600,
    color: '#334155',
  },
  input: {
    padding: '10px 12px',
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    fontSize: 14,
    backgroundColor: '#fff',
  },
  submitBtn: {
    marginTop: 4,
    padding: '12px 16px',
    borderRadius: 10,
    border: 'none',
    backgroundColor: '#1d4ed8',
    color: '#fff',
    fontWeight: 600,
    fontSize: 14,
    cursor: 'pointer',
  },
  subTitle: {
    margin: '0 0 12px',
    fontSize: 16,
  },
  regList: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'grid',
    gap: 10,
  },
  regItem: {
    padding: '10px 12px',
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
  },
  regName: {
    fontWeight: 600,
    fontSize: 14,
  },
  regMeta: {
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
  },
};