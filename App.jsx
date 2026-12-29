import React, { useEffect, useRef, useState } from 'react';
import {
  GraduationCap,
  MapPin,
  Mail,
  Phone,
  ShieldCheck,
  Menu,
  X,
  ArrowRight,
  Users,
  BookOpen,
  CalendarCheck,
  FileText,
  Camera,
  Search,
  Calendar,
  Award,
  Sparkles,
  Wallet,
  Lock,
  Layers,
  UserCheck,
  CheckCircle2,
  Clock,
  Globe,
  AlertCircle,
  Loader2,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import {
  DEFAULT_DATA,
  PROGRAM_CATEGORIES,
  GALLERY_CATEGORIES,
  NEWS_CATEGORIES,
} from './defaultData';
import AdminDashboard from './AdminDashboard';

const LOCAL_STORAGE_KEY = 'portal_kknt37_cibeber_v2';

const formatRp = (n) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(n) || 0);

function buildWhatsappUrl(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `https://wa.me/62${digits.slice(1)}`;
  if (digits.startsWith('62')) return `https://wa.me/${digits}`;
  return `https://wa.me/62${digits}`;
}

function resolveSocialLink(platform, handle, url) {
  const cleanUrl = String(url || '').trim();
  const cleanHandle = String(handle || '').trim();
  if (!cleanUrl && !cleanHandle) return null;

  let href = cleanUrl;
  if (!href && cleanHandle) {
    const bare = cleanHandle.replace(/^@/, '');
    if (platform === 'instagram') href = `https://instagram.com/${bare}`;
    else if (platform === 'tiktok') href = `https://tiktok.com/@${bare}`;
    else if (platform === 'youtube') href = `https://youtube.com/@${bare}`;
  }
  if (!href) return null;

  let displayHandle = cleanHandle;
  if (!displayHandle && cleanUrl) {
    try {
      const u = new URL(cleanUrl);
      const seg = u.pathname.split('/').filter(Boolean)[0];
      if (seg) displayHandle = seg.startsWith('@') ? seg : `@${seg}`;
    } catch {}
  }

  return { href, displayHandle };
}

function mergeWithDefaults(incoming) {
  if (!incoming || typeof incoming !== 'object') return DEFAULT_DATA;
  return {
    ...DEFAULT_DATA,
    ...incoming,
    settings: { ...DEFAULT_DATA.settings, ...(incoming.settings || {}) },
    leaders: {
      kepalaDesa: {
        ...DEFAULT_DATA.leaders.kepalaDesa,
        ...(incoming.leaders?.kepalaDesa || {}),
      },
      dpl: { ...DEFAULT_DATA.leaders.dpl, ...(incoming.leaders?.dpl || {}) },
      ketua: {
        ...DEFAULT_DATA.leaders.ketua,
        ...(incoming.leaders?.ketua || {}),
      },
    },
    village: { ...DEFAULT_DATA.village, ...(incoming.village || {}) },
    finance: {
      ...DEFAULT_DATA.finance,
      ...(incoming.finance || {}),
      memberDues: {
        ...DEFAULT_DATA.finance.memberDues,
        ...(incoming.finance?.memberDues || {}),
      },
    },
    attendance: {
      ...DEFAULT_DATA.attendance,
      ...(incoming.attendance || {}),
    },
    notes: {
      ...DEFAULT_DATA.notes,
      ...(incoming.notes || {}),
    },
    members: Array.isArray(incoming.members)
      ? incoming.members
      : DEFAULT_DATA.members,
    programs: Array.isArray(incoming.programs)
      ? incoming.programs
      : DEFAULT_DATA.programs,
    activities: Array.isArray(incoming.activities)
      ? incoming.activities
      : DEFAULT_DATA.activities,
    articles: Array.isArray(incoming.articles)
      ? incoming.articles
      : DEFAULT_DATA.articles,
    galleries: Array.isArray(incoming.galleries)
      ? incoming.galleries
      : DEFAULT_DATA.galleries,
  };
}

export default function App() {
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) return mergeWithDefaults(JSON.parse(saved));
    } catch {}
    return DEFAULT_DATA;
  });

  const [page, setPage] = useState('home'); // home | profil | program | kegiatan | berita | galeri | desa | transparansi | kontak | login | admin
  const [mobileNav, setMobileNav] = useState(false);
  const [sessionUser, setSessionUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState('idle'); // idle | loading | saving | synced | error
  const [toast, setToast] = useState(null);

  // Public filter states
  const [progFilter, setProgFilter] = useState('Semua');
  const [selectedProg, setSelectedProg] = useState(null);
  const [newsSearch, setNewsSearch] = useState('');
  const [newsCat, setNewsCat] = useState('Semua');
  const [newsPage, setNewsPage] = useState(1);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [galFilter, setGalFilter] = useState('Semua');
  const [lightbox, setLightbox] = useState(null);
  const [orgView, setOrgView] = useState('bagan'); // bagan | direktori

  // Login states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const saveTimerRef = useRef(null);

  function showToast(msg, type = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  }

  async function loadFromCloud() {
    if (!isSupabaseConfigured || !supabase) return;
    setSyncStatus('loading');
    try {
      const { data: row, error } = await supabase
        .from('portal_data')
        .select('payload')
        .eq('id', 'main')
        .maybeSingle();

      if (error) throw error;
      if (row?.payload) {
        const merged = mergeWithDefaults(row.payload);
        setData(merged);
        try {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
        } catch {}
      }
      setSyncStatus('synced');
    } catch (err) {
      console.error('Supabase load error:', err);
      setSyncStatus('error');
    }
  }

  useEffect(() => {
    loadFromCloud();

    if (isSupabaseConfigured && supabase) {
      supabase.auth.getSession().then(({ data: s }) => {
        setSessionUser(s?.session?.user || null);
      });
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        setSessionUser(session?.user || null);
      });
      return () => subscription.unsubscribe();
    }
  }, []);

  function persistToCloud(nextData) {
    if (!isSupabaseConfigured || !supabase) return;
    setSyncStatus('saving');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      try {
        const { error } = await supabase.from('portal_data').upsert({
          id: 'main',
          payload: nextData,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        setSyncStatus('synced');
      } catch (err) {
        console.error('Supabase save error:', err);
        setSyncStatus('error');
        showToast('Gagal menyimpan ke Supabase. Pastikan Anda sudah login admin.', 'error');
      }
    }, 450);
  }

  function updateData(updater) {
    setData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      persistToCloud(next);
      return next;
    });
  }

  function navigate(target) {
    setPage(target);
    setMobileNav(false);
    setSelectedArticle(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    if (isSupabaseConfigured && supabase) {
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      setLoginLoading(false);
      if (error) {
        setLoginError('Email atau kata sandi salah: ' + error.message);
        return;
      }
      setSessionUser(authData.user);
      showToast('Berhasil masuk ke Dashboard Admin Online!');
      navigate('admin');
    } else {
      // Fallback mode lokal bila belum pasang ENV Supabase
      setLoginLoading(false);
      if (loginEmail.trim() === 'admin@kknt37.id' && loginPassword === 'admin123') {
        setSessionUser({ email: 'admin@kknt37.id (Mode Lokal)' });
        showToast('Masuk dalam Mode Lokal (hubungkan ENV Supabase di Vercel untuk sinkronisasi online).');
        navigate('admin');
      } else {
        setLoginError('Mode Lokal aktif. Gunakan admin@kknt37.id / admin123 atau pasang ENV Supabase.');
      }
    }
  }

  async function handleLogout() {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setSessionUser(null);
    showToast('Anda telah keluar dari sesi administrator.');
    navigate('home');
  }

  // If on Admin page & authenticated
  if (page === 'admin') {
    if (!sessionUser) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center max-w-sm w-full space-y-4">
            <Lock className="w-10 h-10 text-[#0F4C28] mx-auto" />
            <h2 className="text-lg font-bold">Akses Khusus Administrator</h2>
            <p className="text-xs text-slate-500">
              Silakan login terlebih dahulu menggunakan akun admin KKNT 37.
            </p>
            <button
              onClick={() => navigate('login')}
              className="w-full py-2.5 rounded-xl bg-[#0F4C28] text-white text-sm font-semibold"
            >
              Ke Halaman Login
            </button>
          </div>
        </div>
      );
    }

    return (
      <>
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-[100] px-4 py-3 rounded-xl shadow-lg text-xs font-bold text-white ${
              toast.type === 'error' ? 'bg-red-600' : 'bg-[#0F4C28]'
            }`}
          >
            {toast.msg}
          </div>
        )}
        <AdminDashboard
          data={data}
          updateData={updateData}
          syncStatus={syncStatus}
          isSupabaseConfigured={isSupabaseConfigured}
          onReloadCloud={loadFromCloud}
          onLogout={handleLogout}
          onBackPublic={() => navigate('home')}
          showToast={showToast}
          userEmail={sessionUser?.email}
        />
      </>
    );
  }

  const whatsappUrl = buildWhatsappUrl(data.settings.contactPhone);
  const igInfo = resolveSocialLink(
    'instagram',
    data.settings.instagramHandle,
    data.settings.instagramUrl
  );
  const ttInfo = resolveSocialLink(
    'tiktok',
    data.settings.tiktokHandle,
    data.settings.tiktokUrl
  );
  const ytInfo = resolveSocialLink(
    'youtube',
    data.settings.youtubeHandle,
    data.settings.youtubeUrl
  );
  const extraSocialInfo =
    data.settings.extraSocialUrl || data.settings.extraSocialName
      ? {
          name: data.settings.extraSocialName || 'Media Sosial',
          displayHandle: data.settings.extraSocialHandle || '',
          href: String(data.settings.extraSocialUrl || '').trim() || '#',
        }
      : null;

  // Login Screen
  if (page === 'login') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200 p-8 space-y-6">
          <div className="text-center space-y-3">
            <img
              src={data.settings.logoUrl || DEFAULT_DATA.settings.logoUrl}
              alt="Logo KKNT 37"
              className="h-14 mx-auto object-contain"
            />
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                Login Administrator
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Portal Resmi KKN Kelompok 37 Desa Cibeber • UNIK Cipasung
              </p>
            </div>
          </div>

          {!isSupabaseConfigured && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>Mode Lokal:</strong> Variabel Supabase belum terpasang. Login demo:{' '}
                <code>admin@kknt37.id</code> / <code>admin123</code>.
              </div>
            </div>
          )}

          {loginError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Email Administrator
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@kknt37.id"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#168A45]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Kata Sandi
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#168A45]"
              />
            </div>
            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3 rounded-xl bg-[#0F4C28] text-white text-sm font-bold hover:bg-[#168A45] transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loginLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Lock className="w-4 h-4 text-[#C9A227]" />
              )}
              {loginLoading ? 'Memverifikasi...' : 'Masuk ke Dashboard Admin'}
            </button>
          </form>

          <button
            onClick={() => navigate('home')}
            className="w-full text-center text-xs font-semibold text-slate-500 hover:text-[#0F4C28]"
          >
            ← Kembali ke Beranda Portal
          </button>
        </div>
      </div>
    );
  }

  // Computed Public Data
  const navItems = [
    { id: 'home', label: 'Beranda' },
    { id: 'profil', label: 'Profil & Struktur' },
    { id: 'program', label: 'Program Kerja' },
    { id: 'kegiatan', label: 'Kegiatan' },
    { id: 'berita', label: 'Berita' },
    { id: 'galeri', label: 'Galeri' },
    { id: 'desa', label: 'Data Desa' },
    { id: 'transparansi', label: 'Transparansi' },
    { id: 'kontak', label: 'Kontak' },
  ];

  const stats = [
    { label: 'Anggota Kelompok', value: data.members.length, icon: Users },
    { label: 'Program Kerja', value: data.programs.length, icon: BookOpen },
    { label: 'Kegiatan', value: data.activities.length, icon: CalendarCheck },
    { label: 'Berita & Artikel', value: data.articles.length, icon: FileText },
    { label: 'Dokumentasi', value: data.galleries.length, icon: Camera },
  ];

  const totalIn = (data.finance.transactions || [])
    .filter((t) => t.type === 'pemasukan')
    .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const totalOut = (data.finance.transactions || [])
    .filter((t) => t.type === 'pengeluaran')
    .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const balance = totalIn - totalOut;

  // Filtered News with Pagination
  const filteredArticles = data.articles.filter((a) => {
    const matchCat = newsCat === 'Semua' || a.category === newsCat;
    const matchQ =
      !newsSearch.trim() ||
      a.title.toLowerCase().includes(newsSearch.toLowerCase()) ||
      a.excerpt.toLowerCase().includes(newsSearch.toLowerCase());
    return matchCat && matchQ;
  });
  const NEWS_PER_PAGE = 6;
  const totalNewsPages = Math.max(1, Math.ceil(filteredArticles.length / NEWS_PER_PAGE));
  const pagedArticles = filteredArticles.slice(
    (newsPage - 1) * NEWS_PER_PAGE,
    newsPage * NEWS_PER_PAGE
  );

  // Filtered Programs & Galleries
  const filteredPrograms =
    progFilter === 'Semua'
      ? data.programs
      : data.programs.filter((p) => p.category === progFilter);
  const filteredGalleries =
    galFilter === 'Semua'
      ? data.galleries
      : data.galleries.filter((g) => g.category === galFilter);

  // Divisions for Org Chart
  const divisions = ['Pengurus Inti', 'Humas', 'Logistik', 'Pendidikan', 'PDD'];

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[100] px-4 py-3 rounded-xl shadow-lg text-xs font-bold text-white ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-[#0F4C28]'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* TOP BAR */}
      <div className="bg-[#0A361C] text-white/90 text-xs border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#C9A227]">
              <GraduationCap className="w-3.5 h-3.5" />
              {data.settings.universityName}
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 text-white/80">
              <MapPin className="w-3.5 h-3.5 text-[#C9A227]" />
              {data.settings.locationLabel}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href={`mailto:${data.settings.contactEmail}`}
              className="inline-flex items-center gap-1.5 hover:text-[#C9A227] transition"
            >
              <Mail className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{data.settings.contactEmail}</span>
            </a>
          </div>
        </div>
      </div>

      {/* STICKY NAVBAR */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <button
            onClick={() => navigate('home')}
            className="flex items-center gap-3 text-left shrink-0"
          >
            <img
              src={data.settings.logoUrl || DEFAULT_DATA.settings.logoUrl}
              alt="Logo KKNT 37 Desa Cibeber"
              className="h-11 sm:h-12 object-contain"
            />
            <div className="hidden xl:block border-l border-slate-200 pl-3">
              <p className="text-sm font-extrabold text-[#0F4C28] leading-tight">
                Portal KKN Kelompok 37
              </p>
              <p className="text-[11px] text-slate-500">
                Desa Cibeber • Manonjaya
              </p>
            </div>
          </button>

          <nav className="hidden lg:flex items-center gap-0.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition ${
                  page === item.id
                    ? 'bg-[#0F4C28]/10 text-[#0F4C28]'
                    : 'text-slate-700 hover:text-[#168A45] hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="hidden lg:flex items-center">
            <button
              onClick={() => navigate(sessionUser ? 'admin' : 'login')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F4C28] text-white text-xs font-bold hover:bg-[#168A45] transition shadow-sm"
            >
              <ShieldCheck className="w-4 h-4 text-[#C9A227]" />
              {sessionUser ? 'Dashboard Admin' : 'Login Admin'}
            </button>
          </div>

          <button
            onClick={() => setMobileNav(!mobileNav)}
            aria-label="Menu"
            className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100"
          >
            {mobileNav ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileNav && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-1.5 shadow-lg">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                  page === item.id
                    ? 'bg-[#0F4C28]/10 text-[#0F4C28]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              onClick={() => navigate(sessionUser ? 'admin' : 'login')}
              className="mt-2 w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#0F4C28] text-white text-sm font-bold"
            >
              <ShieldCheck className="w-4 h-4 text-[#C9A227]" />
              {sessionUser ? 'Dashboard Admin' : 'Login Admin'}
            </button>
          </div>
        )}
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1">
        {/* ================= BERANDA ================= */}
        {page === 'home' && (
          <div>
            {/* HERO ESTETIK KEBERSAMAAN */}
            <section className="relative bg-gradient-to-br from-[#0A361C] via-[#0F4C28] to-[#142657] text-white overflow-hidden">
              <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_top_right,_#C9A227,_transparent_45%)]" />
              <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-12 items-center">
                {/* Left Copy */}
                <div className="lg:col-span-6 space-y-6">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#C9A227]/40 text-[#C9A227] text-xs font-bold uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5" />
                    {data.settings.universityName}
                  </div>
                  <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
                    {data.settings.heroTitle}
                  </h1>
                  <p className="text-base text-white/85 leading-relaxed">
                    {data.settings.heroDescription}
                  </p>
                  <p className="text-xs italic text-[#C9A227]/95 border-l-2 border-[#C9A227] pl-3">
                    &ldquo;{data.settings.heroQuote}&rdquo;
                  </p>

                  {/* Pill Kebersamaan 12 Anggota */}
                  <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
                    <div className="flex -space-x-2">
                      {data.members.slice(0, 6).map((m) =>
                        m.photoUrl ? (
                          <img
                            key={m.id}
                            src={m.photoUrl}
                            alt={m.name}
                            className="w-7 h-7 rounded-full object-cover ring-2 ring-[#0F4C28]"
                          />
                        ) : (
                          <div
                            key={m.id}
                            className="w-7 h-7 rounded-full bg-[#C9A227] text-[#0A361C] text-[10px] font-extrabold flex items-center justify-center ring-2 ring-[#0F4C28]"
                          >
                            {m.name.slice(0, 1)}
                          </div>
                        )
                      )}
                    </div>
                    <span className="text-xs font-semibold text-white/90">
                      {data.members.length} Mahasiswa Bersinergi di Desa Cibeber
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      onClick={() => navigate('program')}
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#C9A227] text-[#0A361C] font-extrabold text-sm hover:bg-yellow-400 transition shadow-lg"
                    >
                      Jelajahi Program <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => navigate('galeri')}
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 border border-white/25 text-white font-bold text-sm hover:bg-white/20 transition"
                    >
                      Lihat Dokumentasi
                    </button>
                  </div>
                </div>

                {/* Right Aesthetic Bento Photo Collage */}
                <div className="lg:col-span-6">
                  <div className="relative">
                    {/* Main Framed Team Photo */}
                    <div className="rounded-3xl overflow-hidden border-2 border-[#C9A227]/60 shadow-2xl bg-slate-900 aspect-[4/3] relative">
                      <img
                        src={data.settings.heroMainPhoto}
                        alt={data.settings.heroMainCaption}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-5">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#C9A227] text-[#0A361C] text-[10px] font-extrabold uppercase mb-1">
                          Kebersamaan Tim KKNT 37
                        </span>
                        <p className="text-sm font-bold text-white">
                          {data.settings.heroMainCaption}
                        </p>
                      </div>
                    </div>

                    {/* 2 Floating Mini Moment Cards */}
                    <div className="grid grid-cols-2 gap-3 mt-3">
                      <div className="rounded-2xl overflow-hidden border border-white/20 bg-white/10 backdrop-blur-md shadow-lg">
                        <img
                          src={data.settings.heroPhoto2}
                          alt={data.settings.heroCaption2}
                          className="w-full h-28 object-cover"
                        />
                        <p className="px-3 py-2 text-[11px] font-semibold text-white/95 truncate">
                          {data.settings.heroCaption2}
                        </p>
                      </div>
                      <div className="rounded-2xl overflow-hidden border border-white/20 bg-white/10 backdrop-blur-md shadow-lg">
                        <img
                          src={data.settings.heroPhoto3}
                          alt={data.settings.heroCaption3}
                          className="w-full h-28 object-cover"
                        />
                        <p className="px-3 py-2 text-[11px] font-semibold text-white/95 truncate">
                          {data.settings.heroCaption3}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* STATISTIK DINAMIS */}
            <section className="relative z-10 -mt-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4 bg-white rounded-2xl shadow-xl border border-slate-100 p-5">
                {stats.map((s) => {
                  const Icon = s.icon;
                  return (
                    <div key={s.label} className="text-center py-2">
                      <div className="w-10 h-10 mx-auto mb-2 rounded-xl bg-[#0F4C28]/10 text-[#0F4C28] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <p className="text-2xl sm:text-3xl font-extrabold text-[#0F4C28]">
                        {s.value}
                      </p>
                      <p className="text-xs font-medium text-slate-500 mt-0.5">
                        {s.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* SAMBUTAN 3 PIMPINAN */}
            <section className="py-20 bg-slate-50 mt-10">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="max-w-2xl mb-12">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#168A45] mb-2">
                    Sambutan Resmi
                  </p>
                  <h2 className="text-3xl font-extrabold text-slate-900">
                    Sinergi Pemerintah Desa, Akademisi, dan Mahasiswa
                  </h2>
                </div>
                <div className="grid md:grid-cols-3 gap-6">
                  {[
                    data.leaders.kepalaDesa,
                    data.leaders.dpl,
                    data.leaders.ketua,
                  ].map((leader, idx) => (
                    <article
                      key={idx}
                      className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between"
                    >
                      <p className="text-sm text-slate-600 leading-relaxed italic mb-6">
                        &ldquo;{leader.greeting}&rdquo;
                      </p>
                      <div className="flex items-center gap-3.5 pt-4 border-t border-slate-100">
                        {leader.photoUrl ? (
                          <img
                            src={leader.photoUrl}
                            alt={leader.name}
                            className="w-14 h-14 rounded-full object-cover ring-2 ring-[#C9A227]/60 shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-full bg-[#0F4C28] text-[#C9A227] font-extrabold text-base flex items-center justify-center shrink-0">
                            {leader.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <h3 className="text-sm font-extrabold text-slate-900">
                            {leader.name}
                          </h3>
                          <p className="text-xs font-bold text-[#168A45]">
                            {leader.role}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {leader.institution}
                          </p>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>

            {/* PROGRAM KERJA HIGHLIGHT */}
            <section className="py-20 bg-white">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#168A45] mb-2">
                      Program Kerja Unggulan
                    </p>
                    <h2 className="text-3xl font-extrabold text-slate-900">
                      7 Bidang Pengabdian Desa Cibeber
                    </h2>
                  </div>
                  <button
                    onClick={() => navigate('program')}
                    className="text-sm font-bold text-[#0F4C28] hover:text-[#168A45] inline-flex items-center gap-1"
                  >
                    Lihat Semua Program <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  {data.programs.slice(0, 6).map((prog) => (
                    <div
                      key={prog.id}
                      onClick={() => setSelectedProg(prog)}
                      className="rounded-2xl border border-slate-200 overflow-hidden hover:shadow-md transition cursor-pointer bg-white flex flex-col"
                    >
                      {prog.photoUrl && (
                        <img
                          src={prog.photoUrl}
                          alt={prog.title}
                          className="w-full h-44 object-cover"
                        />
                      )}
                      <div className="p-6 flex-1 flex flex-col">
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="px-2.5 py-1 rounded-md bg-[#0F4C28]/10 text-[#0F4C28] text-[11px] font-bold">
                            {prog.category}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">
                            {prog.status}
                          </span>
                        </div>
                        <h3 className="text-base font-extrabold text-slate-900 mb-2">
                          {prog.title}
                        </h3>
                        <p className="text-sm text-slate-600 line-clamp-3 flex-1">
                          {prog.summary}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* BERITA TERBARU */}
            <section className="py-20 bg-slate-50">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#168A45] mb-2">
                      Kabar Pengabdian
                    </p>
                    <h2 className="text-3xl font-extrabold text-slate-900">
                      Berita & Publikasi Terbaru
                    </h2>
                  </div>
                  <button
                    onClick={() => navigate('berita')}
                    className="text-sm font-bold text-[#0F4C28] hover:text-[#168A45] inline-flex items-center gap-1"
                  >
                    Semua Berita <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  {data.articles.slice(0, 3).map((art) => (
                    <article
                      key={art.id}
                      onClick={() => {
                        setSelectedArticle(art);
                        setPage('berita');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition cursor-pointer flex flex-col"
                    >
                      <div className="aspect-[16/10] bg-slate-100 flex items-center justify-center overflow-hidden">
                        {art.photoUrl ? (
                          <img
                            src={art.photoUrl}
                            alt={art.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <FileText className="w-10 h-10 text-slate-300" />
                        )}
                      </div>
                      <div className="p-6 flex-1 flex flex-col">
                        <span className="text-xs font-bold text-[#168A45] mb-1.5">
                          {art.category} • {art.date}
                        </span>
                        <h3 className="text-base font-extrabold text-slate-900 mb-2 line-clamp-2">
                          {art.title}
                        </h3>
                        <p className="text-sm text-slate-600 line-clamp-3 flex-1 mb-4">
                          {art.excerpt}
                        </p>
                        <span className="text-xs font-bold text-[#0F4C28] inline-flex items-center gap-1">
                          Baca Selengkapnya <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>

            {/* RINGKASAN DESA CIBEBER */}
            <section className="py-20 bg-white">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="rounded-3xl bg-[#0F4C28] text-white p-8 lg:p-12 grid lg:grid-cols-2 gap-8 items-center">
                  <div className="space-y-4">
                    <span className="inline-flex items-center gap-1.5 text-[#C9A227] text-xs font-bold uppercase tracking-widest">
                      <MapPin className="w-4 h-4" /> Lokasi Pengabdian
                    </span>
                    <h2 className="text-3xl font-extrabold">
                      {data.village.villageName}, {data.village.district}
                    </h2>
                    <p className="text-sm text-white/85 leading-relaxed">
                      {data.village.history}
                    </p>
                    <button
                      onClick={() => navigate('desa')}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C9A227] text-[#0A361C] font-extrabold text-sm hover:bg-yellow-400 transition"
                    >
                      Lihat Profil Desa Lengkap <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="rounded-2xl overflow-hidden border border-white/15 h-64 bg-[#0A361C]">
                    <iframe
                      src={data.village.mapsEmbedUrl}
                      className="w-full h-full border-0"
                      loading="lazy"
                      title="Peta Desa Cibeber"
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================= PROFIL & STRUKTUR ================= */}
        {page === 'profil' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14">
            <div className="max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-widest text-[#168A45] mb-2">
                Tentang Kelompok 37
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-4">
                Profil & Struktur Organisasi KKNT 37 Desa Cibeber
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                {data.settings.historyGroup}
              </p>
            </div>

            {/* Visi Misi Tujuan */}
            <div className="grid md:grid-cols-3 gap-6">
              <div className="rounded-2xl p-6 bg-[#0F4C28] text-white space-y-2">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#C9A227]">
                  Visi
                </h2>
                <p className="text-sm text-white/90 leading-relaxed">
                  {data.settings.vision}
                </p>
              </div>
              <div className="rounded-2xl p-6 bg-slate-50 border border-slate-200 space-y-2">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0F4C28]">
                  Misi
                </h2>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {data.settings.mission}
                </p>
              </div>
              <div className="rounded-2xl p-6 bg-slate-50 border border-slate-200 space-y-2">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0F4C28]">
                  Tujuan Pengabdian
                </h2>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {data.settings.objectives}
                </p>
              </div>
            </div>

            {/* Kartu Khusus DPL */}
            <div className="rounded-3xl bg-gradient-to-r from-[#0A361C] to-[#142657] text-white p-8 flex flex-col md:flex-row items-center gap-6">
              {data.leaders.dpl.photoUrl ? (
                <img
                  src={data.leaders.dpl.photoUrl}
                  alt={data.leaders.dpl.name}
                  className="w-24 h-24 rounded-2xl object-cover ring-2 ring-[#C9A227] shrink-0"
                />
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-[#C9A227] text-[#0A361C] text-2xl font-extrabold flex items-center justify-center shrink-0">
                  DPL
                </div>
              )}
              <div className="text-center md:text-left space-y-1.5">
                <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#C9A227] text-[11px] font-bold uppercase">
                  Dosen Pembimbing Lapangan
                </span>
                <h2 className="text-2xl font-extrabold">{data.leaders.dpl.name}</h2>
                <p className="text-sm text-white/80">{data.leaders.dpl.institution}</p>
                <p className="text-xs text-white/75 italic max-w-2xl pt-1">
                  &ldquo;{data.leaders.dpl.greeting}&rdquo;
                </p>
              </div>
            </div>

            {/* Struktur 12 Anggota */}
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    Struktur Anggota Kelompok 37 ({data.members.length} Mahasiswa)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Pilih tampilan Bagan Hierarki atau Direktori Kartu Anggota.
                  </p>
                </div>
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  <button
                    onClick={() => setOrgView('bagan')}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                      orgView === 'bagan'
                        ? 'bg-[#0F4C28] text-white shadow'
                        : 'text-slate-600'
                    }`}
                  >
                    Bagan Hierarki
                  </button>
                  <button
                    onClick={() => setOrgView('direktori')}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                      orgView === 'direktori'
                        ? 'bg-[#0F4C28] text-white shadow'
                        : 'text-slate-600'
                    }`}
                  >
                    Direktori Kartu
                  </button>
                </div>
              </div>

              {orgView === 'bagan' ? (
                <div className="space-y-8">
                  {divisions.map((divName) => {
                    const list = data.members.filter((m) => m.division === divName);
                    if (list.length === 0) return null;
                    return (
                      <div key={divName} className="space-y-3">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0F4C28]/10 text-[#0F4C28] text-xs font-extrabold uppercase tracking-wider">
                          <Layers className="w-3.5 h-3.5" /> {divName}
                        </div>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {list.map((m) => (
                            <div
                              key={m.id}
                              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4"
                            >
                              {m.photoUrl ? (
                                <img
                                  src={m.photoUrl}
                                  alt={m.name}
                                  className="w-16 h-16 rounded-2xl object-cover shrink-0"
                                />
                              ) : (
                                <div className="w-16 h-16 rounded-2xl bg-[#0F4C28] text-[#C9A227] font-extrabold text-lg flex items-center justify-center shrink-0">
                                  {m.name.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <h3 className="font-extrabold text-slate-900">
                                  {m.name}
                                </h3>
                                <p className="text-xs font-bold text-[#168A45]">
                                  {m.role}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {m.studyProgram}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {data.members.map((m) => (
                    <div
                      key={m.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 text-center shadow-sm space-y-3"
                    >
                      {m.photoUrl ? (
                        <img
                          src={m.photoUrl}
                          alt={m.name}
                          className="w-20 h-20 rounded-full object-cover mx-auto ring-2 ring-[#C9A227]"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-full bg-[#0F4C28]/10 text-[#0F4C28] font-extrabold text-xl flex items-center justify-center mx-auto">
                          {m.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-[10px] font-bold text-slate-600 mb-1">
                          {m.division}
                        </span>
                        <h3 className="font-extrabold text-slate-900">{m.name}</h3>
                        <p className="text-xs font-bold text-[#168A45]">{m.role}</p>
                        <p className="text-[11px] text-slate-500 mt-1">{m.bio}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= PROGRAM KERJA ================= */}
        {page === 'program' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#168A45] mb-2">
                Agenda Pengabdian
              </p>
              <h1 className="text-3xl font-extrabold text-slate-900">
                Program Kerja KKNT Kelompok 37
              </h1>
            </div>

            <div className="flex flex-wrap gap-2">
              {['Semua', ...PROGRAM_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setProgFilter(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                    progFilter === cat
                      ? 'bg-[#0F4C28] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPrograms.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setSelectedProg(p)}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-md transition cursor-pointer flex flex-col"
                >
                  {p.photoUrl && (
                    <img
                      src={p.photoUrl}
                      alt={p.title}
                      className="w-full h-44 object-cover"
                    />
                  )}
                  <div className="p-6 flex-1 flex flex-col space-y-2.5">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="px-2.5 py-1 rounded-md bg-[#0F4C28]/10 text-[#0F4C28] font-bold">
                        {p.category}
                      </span>
                      <span className="font-bold text-slate-500">{p.status}</span>
                    </div>
                    <h2 className="text-lg font-extrabold text-slate-900">{p.title}</h2>
                    <p className="text-sm text-slate-600 flex-1">{p.summary}</p>
                    <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                      PJ: <strong>{p.pic || 'Kelompok 37'}</strong>
                    </p>
                  </div>
                </div>
              ))}
              {filteredPrograms.length === 0 && (
                <p className="text-sm text-slate-500 col-span-full py-10 text-center border border-dashed rounded-2xl">
                  Belum ada program kerja pada kategori ini.
                </p>
              )}
            </div>
          </div>
        )}

        {/* ================= KEGIATAN ================= */}
        {page === 'kegiatan' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#168A45] mb-2">
                Log Lapangan
              </p>
              <h1 className="text-3xl font-extrabold text-slate-900">
                Agenda & Dokumentasi Kegiatan
              </h1>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              {data.activities.map((a) => (
                <div
                  key={a.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col"
                >
                  {a.photoUrl && (
                    <img
                      src={a.photoUrl}
                      alt={a.title}
                      className="w-full h-52 object-cover"
                    />
                  )}
                  <div className="p-6 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                        {a.status}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> {a.date}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> {a.location}
                      </span>
                    </div>
                    <h2 className="text-lg font-extrabold text-slate-900">{a.title}</h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {a.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= BERITA ================= */}
        {page === 'berita' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
            {selectedArticle ? (
              <article className="max-w-3xl mx-auto space-y-6">
                <button
                  onClick={() => setSelectedArticle(null)}
                  className="text-xs font-bold text-[#0F4C28] hover:underline"
                >
                  ← Kembali ke Daftar Berita
                </button>
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#168A45]">
                    {selectedArticle.category} • {selectedArticle.date} •{' '}
                    {selectedArticle.author}
                  </span>
                  <h1 className="text-3xl font-extrabold text-slate-900 leading-tight">
                    {selectedArticle.title}
                  </h1>
                </div>
                {selectedArticle.photoUrl && (
                  <img
                    src={selectedArticle.photoUrl}
                    alt={selectedArticle.title}
                    className="w-full rounded-2xl object-cover max-h-[460px]"
                  />
                )}
                <div className="text-base text-slate-700 leading-relaxed whitespace-pre-line">
                  {selectedArticle.content}
                </div>
              </article>
            ) : (
              <>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#168A45] mb-2">
                    Publikasi Resmi
                  </p>
                  <h1 className="text-3xl font-extrabold text-slate-900">
                    Berita & Liputan KKNT 37
                  </h1>
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-2">
                    {['Semua', ...NEWS_CATEGORIES].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => {
                          setNewsCat(cat);
                          setNewsPage(1);
                        }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
                          newsCat === cat
                            ? 'bg-[#0F4C28] text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full md:w-72">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      value={newsSearch}
                      onChange={(e) => {
                        setNewsSearch(e.target.value);
                        setNewsPage(1);
                      }}
                      placeholder="Cari berita..."
                      className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  {pagedArticles.map((art) => (
                    <article
                      key={art.id}
                      onClick={() => setSelectedArticle(art)}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md cursor-pointer flex flex-col"
                    >
                      <div className="aspect-[16/10] bg-slate-100 flex items-center justify-center overflow-hidden">
                        {art.photoUrl ? (
                          <img
                            src={art.photoUrl}
                            alt={art.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <FileText className="w-10 h-10 text-slate-300" />
                        )}
                      </div>
                      <div className="p-6 flex-1 flex flex-col">
                        <span className="text-xs font-bold text-[#168A45] mb-1.5">
                          {art.category} • {art.date}
                        </span>
                        <h2 className="text-base font-extrabold text-slate-900 mb-2">
                          {art.title}
                        </h2>
                        <p className="text-sm text-slate-600 line-clamp-3 flex-1 mb-4">
                          {art.excerpt}
                        </p>
                        <span className="text-xs font-bold text-[#0F4C28]">
                          Baca Selengkapnya →
                        </span>
                      </div>
                    </article>
                  ))}
                </div>

                {totalNewsPages > 1 && (
                  <div className="flex justify-center gap-2 pt-4">
                    {Array.from({ length: totalNewsPages }, (_, i) => i + 1).map(
                      (n) => (
                        <button
                          key={n}
                          onClick={() => setNewsPage(n)}
                          className={`w-9 h-9 rounded-lg text-xs font-bold ${
                            n === newsPage
                              ? 'bg-[#0F4C28] text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {n}
                        </button>
                      )
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ================= GALERI ================= */}
        {page === 'galeri' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#168A45] mb-2">
                Arsip Visual
              </p>
              <h1 className="text-3xl font-extrabold text-slate-900">
                Galeri Dokumentasi KKNT 37
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              {['Semua', ...GALLERY_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setGalFilter(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
                    galFilter === cat
                      ? 'bg-[#0F4C28] text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
              {filteredGalleries.map((g) => (
                <div
                  key={g.id}
                  onClick={() => setLightbox(g)}
                  className="break-inside-avoid bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm cursor-pointer group"
                >
                  <img
                    src={g.photoUrl}
                    alt={g.title}
                    className="w-full h-auto object-cover group-hover:scale-[1.02] transition duration-300"
                  />
                  <div className="p-4">
                    <p className="text-[11px] font-bold text-[#168A45] uppercase">
                      {g.category}
                    </p>
                    <h3 className="font-extrabold text-sm text-slate-900">
                      {g.title}
                    </h3>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= DATA DESA ================= */}
        {page === 'desa' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#168A45] mb-2">
                Profil Wilayah Pengabdian
              </p>
              <h1 className="text-3xl font-extrabold text-slate-900">
                {data.village.villageName}, {data.village.district},{' '}
                {data.village.regency}
              </h1>
            </div>

            {data.village.bannerPhotoUrl && (
              <img
                src={data.village.bannerPhotoUrl}
                alt="Desa Cibeber"
                className="w-full h-72 object-cover rounded-3xl border border-slate-200"
              />
            )}

            <div className="grid md:grid-cols-2 gap-6">
              {[
                { title: 'Sejarah Desa', val: data.village.history },
                { title: 'Kondisi Geografis', val: data.village.geography },
                { title: 'Potensi Desa', val: data.village.villagePotential },
                { title: 'Kondisi Sosial Masyarakat', val: data.village.socialCondition },
                { title: 'Potensi Ekonomi & UMKM', val: data.village.economicPotential },
                { title: 'Pendidikan', val: data.village.educationInfo },
                { title: 'Sarana Keagamaan', val: data.village.religiousFacilities },
              ].map((sec) => (
                <div
                  key={sec.title}
                  className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-2"
                >
                  <h2 className="text-base font-extrabold text-[#0F4C28]">
                    {sec.title}
                  </h2>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {sec.val}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-3xl overflow-hidden border border-slate-200 h-96">
              <iframe
                src={data.village.mapsEmbedUrl}
                className="w-full h-full border-0"
                loading="lazy"
                title="Peta Lokasi Desa Cibeber"
              />
            </div>
          </div>
        )}

        {/* ================= TRANSPARANSI PUBLIK ================= */}
        {page === 'transparansi' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#168A45] mb-2">
                Akuntabilitas Kelompok 37
              </p>
              <h1 className="text-3xl font-extrabold text-slate-900">
                Transparansi Keuangan & Realisasi Program
              </h1>
            </div>

            <div className="grid sm:grid-cols-3 gap-5">
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">Total Pemasukan</p>
                <p className="text-2xl font-extrabold text-emerald-700 mt-1">
                  {formatRp(totalIn)}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">Total Pengeluaran</p>
                <p className="text-2xl font-extrabold text-red-600 mt-1">
                  {formatRp(totalOut)}
                </p>
              </div>
              <div className="bg-[#0F4C28] text-white rounded-2xl p-6 shadow-sm">
                <p className="text-xs font-semibold text-white/75">Saldo Kas Saat Ini</p>
                <p className="text-2xl font-extrabold text-[#C9A227] mt-1">
                  {formatRp(balance)}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Tanggal</th>
                    <th className="px-5 py-3.5">Kategori & Keterangan</th>
                    <th className="px-5 py-3.5 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data.finance.transactions || []).map((t) => (
                    <tr key={t.id}>
                      <td className="px-5 py-3.5 text-slate-500 whitespace-nowrap">
                        {t.date}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-bold text-slate-900">{t.category}</span> —{' '}
                        <span className="text-slate-600">{t.description}</span>
                      </td>
                      <td
                        className={`px-5 py-3.5 text-right font-extrabold whitespace-nowrap ${
                          t.type === 'pemasukan' ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {t.type === 'pemasukan' ? '+' : '-'} {formatRp(t.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= KONTAK ================= */}
        {page === 'kontak' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid lg:grid-cols-2 gap-10">
            <div className="space-y-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#168A45] mb-2">
                  Hubungi Kami
                </p>
                <h1 className="text-3xl font-extrabold text-slate-900">
                  Posko KKNT Kelompok 37 Desa Cibeber
                </h1>
              </div>
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex gap-4">
                  <MapPin className="w-5 h-5 text-[#0F4C28] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-sm text-slate-900">Alamat Posko</p>
                    <p className="text-sm text-slate-600">{data.settings.poskoAddress}</p>
                  </div>
                </div>
                <a
                  href={`mailto:${data.settings.contactEmail}`}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-[#168A45] transition flex gap-4"
                >
                  <Mail className="w-5 h-5 text-[#0F4C28] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-sm text-slate-900">Email Resmi</p>
                    <p className="text-sm text-slate-600">{data.settings.contactEmail}</p>
                  </div>
                </a>
                <a
                  href={whatsappUrl || '#'}
                  target={whatsappUrl ? '_blank' : undefined}
                  rel="noreferrer"
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-[#168A45] transition flex items-center justify-between gap-4"
                >
                  <div className="flex gap-4">
                    <Phone className="w-5 h-5 text-[#0F4C28] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-sm text-slate-900">Telepon / WhatsApp</p>
                      <p className="text-sm text-slate-600">{data.settings.contactPhone}</p>
                    </div>
                  </div>
                  {whatsappUrl && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#168A45] text-white text-xs font-bold shrink-0">
                      <MessageCircle className="w-3.5 h-3.5" /> Chat WA
                    </span>
                  )}
                </a>
                {(igInfo || ttInfo || ytInfo || extraSocialInfo) && (
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <p className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <Globe className="w-4 h-4 text-[#0F4C28]" /> Media Sosial Resmi
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {igInfo && (
                        <a
                          href={igInfo.href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#0F4C28] text-xs font-bold text-slate-800"
                        >
                          <span>Instagram</span>
                          {igInfo.displayHandle && (
                            <span className="text-[#168A45]">{igInfo.displayHandle}</span>
                          )}
                          <ExternalLink className="w-3 h-3 text-slate-400" />
                        </a>
                      )}
                      {ttInfo && (
                        <a
                          href={ttInfo.href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#0F4C28] text-xs font-bold text-slate-800"
                        >
                          <span>TikTok</span>
                          {ttInfo.displayHandle && (
                            <span className="text-[#168A45]">{ttInfo.displayHandle}</span>
                          )}
                          <ExternalLink className="w-3 h-3 text-slate-400" />
                        </a>
                      )}
                      {ytInfo && (
                        <a
                          href={ytInfo.href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#0F4C28] text-xs font-bold text-slate-800"
                        >
                          <span>YouTube</span>
                          {ytInfo.displayHandle && (
                            <span className="text-[#168A45]">{ytInfo.displayHandle}</span>
                          )}
                          <ExternalLink className="w-3 h-3 text-slate-400" />
                        </a>
                      )}
                      {extraSocialInfo && (
                        <a
                          href={extraSocialInfo.href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#0F4C28] text-xs font-bold text-slate-800"
                        >
                          <span>{extraSocialInfo.name}</span>
                          {extraSocialInfo.displayHandle && (
                            <span className="text-[#168A45]">
                              {extraSocialInfo.displayHandle}
                            </span>
                          )}
                          <ExternalLink className="w-3 h-3 text-slate-400" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="rounded-3xl overflow-hidden border border-slate-200 min-h-[340px]">
              <iframe
                src={data.village.mapsEmbedUrl}
                className="w-full h-full border-0"
                loading="lazy"
                title="Peta Posko KKNT 37 Desa Cibeber"
              />
            </div>
          </div>
        )}
      </main>

      {/* MODAL DETAIL PROGRAM */}
      {selectedProg && (
        <div
          onClick={() => setSelectedProg(null)}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-xl w-full overflow-hidden shadow-2xl"
          >
            {selectedProg.photoUrl && (
              <img
                src={selectedProg.photoUrl}
                alt={selectedProg.title}
                className="w-full h-56 object-cover"
              />
            )}
            <div className="p-6 space-y-3">
              <div className="flex justify-between items-center">
                <span className="px-2.5 py-1 rounded-md bg-[#0F4C28]/10 text-[#0F4C28] text-xs font-bold">
                  {selectedProg.category} • {selectedProg.status}
                </span>
                <button
                  onClick={() => setSelectedProg(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <h3 className="text-xl font-extrabold text-slate-900">
                {selectedProg.title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {selectedProg.description || selectedProg.summary}
              </p>
              <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                <p>
                  <strong>Sasaran:</strong> {selectedProg.target || 'Masyarakat Desa Cibeber'}
                </p>
                <p>
                  <strong>Penanggung Jawab:</strong> {selectedProg.pic || 'Kelompok 37'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LIGHTBOX GALERI */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-white rounded-3xl overflow-hidden"
          >
            <button
              onClick={() => setLightbox(null)}
              className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightbox.photoUrl}
              alt={lightbox.title}
              className="w-full max-h-[75vh] object-contain bg-slate-950"
            />
            <div className="p-5">
              <p className="text-xs font-bold text-[#168A45] uppercase">
                {lightbox.category}
              </p>
              <h3 className="text-lg font-extrabold text-slate-900">
                {lightbox.title}
              </h3>
              {lightbox.caption && (
                <p className="text-sm text-slate-600 mt-1">{lightbox.caption}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="bg-[#0A361C] text-white/85 mt-16 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-4">
            <div className="inline-block bg-white rounded-xl px-3.5 py-2">
              <img
                src={data.settings.logoUrl || DEFAULT_DATA.settings.logoUrl}
                alt="Logo KKNT 37"
                className="h-10 object-contain"
              />
            </div>
            <p className="text-sm font-bold text-white">
              {data.settings.siteName}
            </p>
            <p className="text-xs text-white/75 leading-relaxed max-w-md">
              {data.settings.tagline} — {data.settings.universityName}.{' '}
              {data.settings.locationLabel}.
            </p>
          </div>
          <div className="space-y-2.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#C9A227]">
              Navigasi Cepat
            </h4>
            <ul className="space-y-1.5 text-xs">
              {navItems.slice(0, 6).map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => navigate(item.id)}
                    className="hover:text-[#C9A227] transition"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#C9A227]">
              Kontak & Media Sosial
            </h4>
            <div className="space-y-2 text-xs">
              {data.settings.contactEmail && (
                <a
                  href={`mailto:${data.settings.contactEmail}`}
                  className="flex items-center gap-2 text-white/80 hover:text-[#C9A227] transition break-all"
                >
                  <Mail className="w-3.5 h-3.5 text-[#C9A227] shrink-0" />
                  <span>{data.settings.contactEmail}</span>
                </a>
              )}
              {data.settings.contactPhone && (
                <a
                  href={whatsappUrl || '#'}
                  target={whatsappUrl ? '_blank' : undefined}
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#168A45] hover:bg-[#1ea354] text-white font-semibold transition"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{data.settings.contactPhone}</span>
                </a>
              )}
            </div>
            <div className="flex flex-col gap-1.5 pt-1 text-xs">
              {igInfo && (
                <a
                  href={igInfo.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-white/85 hover:text-[#C9A227] transition"
                >
                  <span className="font-bold text-white">Instagram:</span>
                  <span>{igInfo.displayHandle || 'Kunjungi Profil'}</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
              )}
              {ttInfo && (
                <a
                  href={ttInfo.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-white/85 hover:text-[#C9A227] transition"
                >
                  <span className="font-bold text-white">TikTok:</span>
                  <span>{ttInfo.displayHandle || 'Kunjungi Profil'}</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
              )}
              {ytInfo && (
                <a
                  href={ytInfo.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-white/85 hover:text-[#C9A227] transition"
                >
                  <span className="font-bold text-white">YouTube:</span>
                  <span>{ytInfo.displayHandle || 'Kunjungi Channel'}</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
              )}
              {extraSocialInfo && (
                <a
                  href={extraSocialInfo.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-white/85 hover:text-[#C9A227] transition"
                >
                  <span className="font-bold text-white">{extraSocialInfo.name}:</span>
                  <span>{extraSocialInfo.displayHandle || 'Buka Tautan'}</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-white/60">
          © {new Date().getFullYear()} Portal Resmi KKN Kelompok 37 Desa Cibeber •{' '}
          {data.settings.universityName}
        </div>
      </footer>
    </div>
  );
}
