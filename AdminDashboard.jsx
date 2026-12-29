import React, { useState } from 'react';
import {
  LayoutDashboard,
  Sparkles,
  Award,
  Wallet,
  ClipboardCheck,
  Newspaper,
  Briefcase,
  Calendar,
  Images,
  Users,
  MapPin,
  ClipboardList,
  Settings,
  LogOut,
  ExternalLink,
  Cloud,
  CloudOff,
  RefreshCw,
  Plus,
  Trash2,
  Edit3,
  Save,
  Download,
  Printer,
  Menu,
  X,
  Check,
  Upload,
} from 'lucide-react';
import PhotoUploader from './PhotoUploader';
import {
  PROGRAM_CATEGORIES,
  GALLERY_CATEGORIES,
  NEWS_CATEGORIES,
  DEFAULT_DATA,
} from './defaultData';

const formatRp = (n) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(n) || 0);

const downloadCSV = (filename, rows) => {
  const csv = rows
    .map((r) =>
      r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')
    )
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const ADMIN_TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'hero', label: 'Foto Utama & Hero', icon: Sparkles },
  { id: 'sambutan', label: 'Sambutan & Pimpinan', icon: Award },
  { id: 'keuangan', label: 'Keuangan KKNT', icon: Wallet },
  { id: 'absensi', label: 'Daftar Hadir / Absensi', icon: ClipboardCheck },
  { id: 'berita', label: 'Berita & Artikel', icon: Newspaper },
  { id: 'program', label: 'Program Kerja', icon: Briefcase },
  { id: 'kegiatan', label: 'Kegiatan', icon: Calendar },
  { id: 'galeri', label: 'Galeri Media', icon: Images },
  { id: 'anggota', label: 'Anggota Kelompok', icon: Users },
  { id: 'desa', label: 'Profil Desa Cibeber', icon: MapPin },
  { id: 'notulen', label: 'Notulen & Inventaris', icon: ClipboardList },
  { id: 'pengaturan', label: 'Pengaturan & Backup', icon: Settings },
];

export default function AdminDashboard({
  data,
  updateData,
  syncStatus,
  isSupabaseConfigured,
  onReloadCloud,
  onLogout,
  onBackPublic,
  showToast,
  userEmail,
}) {
  const [tab, setTab] = useState('dashboard');
  const [mobileMenu, setMobileMenu] = useState(false);

  // Finance states
  const [txForm, setTxForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    type: 'pemasukan',
    category: 'Iuran Anggota',
    description: '',
    amount: '',
    pic: 'Tina (Bendahara)',
  });

  // Attendance states
  const [attForm, setAttForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    title: '',
    notes: '',
    records: Object.fromEntries(data.members.map((m) => [m.id, 'Hadir'])),
  });

  // News states
  const [newsEditId, setNewsEditId] = useState(null);
  const [newsForm, setNewsForm] = useState({
    title: '',
    category: 'Kegiatan',
    date: new Date().toISOString().slice(0, 10),
    author: 'Tim PDD KKNT 37',
    excerpt: '',
    content: '',
    photoUrl: '',
  });

  // Program states
  const [progEditId, setProgEditId] = useState(null);
  const [progForm, setProgForm] = useState({
    title: '',
    category: PROGRAM_CATEGORIES[0],
    status: 'Direncanakan',
    target: '',
    pic: '',
    summary: '',
    description: '',
    photoUrl: '',
  });

  // Activity states
  const [actEditId, setActEditId] = useState(null);
  const [actForm, setActForm] = useState({
    title: '',
    date: new Date().toISOString().slice(0, 10),
    location: 'Desa Cibeber',
    status: 'Terjadwal',
    description: '',
    photoUrl: '',
  });

  // Gallery states
  const [galForm, setGalForm] = useState({
    title: '',
    category: GALLERY_CATEGORIES[0],
    date: new Date().toISOString().slice(0, 10),
    caption: '',
    photoUrl: '',
  });

  // Member edit states
  const [memEditId, setMemEditId] = useState(null);
  const [memForm, setMemForm] = useState({
    name: '',
    role: '',
    division: 'Pengurus Inti',
    studyProgram: 'UNIK Cipasung',
    bio: '',
    photoUrl: '',
  });

  // Notes & Inventory states
  const [noteForm, setNoteForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    title: '',
    pic: 'Intan (Sekretaris)',
    content: '',
  });
  const [invForm, setInvForm] = useState({
    item: '',
    qty: '1 Buah',
    condition: 'Baik',
    pic: 'Rafa & Zami (Logistik)',
  });

  // Computed Finance Metrics
  const totalIn = (data.finance.transactions || [])
    .filter((t) => t.type === 'pemasukan')
    .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const totalOut = (data.finance.transactions || [])
    .filter((t) => t.type === 'pengeluaran')
    .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const balance = totalIn - totalOut;
  const duesLunasCount = data.members.filter(
    (m) => data.finance.memberDues?.[m.id]?.status === 'Lunas'
  ).length;

  // Computed Attendance Metrics
  const sessions = data.attendance.sessions || [];
  const memberStats = data.members.map((m) => {
    let hadir = 0,
      izin = 0,
      sakit = 0,
      alpha = 0;
    sessions.forEach((s) => {
      const st = s.records?.[m.id];
      if (st === 'Hadir') hadir++;
      else if (st === 'Izin') izin++;
      else if (st === 'Sakit') sakit++;
      else if (st === 'Alpha') alpha++;
    });
    const pct = sessions.length ? Math.round((hadir / sessions.length) * 100) : 0;
    return { ...m, hadir, izin, sakit, alpha, pct };
  });

  // Handlers
  function handleAddTransaction(e) {
    e.preventDefault();
    if (!txForm.description.trim() || !txForm.amount) return;
    const item = {
      id: 'tx_' + Date.now(),
      ...txForm,
      amount: Number(txForm.amount),
    };
    updateData((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        transactions: [item, ...(prev.finance.transactions || [])],
      },
    }));
    setTxForm({
      ...txForm,
      description: '',
      amount: '',
    });
    showToast('Transaksi kas berhasil dicatat & disimpan.');
  }

  function handleDuesChange(memberId, status) {
    const target = Number(data.finance.duesTarget) || 150000;
    const paid =
      status === 'Lunas'
        ? target
        : status === 'Cicil'
        ? Math.round(target / 2)
        : 0;
    updateData((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        memberDues: {
          ...(prev.finance.memberDues || {}),
          [memberId]: { paid, status },
        },
      },
    }));
    showToast(`Status iuran diperbarui ke ${status}.`);
  }

  function handleDuesAmountChange(memberId, amountVal) {
    const num = Math.max(0, Number(amountVal) || 0);
    const target = Number(data.finance.duesTarget) || 150000;
    const status = num >= target ? 'Lunas' : num > 0 ? 'Cicil' : 'Belum Lunas';
    updateData((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        memberDues: {
          ...(prev.finance.memberDues || {}),
          [memberId]: { paid: num, status },
        },
      },
    }));
  }

  function handleAddAttendance(e) {
    e.preventDefault();
    if (!attForm.title.trim()) return;
    const newSession = {
      id: 'att_' + Date.now(),
      date: attForm.date,
      title: attForm.title,
      notes: attForm.notes,
      records: { ...attForm.records },
    };
    updateData((prev) => ({
      ...prev,
      attendance: {
        sessions: [newSession, ...(prev.attendance.sessions || [])],
      },
    }));
    setAttForm({
      date: new Date().toISOString().slice(0, 10),
      title: '',
      notes: '',
      records: Object.fromEntries(data.members.map((m) => [m.id, 'Hadir'])),
    });
    showToast('Sesi daftar hadir berhasil disimpan.');
  }

  function handleSaveNews(e) {
    e.preventDefault();
    if (!newsForm.title.trim()) return;
    if (newsEditId) {
      updateData((prev) => ({
        ...prev,
        articles: prev.articles.map((a) =>
          a.id === newsEditId ? { ...a, ...newsForm } : a
        ),
      }));
      showToast('Berita berhasil diperbarui.');
    } else {
      updateData((prev) => ({
        ...prev,
        articles: [{ id: 'art_' + Date.now(), ...newsForm }, ...prev.articles],
      }));
      showToast('Berita baru berhasil diterbitkan.');
    }
    setNewsEditId(null);
    setNewsForm({
      title: '',
      category: 'Kegiatan',
      date: new Date().toISOString().slice(0, 10),
      author: 'Tim PDD KKNT 37',
      excerpt: '',
      content: '',
      photoUrl: '',
    });
  }

  function handleSaveProgram(e) {
    e.preventDefault();
    if (!progForm.title.trim()) return;
    if (progEditId) {
      updateData((prev) => ({
        ...prev,
        programs: prev.programs.map((p) =>
          p.id === progEditId ? { ...p, ...progForm } : p
        ),
      }));
      showToast('Program kerja diperbarui.');
    } else {
      updateData((prev) => ({
        ...prev,
        programs: [{ id: 'prog_' + Date.now(), ...progForm }, ...prev.programs],
      }));
      showToast('Program kerja berhasil ditambahkan.');
    }
    setProgEditId(null);
    setProgForm({
      title: '',
      category: PROGRAM_CATEGORIES[0],
      status: 'Direncanakan',
      target: '',
      pic: '',
      summary: '',
      description: '',
      photoUrl: '',
    });
  }

  function handleSaveActivity(e) {
    e.preventDefault();
    if (!actForm.title.trim()) return;
    if (actEditId) {
      updateData((prev) => ({
        ...prev,
        activities: prev.activities.map((a) =>
          a.id === actEditId ? { ...a, ...actForm } : a
        ),
      }));
      showToast('Agenda kegiatan diperbarui.');
    } else {
      updateData((prev) => ({
        ...prev,
        activities: [{ id: 'act_' + Date.now(), ...actForm }, ...prev.activities],
      }));
      showToast('Kegiatan berhasil ditambahkan.');
    }
    setActEditId(null);
    setActForm({
      title: '',
      date: new Date().toISOString().slice(0, 10),
      location: 'Desa Cibeber',
      status: 'Terjadwal',
      description: '',
      photoUrl: '',
    });
  }

  function handleSaveGallery(e) {
    e.preventDefault();
    if (!galForm.title.trim() || !galForm.photoUrl) {
      showToast('Judul dan foto wajib diisi.', 'error');
      return;
    }
    updateData((prev) => ({
      ...prev,
      galleries: [{ id: 'gal_' + Date.now(), ...galForm }, ...prev.galleries],
    }));
    setGalForm({
      title: '',
      category: GALLERY_CATEGORIES[0],
      date: new Date().toISOString().slice(0, 10),
      caption: '',
      photoUrl: '',
    });
    showToast('Dokumentasi berhasil ditambahkan ke galeri.');
  }

  function handleSaveMember(e) {
    e.preventDefault();
    if (!memForm.name.trim()) return;
    if (memEditId) {
      updateData((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === memEditId ? { ...m, ...memForm } : m
        ),
      }));
      showToast('Data anggota diperbarui.');
    } else {
      const newId = 'm_' + Date.now();
      updateData((prev) => ({
        ...prev,
        members: [...prev.members, { id: newId, ...memForm }],
        finance: {
          ...prev.finance,
          memberDues: {
            ...(prev.finance.memberDues || {}),
            [newId]: { paid: 0, status: 'Belum Lunas' },
          },
        },
      }));
      showToast('Anggota baru ditambahkan.');
    }
    setMemEditId(null);
    setMemForm({
      name: '',
      role: '',
      division: 'Pengurus Inti',
      studyProgram: 'UNIK Cipasung',
      bio: '',
      photoUrl: '',
    });
  }

  function handleDeleteMember(id, name) {
    if (data.members.length <= 1) {
      showToast('Minimal harus ada 1 anggota dalam struktur.', 'error');
      return;
    }
    if (!window.confirm(`Hapus anggota "${name}" dari struktur kelompok?`)) return;
    updateData((prev) => {
      const nextDues = { ...(prev.finance.memberDues || {}) };
      delete nextDues[id];
      return {
        ...prev,
        members: prev.members.filter((m) => m.id !== id),
        finance: {
          ...prev.finance,
          memberDues: nextDues,
        },
      };
    });
    if (memEditId === id) {
      setMemEditId(null);
    }
    showToast(`Anggota ${name} berhasil dihapus.`);
  }

  function handleExportJSON() {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-portal-kknt37-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('File backup JSON berhasil diunduh.');
  }

  function handleImportJSON(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!parsed.settings || !parsed.members) {
          throw new Error('Format tidak sesuai');
        }
        updateData(() => parsed);
        showToast('Backup berhasil dipulihkan & disinkronkan!');
      } catch {
        showToast('File backup JSON tidak valid.', 'error');
      }
    };
    reader.readAsText(file);
  }

  const chartItems = [
    { label: 'Anggota', count: data.members.length },
    { label: 'Proker', count: data.programs.length },
    { label: 'Kegiatan', count: data.activities.length },
    { label: 'Berita', count: data.articles.length },
    { label: 'Galeri', count: data.galleries.length },
    { label: 'Absensi', count: sessions.length },
  ];
  const maxChart = Math.max(1, ...chartItems.map((c) => c.count));

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Top Bar */}
      <div className="md:hidden no-print bg-[#0A361C] text-white px-4 py-3 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setMobileMenu(!mobileMenu)}
            className="p-1.5 rounded-lg bg-white/10"
          >
            {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="font-bold text-sm">Admin KKNT 37</span>
        </div>
        <button
          onClick={onBackPublic}
          className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#C9A227] text-[#0A361C]"
        >
          Lihat Web
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileMenu ? 'fixed inset-0 z-50 flex' : 'hidden md:flex'
        } no-print w-72 bg-[#0A361C] text-white flex-col shrink-0 md:sticky md:top-0 md:h-screen`}
      >
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div className="w-full">
            <div className="bg-white rounded-xl p-2 flex items-center justify-center">
              <img
                src={data.settings.logoUrl || DEFAULT_DATA.settings.logoUrl}
                alt="Logo KKNT 37"
                className="h-9 object-contain"
              />
            </div>
            <p className="text-[11px] text-[#C9A227] font-bold uppercase tracking-widest mt-2.5 text-center">
              Panel Administrator
            </p>
            {userEmail && (
              <p className="text-[11px] text-white/60 text-center truncate mt-0.5">
                {userEmail}
              </p>
            )}
          </div>
          {mobileMenu && (
            <button
              onClick={() => setMobileMenu(false)}
              className="ml-2 p-2 rounded-lg bg-white/10 md:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Cloud Sync Badge */}
        <div className="px-4 py-2.5 border-b border-white/10 bg-black/20 flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            {isSupabaseConfigured ? (
              <Cloud className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <CloudOff className="w-3.5 h-3.5 text-amber-300" />
            )}
            {syncStatus === 'saving'
              ? 'Menyimpan ke Cloud...'
              : syncStatus === 'error'
              ? 'Gagal Sinkron Cloud'
              : isSupabaseConfigured
              ? 'Tersinkron Online ✓'
              : 'Mode Lokal Browser'}
          </span>
          {isSupabaseConfigured && (
            <button
              onClick={onReloadCloud}
              title="Muat ulang dari Supabase"
              className="p-1 rounded hover:bg-white/10 text-white/80"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {ADMIN_TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setMobileMenu(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition text-left ${
                  active
                    ? 'bg-[#168A45] text-white shadow'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1.5">
          <button
            onClick={onBackPublic}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white/90 bg-white/10 hover:bg-white/20"
          >
            <ExternalLink className="w-4 h-4 text-[#C9A227]" />
            Lihat Website Publik
          </button>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-red-300 hover:bg-red-500/20"
          >
            <LogOut className="w-4 h-4" />
            Keluar Admin
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
        {/* TAB 1: DASHBOARD */}
        {tab === 'dashboard' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Dashboard Administrator KKNT 37
              </h1>
              <p className="text-sm text-slate-500">
                Semua perubahan yang Anda simpan di sini langsung tampil di portal publik Desa Cibeber.
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <p className="text-xs text-slate-500 font-medium">Saldo Kas KKNT</p>
                <p className="text-2xl font-extrabold text-[#0F4C28] mt-1">
                  {formatRp(balance)}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Iuran Lunas: {duesLunasCount}/{data.members.length} anggota
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <p className="text-xs text-slate-500 font-medium">Program Kerja</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">
                  {data.programs.length}
                </p>
                <p className="text-[11px] text-emerald-600 mt-1">
                  {data.programs.filter((p) => p.status === 'Selesai').length} selesai •{' '}
                  {data.programs.filter((p) => p.status === 'Berjalan').length} berjalan
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <p className="text-xs text-slate-500 font-medium">Berita & Galeri</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">
                  {data.articles.length + data.galleries.length}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {data.articles.length} berita • {data.galleries.length} dokumentasi
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <p className="text-xs text-slate-500 font-medium">Sesi Daftar Hadir</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">
                  {sessions.length}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Total {data.members.length} anggota aktif
                </p>
              </div>
            </div>

            {/* Visual Bar Summary */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900 mb-5">
                Ringkasan Data Portal
              </h2>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-4 items-end h-44 pt-4">
                {chartItems.map((c) => {
                  const hPct = Math.max(12, Math.round((c.count / maxChart) * 100));
                  return (
                    <div key={c.label} className="flex flex-col items-center h-full justify-end">
                      <span className="text-xs font-bold text-[#0F4C28] mb-1">
                        {c.count}
                      </span>
                      <div
                        style={{ height: `${hPct}%` }}
                        className="w-full max-w-[44px] rounded-t-xl bg-gradient-to-t from-[#0F4C28] to-[#168A45] transition-all"
                      />
                      <span className="text-[11px] text-slate-500 font-medium mt-2">
                        {c.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Shortcut Buttons */}
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { id: 'hero', title: 'Ganti Foto Kebersamaan Awal', desc: 'Upload 3 foto estetik tim di halaman beranda' },
                { id: 'sambutan', title: 'Edit Kepala Desa & DPL', desc: 'Ubah nama, foto, dan teks sambutan resmi' },
                { id: 'keuangan', title: 'Catat Kas & Iuran Anggota', desc: 'Kelola pemasukan, pengeluaran, & export CSV' },
              ].map((q) => (
                <button
                  key={q.id}
                  onClick={() => setTab(q.id)}
                  className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-[#168A45] text-left transition shadow-sm"
                >
                  <p className="font-bold text-sm text-[#0F4C28]">{q.title}</p>
                  <p className="text-xs text-slate-500 mt-1">{q.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: HERO & FOTO KEBERSAMAAN */}
        {tab === 'hero' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Foto Utama & Tampilan Awal (Hero)
              </h1>
              <p className="text-sm text-slate-500">
                Unggah foto kebersamaan tim KKNT 37 agar halaman depan tampil hangat, estetik, dan berkelas.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-5">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Judul Besar Hero
                  </label>
                  <input
                    value={data.settings.heroTitle}
                    onChange={(e) =>
                      updateData((p) => ({
                        ...p,
                        settings: { ...p.settings, heroTitle: e.target.value },
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kutipan Kebersamaan
                  </label>
                  <input
                    value={data.settings.heroQuote}
                    onChange={(e) =>
                      updateData((p) => ({
                        ...p,
                        settings: { ...p.settings, heroQuote: e.target.value },
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Deskripsi Pengantar Hero
                </label>
                <textarea
                  rows={3}
                  value={data.settings.heroDescription}
                  onChange={(e) =>
                    updateData((p) => ({
                      ...p,
                      settings: { ...p.settings, heroDescription: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid md:grid-cols-3 gap-6 pt-3 border-t border-slate-100">
                <div className="space-y-3">
                  <PhotoUploader
                    label="Foto Kebersamaan Utama (Bingkai Besar)"
                    value={data.settings.heroMainPhoto}
                    onChange={(url) =>
                      updateData((p) => ({
                        ...p,
                        settings: { ...p.settings, heroMainPhoto: url },
                      }))
                    }
                  />
                  <input
                    value={data.settings.heroMainCaption}
                    onChange={(e) =>
                      updateData((p) => ({
                        ...p,
                        settings: { ...p.settings, heroMainCaption: e.target.value },
                      }))
                    }
                    placeholder="Keterangan Foto Utama"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>

                <div className="space-y-3">
                  <PhotoUploader
                    label="Foto Momen Kebersamaan #2"
                    value={data.settings.heroPhoto2}
                    onChange={(url) =>
                      updateData((p) => ({
                        ...p,
                        settings: { ...p.settings, heroPhoto2: url },
                      }))
                    }
                  />
                  <input
                    value={data.settings.heroCaption2}
                    onChange={(e) =>
                      updateData((p) => ({
                        ...p,
                        settings: { ...p.settings, heroCaption2: e.target.value },
                      }))
                    }
                    placeholder="Keterangan Foto #2"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>

                <div className="space-y-3">
                  <PhotoUploader
                    label="Foto Momen Kebersamaan #3"
                    value={data.settings.heroPhoto3}
                    onChange={(url) =>
                      updateData((p) => ({
                        ...p,
                        settings: { ...p.settings, heroPhoto3: url },
                      }))
                    }
                  />
                  <input
                    value={data.settings.heroCaption3}
                    onChange={(e) =>
                      updateData((p) => ({
                        ...p,
                        settings: { ...p.settings, heroCaption3: e.target.value },
                      }))
                    }
                    placeholder="Keterangan Foto #3"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SAMBUTAN & PIMPINAN */}
        {tab === 'sambutan' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                Sambutan Kepala Desa, DPL, & Ketua Kelompok
              </h1>
              <p className="text-sm text-slate-500">
                Edit nama lengkap, jabatan, isi sambutan, serta upload foto asli langsung dari galeri Anda.
              </p>
            </div>

            {[
              { key: 'kepalaDesa', title: '1. Kepala Desa Cibeber' },
              { key: 'dpl', title: '2. Dosen Pembimbing Lapangan (DPL)' },
              { key: 'ketua', title: '3. Ketua Kelompok 37' },
            ].map(({ key, title }) => {
              const person = data.leaders[key];
              return (
                <div
                  key={key}
                  className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4"
                >
                  <h2 className="text-sm font-bold text-[#0F4C28] uppercase tracking-wider">
                    {title}
                  </h2>
                  <PhotoUploader
                    label={`Foto ${title}`}
                    value={person.photoUrl}
                    onChange={(url) =>
                      updateData((p) => ({
                        ...p,
                        leaders: {
                          ...p.leaders,
                          [key]: { ...p.leaders[key], photoUrl: url },
                        },
                      }))
                    }
                  />
                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nama Lengkap & Gelar
                      </label>
                      <input
                        value={person.name}
                        onChange={(e) =>
                          updateData((p) => ({
                            ...p,
                            leaders: {
                              ...p.leaders,
                              [key]: { ...p.leaders[key], name: e.target.value },
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Jabatan
                      </label>
                      <input
                        value={person.role}
                        onChange={(e) =>
                          updateData((p) => ({
                            ...p,
                            leaders: {
                              ...p.leaders,
                              [key]: { ...p.leaders[key], role: e.target.value },
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Instansi / Keterangan
                      </label>
                      <input
                        value={person.institution}
                        onChange={(e) =>
                          updateData((p) => ({
                            ...p,
                            leaders: {
                              ...p.leaders,
                              [key]: {
                                ...p.leaders[key],
                                institution: e.target.value,
                              },
                            },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Isi Sambutan
                    </label>
                    <textarea
                      rows={3}
                      value={person.greeting}
                      onChange={(e) =>
                        updateData((p) => ({
                          ...p,
                          leaders: {
                            ...p.leaders,
                            [key]: { ...p.leaders[key], greeting: e.target.value },
                          },
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 4: KEUANGAN KKNT */}
        {tab === 'keuangan' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">
                  Keuangan & Buku Kas KKNT 37
                </h1>
                <p className="text-sm text-slate-500">
                  Kelola pemasukan, pengeluaran, kontrol iuran anggota, dan cetak laporan keuangan.
                </p>
              </div>
              <div className="no-print flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    downloadCSV('laporan-kas-kknt37.csv', [
                      ['Tanggal', 'Jenis', 'Kategori', 'Uraian', 'PJ', 'Nominal'],
                      ...(data.finance.transactions || []).map((t) => [
                        t.date,
                        t.type,
                        t.category,
                        t.description,
                        t.pic,
                        t.amount,
                      ]),
                    ])
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold hover:bg-slate-50"
                >
                  <Download className="w-4 h-4" /> Export CSV
                </button>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F4C28] text-white text-xs font-semibold hover:bg-[#168A45]"
                >
                  <Printer className="w-4 h-4" /> Cetak Laporan
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-slate-200">
                <p className="text-xs text-slate-500">Total Pemasukan</p>
                <p className="text-xl font-extrabold text-emerald-700 mt-1">
                  {formatRp(totalIn)}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-slate-200">
                <p className="text-xs text-slate-500">Total Pengeluaran</p>
                <p className="text-xl font-extrabold text-red-600 mt-1">
                  {formatRp(totalOut)}
                </p>
              </div>
              <div className="bg-[#0F4C28] text-white rounded-2xl p-5">
                <p className="text-xs text-white/75">Saldo Akhir Kas</p>
                <p className="text-xl font-extrabold text-[#C9A227] mt-1">
                  {formatRp(balance)}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-slate-200">
                <p className="text-xs text-slate-500">Iuran Anggota Lunas</p>
                <p className="text-xl font-extrabold text-slate-900 mt-1">
                  {duesLunasCount} / {data.members.length}
                </p>
              </div>
            </div>

            {/* Form Catat Transaksi */}
            <form
              onSubmit={handleAddTransaction}
              className="no-print bg-white rounded-2xl p-6 border border-slate-200 space-y-4"
            >
              <h2 className="text-sm font-bold text-[#0F4C28]">
                Catat Transaksi Kas Baru
              </h2>
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  type="date"
                  required
                  value={txForm.date}
                  onChange={(e) => setTxForm({ ...txForm, date: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <select
                  value={txForm.type}
                  onChange={(e) => setTxForm({ ...txForm, type: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  <option value="pemasukan">Pemasukan (+)</option>
                  <option value="pengeluaran">Pengeluaran (-)</option>
                </select>
                <input
                  required
                  value={txForm.category}
                  onChange={(e) => setTxForm({ ...txForm, category: e.target.value })}
                  placeholder="Kategori (mis. Iuran, Konsumsi, Proker)"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  required
                  value={txForm.description}
                  onChange={(e) =>
                    setTxForm({ ...txForm, description: e.target.value })
                  }
                  placeholder="Uraian / Keterangan Transaksi"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm sm:col-span-2"
                />
                <input
                  type="number"
                  required
                  min="0"
                  value={txForm.amount}
                  onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
                  placeholder="Nominal (Rp)"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  value={txForm.pic}
                  onChange={(e) => setTxForm({ ...txForm, pic: e.target.value })}
                  placeholder="Penanggung Jawab"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm w-full sm:w-64"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F4C28] text-white text-sm font-semibold hover:bg-[#168A45]"
                >
                  <Plus className="w-4 h-4" /> Simpan Transaksi
                </button>
              </div>
            </form>

            {/* Tabel Buku Kas */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Kategori & Uraian</th>
                    <th className="px-4 py-3">PJ</th>
                    <th className="px-4 py-3 text-right">Nominal</th>
                    <th className="px-4 py-3 text-right no-print">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data.finance.transactions || []).map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                        {t.date}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold mr-2 ${
                            t.type === 'pemasukan'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {t.category}
                        </span>
                        <span className="font-medium text-slate-900">
                          {t.description}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{t.pic}</td>
                      <td
                        className={`px-4 py-3 text-right font-bold whitespace-nowrap ${
                          t.type === 'pemasukan' ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {t.type === 'pemasukan' ? '+' : '-'} {formatRp(t.amount)}
                      </td>
                      <td className="px-4 py-3 text-right no-print">
                        <button
                          onClick={() => {
                            updateData((prev) => ({
                              ...prev,
                              finance: {
                                ...prev.finance,
                                transactions: prev.finance.transactions.filter(
                                  (x) => x.id !== t.id
                                ),
                              },
                            }));
                            showToast('Transaksi dihapus.');
                          }}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Kontrol Iuran Anggota */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Kontrol Iuran 12 Anggota KKNT 37
                  </h2>
                  <p className="text-xs text-slate-500">
                    Klik cepat status atau ubah nominal terbayar masing-masing anggota.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-600">Target Iuran (Rp):</span>
                  <input
                    type="number"
                    value={data.finance.duesTarget}
                    onChange={(e) =>
                      updateData((prev) => ({
                        ...prev,
                        finance: {
                          ...prev.finance,
                          duesTarget: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 font-bold"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {data.members.map((m) => {
                  const due = data.finance.memberDues?.[m.id] || {
                    paid: 0,
                    status: 'Belum Lunas',
                  };
                  return (
                    <div
                      key={m.id}
                      className="rounded-xl border border-slate-200 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-bold text-sm text-slate-900">{m.name}</p>
                          <p className="text-[11px] text-slate-500">{m.role}</p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            due.status === 'Lunas'
                              ? 'bg-emerald-100 text-emerald-800'
                              : due.status === 'Cicil'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {due.status}
                        </span>
                      </div>
                      <input
                        type="number"
                        value={due.paid}
                        onChange={(e) => handleDuesAmountChange(m.id, e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                        placeholder="Nominal dibayar"
                      />
                      <div className="grid grid-cols-3 gap-1.5 no-print">
                        {['Lunas', 'Cicil', 'Belum Lunas'].map((st) => (
                          <button
                            key={st}
                            onClick={() => handleDuesChange(m.id, st)}
                            className={`py-1 rounded-lg text-[10px] font-bold border transition ${
                              due.status === st
                                ? 'bg-[#0F4C28] text-white border-[#0F4C28]'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {st === 'Belum Lunas' ? 'Belum' : st}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: ABSENSI / DAFTAR HADIR */}
        {tab === 'absensi' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">
                  Daftar Hadir & Rekap Absensi
                </h1>
                <p className="text-sm text-slate-500">
                  Catat kehadiran rapat, piket posko, atau kegiatan lapangan seluruh anggota.
                </p>
              </div>
              <button
                onClick={() =>
                  downloadCSV('rekap-absensi-kknt37.csv', [
                    ['Nama', 'Jabatan', 'Hadir', 'Izin', 'Sakit', 'Alpha', 'Persentase'],
                    ...memberStats.map((m) => [
                      m.name,
                      m.role,
                      m.hadir,
                      m.izin,
                      m.sakit,
                      m.alpha,
                      `${m.pct}%`,
                    ]),
                  ])
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold hover:bg-slate-50"
              >
                <Download className="w-4 h-4" /> Export Rekap CSV
              </button>
            </div>

            {/* Form Input Sesi Absensi */}
            <form
              onSubmit={handleAddAttendance}
              className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#0F4C28]">
                  Input Sesi Daftar Hadir Baru
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setAttForm((prev) => ({
                      ...prev,
                      records: Object.fromEntries(
                        data.members.map((m) => [m.id, 'Hadir'])
                      ),
                    }))
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100"
                >
                  <Check className="w-3.5 h-3.5" /> Tandai Semua Hadir
                </button>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  type="date"
                  required
                  value={attForm.date}
                  onChange={(e) => setAttForm({ ...attForm, date: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <input
                  required
                  value={attForm.title}
                  onChange={(e) => setAttForm({ ...attForm, title: e.target.value })}
                  placeholder="Nama Kegiatan / Rapat / Piket"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm sm:col-span-2"
                />
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {data.members.map((m) => {
                  const val = attForm.records[m.id] || 'Hadir';
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200"
                    >
                      <span className="text-xs font-bold text-slate-800 truncate pr-2">
                        {m.name}
                      </span>
                      <select
                        value={val}
                        onChange={(e) =>
                          setAttForm((prev) => ({
                            ...prev,
                            records: { ...prev.records, [m.id]: e.target.value },
                          }))
                        }
                        className="px-2 py-1 rounded-lg border border-slate-300 text-xs font-semibold"
                      >
                        <option value="Hadir">Hadir</option>
                        <option value="Izin">Izin</option>
                        <option value="Sakit">Sakit</option>
                        <option value="Alpha">Alpha</option>
                      </select>
                    </div>
                  );
                })}
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F4C28] text-white text-sm font-semibold hover:bg-[#168A45]"
              >
                <Save className="w-4 h-4" /> Simpan Daftar Hadir
              </button>
            </form>

            {/* Rekap Persentase Anggota */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                Rekap Kehadiran ({sessions.length} Sesi Tercatat)
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {memberStats.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-200 p-3.5 space-y-2"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-sm text-slate-900">{m.name}</span>
                      <span className="text-xs font-extrabold text-[#0F4C28]">
                        {m.pct}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        style={{ width: `${m.pct}%` }}
                        className="h-full bg-[#168A45] rounded-full"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      H: {m.hadir} • I: {m.izin} • S: {m.sakit} • A: {m.alpha}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Riwayat Sesi */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-3">
              <h2 className="text-base font-bold text-slate-900">Riwayat Sesi Absensi</h2>
              {sessions.map((s) => {
                const countHadir = Object.values(s.records || {}).filter(
                  (v) => v === 'Hadir'
                ).length;
                return (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200"
                  >
                    <div>
                      <p className="font-bold text-sm text-slate-900">{s.title}</p>
                      <p className="text-xs text-slate-500">
                        {s.date} • Hadir: {countHadir}/{data.members.length} anggota
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        updateData((prev) => ({
                          ...prev,
                          attendance: {
                            sessions: prev.attendance.sessions.filter(
                              (x) => x.id !== s.id
                            ),
                          },
                        }));
                        showToast('Sesi absensi dihapus.');
                      }}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 6: BERITA */}
        {tab === 'berita' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-slate-900">
              Manajemen Berita & Artikel
            </h1>
            <form
              onSubmit={handleSaveNews}
              className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4"
            >
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  required
                  value={newsForm.title}
                  onChange={(e) =>
                    setNewsForm({ ...newsForm, title: e.target.value })
                  }
                  placeholder="Judul Berita"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm sm:col-span-2"
                />
                <select
                  value={newsForm.category}
                  onChange={(e) =>
                    setNewsForm({ ...newsForm, category: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  {NEWS_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="date"
                  value={newsForm.date}
                  onChange={(e) =>
                    setNewsForm({ ...newsForm, date: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <input
                  value={newsForm.author}
                  onChange={(e) =>
                    setNewsForm({ ...newsForm, author: e.target.value })
                  }
                  placeholder="Penulis"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <input
                required
                value={newsForm.excerpt}
                onChange={(e) =>
                  setNewsForm({ ...newsForm, excerpt: e.target.value })
                }
                placeholder="Ringkasan singkat berita"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <textarea
                required
                rows={4}
                value={newsForm.content}
                onChange={(e) =>
                  setNewsForm({ ...newsForm, content: e.target.value })
                }
                placeholder="Isi berita lengkap..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <PhotoUploader
                label="Foto Thumbnail Berita"
                value={newsForm.photoUrl}
                onChange={(url) => setNewsForm({ ...newsForm, photoUrl: url })}
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F4C28] text-white text-sm font-semibold hover:bg-[#168A45]"
                >
                  <Save className="w-4 h-4" />{' '}
                  {newsEditId ? 'Simpan Perubahan' : 'Terbitkan Berita'}
                </button>
                {newsEditId && (
                  <button
                    type="button"
                    onClick={() => {
                      setNewsEditId(null);
                      setNewsForm({
                        title: '',
                        category: 'Kegiatan',
                        date: new Date().toISOString().slice(0, 10),
                        author: 'Tim PDD KKNT 37',
                        excerpt: '',
                        content: '',
                        photoUrl: '',
                      });
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>

            <div className="space-y-3">
              {data.articles.map((a) => (
                <div
                  key={a.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#168A45]">
                      {a.category} • {a.date}
                    </p>
                    <p className="font-bold text-slate-900 truncate">{a.title}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => {
                        setNewsEditId(a.id);
                        setNewsForm(a);
                      }}
                      className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        updateData((p) => ({
                          ...p,
                          articles: p.articles.filter((x) => x.id !== a.id),
                        }));
                        showToast('Berita dihapus.');
                      }}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 7: PROGRAM KERJA */}
        {tab === 'program' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-slate-900">
              Manajemen Program Kerja (7 Bidang)
            </h1>
            <form
              onSubmit={handleSaveProgram}
              className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4"
            >
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  required
                  value={progForm.title}
                  onChange={(e) =>
                    setProgForm({ ...progForm, title: e.target.value })
                  }
                  placeholder="Nama Program Kerja"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm sm:col-span-2"
                />
                <select
                  value={progForm.category}
                  onChange={(e) =>
                    setProgForm({ ...progForm, category: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  {PROGRAM_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <select
                  value={progForm.status}
                  onChange={(e) =>
                    setProgForm({ ...progForm, status: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  <option value="Direncanakan">Direncanakan</option>
                  <option value="Berjalan">Berjalan</option>
                  <option value="Selesai">Selesai</option>
                </select>
                <input
                  value={progForm.target}
                  onChange={(e) =>
                    setProgForm({ ...progForm, target: e.target.value })
                  }
                  placeholder="Sasaran (mis. Siswa SD, UMKM)"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <input
                  value={progForm.pic}
                  onChange={(e) => setProgForm({ ...progForm, pic: e.target.value })}
                  placeholder="Penanggung Jawab"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <input
                required
                value={progForm.summary}
                onChange={(e) =>
                  setProgForm({ ...progForm, summary: e.target.value })
                }
                placeholder="Ringkasan singkat program"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <textarea
                rows={3}
                value={progForm.description}
                onChange={(e) =>
                  setProgForm({ ...progForm, description: e.target.value })
                }
                placeholder="Deskripsi lengkap pelaksanaan program..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <PhotoUploader
                label="Foto Dokumentasi Program"
                value={progForm.photoUrl}
                onChange={(url) => setProgForm({ ...progForm, photoUrl: url })}
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F4C28] text-white text-sm font-semibold hover:bg-[#168A45]"
                >
                  <Save className="w-4 h-4" />{' '}
                  {progEditId ? 'Simpan Perubahan' : 'Tambah Program Kerja'}
                </button>
                {progEditId && (
                  <button
                    type="button"
                    onClick={() => setProgEditId(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>

            <div className="space-y-3">
              {data.programs.map((p) => (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="text-[11px] font-bold text-[#168A45]">
                      {p.category} • {p.status}
                    </span>
                    <p className="font-bold text-slate-900">{p.title}</p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        setProgEditId(p.id);
                        setProgForm(p);
                      }}
                      className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        updateData((prev) => ({
                          ...prev,
                          programs: prev.programs.filter((x) => x.id !== p.id),
                        }));
                        showToast('Program kerja dihapus.');
                      }}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 8: KEGIATAN */}
        {tab === 'kegiatan' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-slate-900">
              Manajemen Agenda & Kegiatan
            </h1>
            <form
              onSubmit={handleSaveActivity}
              className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4"
            >
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  required
                  value={actForm.title}
                  onChange={(e) =>
                    setActForm({ ...actForm, title: e.target.value })
                  }
                  placeholder="Nama Kegiatan"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm sm:col-span-2"
                />
                <input
                  type="date"
                  value={actForm.date}
                  onChange={(e) => setActForm({ ...actForm, date: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  value={actForm.location}
                  onChange={(e) =>
                    setActForm({ ...actForm, location: e.target.value })
                  }
                  placeholder="Lokasi Kegiatan"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <select
                  value={actForm.status}
                  onChange={(e) =>
                    setActForm({ ...actForm, status: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  <option value="Terjadwal">Terjadwal</option>
                  <option value="Berlangsung">Berlangsung</option>
                  <option value="Terlaksana">Terlaksana</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={actForm.description}
                onChange={(e) =>
                  setActForm({ ...actForm, description: e.target.value })
                }
                placeholder="Deskripsi kegiatan..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <PhotoUploader
                label="Foto Kegiatan"
                value={actForm.photoUrl}
                onChange={(url) => setActForm({ ...actForm, photoUrl: url })}
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F4C28] text-white text-sm font-semibold hover:bg-[#168A45]"
              >
                <Save className="w-4 h-4" />{' '}
                {actEditId ? 'Simpan Perubahan' : 'Tambah Kegiatan'}
              </button>
            </form>

            <div className="space-y-3">
              {data.activities.map((a) => (
                <div
                  key={a.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-bold text-[#168A45]">
                      {a.date} • {a.status} • {a.location}
                    </p>
                    <p className="font-bold text-slate-900">{a.title}</p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        setActEditId(a.id);
                        setActForm(a);
                      }}
                      className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        updateData((p) => ({
                          ...p,
                          activities: p.activities.filter((x) => x.id !== a.id),
                        }));
                        showToast('Kegiatan dihapus.');
                      }}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 9: GALERI */}
        {tab === 'galeri' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-slate-900">
              Manajemen Galeri Dokumentasi
            </h1>
            <form
              onSubmit={handleSaveGallery}
              className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4"
            >
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  required
                  value={galForm.title}
                  onChange={(e) =>
                    setGalForm({ ...galForm, title: e.target.value })
                  }
                  placeholder="Judul Foto Dokumentasi"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm sm:col-span-2"
                />
                <select
                  value={galForm.category}
                  onChange={(e) =>
                    setGalForm({ ...galForm, category: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  {GALLERY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <input
                value={galForm.caption}
                onChange={(e) =>
                  setGalForm({ ...galForm, caption: e.target.value })
                }
                placeholder="Keterangan singkat (opsional)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <PhotoUploader
                label="Upload Foto Galeri"
                value={galForm.photoUrl}
                onChange={(url) => setGalForm({ ...galForm, photoUrl: url })}
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F4C28] text-white text-sm font-semibold hover:bg-[#168A45]"
              >
                <Plus className="w-4 h-4" /> Tambahkan ke Galeri
              </button>
            </form>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.galleries.map((g) => (
                <div
                  key={g.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
                >
                  <img
                    src={g.photoUrl}
                    alt={g.title}
                    className="w-full h-40 object-cover bg-slate-100"
                  />
                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-[#168A45] uppercase">
                        {g.category}
                      </p>
                      <p className="font-bold text-sm text-slate-900 truncate">
                        {g.title}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        updateData((p) => ({
                          ...p,
                          galleries: p.galleries.filter((x) => x.id !== g.id),
                        }));
                        showToast('Foto dihapus dari galeri.');
                      }}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 10: ANGGOTA */}
        {tab === 'anggota' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-slate-900">
              Manajemen Anggota Kelompok 37 ({data.members.length} Orang)
            </h1>
            <form
              onSubmit={handleSaveMember}
              className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4"
            >
              <h2 className="text-sm font-bold text-[#0F4C28]">
                {memEditId ? 'Edit Data & Foto Anggota' : 'Tambah Anggota Baru'}
              </h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  required
                  value={memForm.name}
                  onChange={(e) => setMemForm({ ...memForm, name: e.target.value })}
                  placeholder="Nama Lengkap"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <input
                  required
                  value={memForm.role}
                  onChange={(e) => setMemForm({ ...memForm, role: e.target.value })}
                  placeholder="Jabatan (mis. Ketua, Sekretaris)"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <select
                  value={memForm.division}
                  onChange={(e) =>
                    setMemForm({ ...memForm, division: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  <option value="Pengurus Inti">Pengurus Inti</option>
                  <option value="Humas">Humas</option>
                  <option value="Logistik">Logistik</option>
                  <option value="Pendidikan">Pendidikan</option>
                  <option value="PDD">PDD</option>
                </select>
                <input
                  value={memForm.studyProgram}
                  onChange={(e) =>
                    setMemForm({ ...memForm, studyProgram: e.target.value })
                  }
                  placeholder="Program Studi"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <input
                value={memForm.bio}
                onChange={(e) => setMemForm({ ...memForm, bio: e.target.value })}
                placeholder="Deskripsi singkat tugas"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <PhotoUploader
                label="Foto Profil Anggota"
                compact
                value={memForm.photoUrl}
                onChange={(url) => setMemForm({ ...memForm, photoUrl: url })}
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F4C28] text-white text-sm font-semibold hover:bg-[#168A45]"
                >
                  <Save className="w-4 h-4" />{' '}
                  {memEditId ? 'Simpan Perubahan' : 'Tambah Anggota'}
                </button>
                {memEditId && (
                  <button
                    type="button"
                    onClick={() => setMemEditId(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.members.map((m) => (
                <div
                  key={m.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {m.photoUrl ? (
                      <img
                        src={m.photoUrl}
                        alt={m.name}
                        className="w-11 h-11 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-[#0F4C28]/10 text-[#0F4C28] font-bold flex items-center justify-center shrink-0">
                        {m.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900 truncate">
                        {m.name}
                      </p>
                      <p className="text-[11px] text-[#168A45] font-semibold truncate">
                        {m.role} • {m.division}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => {
                        setMemEditId(m.id);
                        setMemForm(m);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                      title="Edit & Upload Foto"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteMember(m.id, m.name)}
                      className="p-2 rounded-lg text-red-500 hover:bg-red-50"
                      title="Hapus Anggota"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 11: PROFIL DESA */}
        {tab === 'desa' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-slate-900">
              Manajemen Profil Desa Cibeber
            </h1>
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
              <PhotoUploader
                label="Foto Banner / Suasana Desa Cibeber"
                value={data.village.bannerPhotoUrl}
                onChange={(url) =>
                  updateData((p) => ({
                    ...p,
                    village: { ...p.village, bannerPhotoUrl: url },
                  }))
                }
              />
              {[
                { key: 'history', label: 'Sejarah Desa' },
                { key: 'geography', label: 'Kondisi Geografis' },
                { key: 'villagePotential', label: 'Potensi Desa' },
                { key: 'socialCondition', label: 'Kondisi Sosial Masyarakat' },
                { key: 'economicPotential', label: 'Potensi Ekonomi & UMKM' },
                { key: 'educationInfo', label: 'Pendidikan' },
                { key: 'religiousFacilities', label: 'Sarana Keagamaan' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {field.label}
                  </label>
                  <textarea
                    rows={3}
                    value={data.village[field.key] || ''}
                    onChange={(e) =>
                      updateData((p) => ({
                        ...p,
                        village: { ...p.village, [field.key]: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              ))}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  URL Embed Google Maps Desa Cibeber
                </label>
                <input
                  value={data.village.mapsEmbedUrl || ''}
                  onChange={(e) =>
                    updateData((p) => ({
                      ...p,
                      village: { ...p.village, mapsEmbedUrl: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 12: NOTULEN & INVENTARIS */}
        {tab === 'notulen' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-slate-900">
              Notulen Rapat & Inventaris Posko
            </h1>
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Notulen */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
                <h2 className="text-sm font-bold text-[#0F4C28]">Notulen Rapat</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!noteForm.title.trim()) return;
                    updateData((p) => ({
                      ...p,
                      notes: {
                        ...p.notes,
                        minutes: [
                          { id: 'not_' + Date.now(), ...noteForm },
                          ...(p.notes.minutes || []),
                        ],
                      },
                    }));
                    setNoteForm({ ...noteForm, title: '', content: '' });
                    showToast('Notulen disimpan.');
                  }}
                  className="space-y-3"
                >
                  <input
                    required
                    value={noteForm.title}
                    onChange={(e) =>
                      setNoteForm({ ...noteForm, title: e.target.value })
                    }
                    placeholder="Judul Rapat"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                  <textarea
                    required
                    rows={3}
                    value={noteForm.content}
                    onChange={(e) =>
                      setNoteForm({ ...noteForm, content: e.target.value })
                    }
                    placeholder="Poin-poin hasil rapat..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#0F4C28] text-white text-xs font-semibold"
                  >
                    + Simpan Notulen
                  </button>
                </form>

                <div className="space-y-2.5 pt-2">
                  {(data.notes.minutes || []).map((n) => (
                    <div
                      key={n.id}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1"
                    >
                      <div className="flex justify-between">
                        <p className="font-bold text-sm text-slate-900">{n.title}</p>
                        <button
                          onClick={() =>
                            updateData((p) => ({
                              ...p,
                              notes: {
                                ...p.notes,
                                minutes: p.notes.minutes.filter(
                                  (x) => x.id !== n.id
                                ),
                              },
                            }))
                          }
                          className="text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {n.date} • {n.pic}
                      </p>
                      <p className="text-xs text-slate-700 whitespace-pre-line">
                        {n.content}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Inventaris */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
                <h2 className="text-sm font-bold text-[#0F4C28]">
                  Inventaris Posko & Logistik
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!invForm.item.trim()) return;
                    updateData((p) => ({
                      ...p,
                      notes: {
                        ...p.notes,
                        inventory: [
                          { id: 'inv_' + Date.now(), ...invForm },
                          ...(p.notes.inventory || []),
                        ],
                      },
                    }));
                    setInvForm({ ...invForm, item: '' });
                    showToast('Barang inventaris ditambahkan.');
                  }}
                  className="space-y-3"
                >
                  <input
                    required
                    value={invForm.item}
                    onChange={(e) =>
                      setInvForm({ ...invForm, item: e.target.value })
                    }
                    placeholder="Nama Barang / Perlengkapan"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={invForm.qty}
                      onChange={(e) =>
                        setInvForm({ ...invForm, qty: e.target.value })
                      }
                      placeholder="Jumlah"
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <input
                      value={invForm.condition}
                      onChange={(e) =>
                        setInvForm({ ...invForm, condition: e.target.value })
                      }
                      placeholder="Kondisi"
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#0F4C28] text-white text-xs font-semibold"
                  >
                    + Tambah Inventaris
                  </button>
                </form>

                <div className="space-y-2 pt-2">
                  {(data.notes.inventory || []).map((inv) => (
                    <div
                      key={inv.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                    >
                      <div>
                        <p className="font-bold text-sm text-slate-900">
                          {inv.item}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {inv.qty} • Kondisi: {inv.condition} • {inv.pic}
                        </p>
                      </div>
                      <button
                        onClick={() =>
                          updateData((p) => ({
                            ...p,
                            notes: {
                              ...p.notes,
                              inventory: p.notes.inventory.filter(
                                (x) => x.id !== inv.id
                              ),
                            },
                          }))
                        }
                        className="text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 13: PENGATURAN & BACKUP */}
        {tab === 'pengaturan' && (
          <div className="space-y-6">
            <h1 className="text-2xl font-extrabold text-slate-900">
              Pengaturan Website & Backup Data
            </h1>
            <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
              <PhotoUploader
                label="Logo Resmi KKNT 37"
                value={data.settings.logoUrl}
                onChange={(url) =>
                  updateData((p) => ({
                    ...p,
                    settings: { ...p.settings, logoUrl: url || DEFAULT_DATA.settings.logoUrl },
                  }))
                }
              />
              <div className="pt-2 border-t border-slate-100 space-y-3">
                <h2 className="text-sm font-extrabold text-[#0F4C28]">
                  Kontak & Alamat Posko KKNT 37
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email Resmi
                    </label>
                    <input
                      value={data.settings.contactEmail || ''}
                      onChange={(e) =>
                        updateData((p) => ({
                          ...p,
                          settings: { ...p.settings, contactEmail: e.target.value },
                        }))
                      }
                      placeholder="kknt37.cibeber@unik-cipasung.ac.id"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      No. WhatsApp / Telepon
                    </label>
                    <input
                      value={data.settings.contactPhone || ''}
                      onChange={(e) =>
                        updateData((p) => ({
                          ...p,
                          settings: { ...p.settings, contactPhone: e.target.value },
                        }))
                      }
                      placeholder="0812-3456-7890"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      Saat diklik pengunjung di website publik, nomor ini otomatis membuka chat WhatsApp.
                    </p>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Alamat Posko KKNT 37
                  </label>
                  <input
                    value={data.settings.poskoAddress || ''}
                    onChange={(e) =>
                      updateData((p) => ({
                        ...p,
                        settings: { ...p.settings, poskoAddress: e.target.value },
                      }))
                    }
                    placeholder="Posko KKNT Kelompok 37, Desa Cibeber, Kec. Manonjaya..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-4">
                <div>
                  <h2 className="text-sm font-extrabold text-[#0F4C28]">
                    Akun & Tautan Media Sosial (Tampil di Bagian Bawah Website & Halaman Kontak)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Isi nama akun (@username) agar langsung tampil di website publik. Link URL akan otomatis terhubung atau bisa ditempel langsung.
                  </p>
                </div>

                {/* Instagram */}
                <div className="grid sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Akun Instagram (@username)
                    </label>
                    <input
                      value={data.settings.instagramHandle || ''}
                      onChange={(e) =>
                        updateData((p) => ({
                          ...p,
                          settings: { ...p.settings, instagramHandle: e.target.value },
                        }))
                      }
                      placeholder="mis. @kknt37.cibeber"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Link URL Instagram (opsional jika username diisi)
                    </label>
                    <input
                      value={data.settings.instagramUrl || ''}
                      onChange={(e) =>
                        updateData((p) => ({
                          ...p,
                          settings: { ...p.settings, instagramUrl: e.target.value },
                        }))
                      }
                      placeholder="https://instagram.com/kknt37.cibeber"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                  </div>
                </div>

                {/* TikTok */}
                <div className="grid sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Akun TikTok (@username)
                    </label>
                    <input
                      value={data.settings.tiktokHandle || ''}
                      onChange={(e) =>
                        updateData((p) => ({
                          ...p,
                          settings: { ...p.settings, tiktokHandle: e.target.value },
                        }))
                      }
                      placeholder="mis. @kknt37.cibeber"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Link URL TikTok (opsional jika username diisi)
                    </label>
                    <input
                      value={data.settings.tiktokUrl || ''}
                      onChange={(e) =>
                        updateData((p) => ({
                          ...p,
                          settings: { ...p.settings, tiktokUrl: e.target.value },
                        }))
                      }
                      placeholder="https://tiktok.com/@kknt37.cibeber"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                  </div>
                </div>

                {/* YouTube */}
                <div className="grid sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Channel YouTube (opsional)
                    </label>
                    <input
                      value={data.settings.youtubeHandle || ''}
                      onChange={(e) =>
                        updateData((p) => ({
                          ...p,
                          settings: { ...p.settings, youtubeHandle: e.target.value },
                        }))
                      }
                      placeholder="mis. @kknt37cibeber"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Link URL YouTube (kosongkan jika tidak ada)
                    </label>
                    <input
                      value={data.settings.youtubeUrl || ''}
                      onChange={(e) =>
                        updateData((p) => ({
                          ...p,
                          settings: { ...p.settings, youtubeUrl: e.target.value },
                        }))
                      }
                      placeholder="https://youtube.com/@kknt37cibeber"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                  </div>
                </div>

                {/* Media Sosial / Tautan Lainnya */}
                <div className="grid sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Platform Lainnya (opsional)
                    </label>
                    <input
                      value={data.settings.extraSocialName || ''}
                      onChange={(e) =>
                        updateData((p) => ({
                          ...p,
                          settings: { ...p.settings, extraSocialName: e.target.value },
                        }))
                      }
                      placeholder="mis. Facebook / Linktree"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Akun / Label
                    </label>
                    <input
                      value={data.settings.extraSocialHandle || ''}
                      onChange={(e) =>
                        updateData((p) => ({
                          ...p,
                          settings: { ...p.settings, extraSocialHandle: e.target.value },
                        }))
                      }
                      placeholder="mis. KKNT 37 Desa Cibeber"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Link URL Tambahan
                    </label>
                    <input
                      value={data.settings.extraSocialUrl || ''}
                      onChange={(e) =>
                        updateData((p) => ({
                          ...p,
                          settings: { ...p.settings, extraSocialUrl: e.target.value },
                        }))
                      }
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Visi Kelompok 37
                </label>
                <textarea
                  rows={2}
                  value={data.settings.vision}
                  onChange={(e) =>
                    updateData((p) => ({
                      ...p,
                      settings: { ...p.settings, vision: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Misi Kelompok 37
                </label>
                <textarea
                  rows={3}
                  value={data.settings.mission}
                  onChange={(e) =>
                    updateData((p) => ({
                      ...p,
                      settings: { ...p.settings, mission: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-bold text-slate-900">Backup & Pulihkan Data</h2>
                <p className="text-xs text-slate-500">
                  Simpan cadangan file JSON berisi seluruh foto, berita, keuangan, dan absensi.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleExportJSON}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F4C28] text-white text-xs font-semibold"
                >
                  <Download className="w-4 h-4" /> Unduh Backup JSON
                </button>
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold cursor-pointer hover:bg-slate-50">
                  <Upload className="w-4 h-4" /> Pulihkan JSON
                  <input
                    type="file"
                    accept="application/json"
                    onChange={handleImportJSON}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
