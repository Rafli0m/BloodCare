import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
    AlertTriangle,
    ArrowRight,
    BarChart3,
    Building2,
    CheckCircle2,
    ClipboardList,
    Droplets,
    ExternalLink,
    HeartHandshake,
    HeartPulse,
    LogOut,
    MapPin,
    Phone,
    RefreshCw,
    RotateCcw,
    Search,
    ShieldCheck,
    Siren,
    Sparkles,
    Stethoscope,
    Users,
    Warehouse,
} from 'lucide-react';
import { BloodCareLogo, DonorIllustration, HeartbeatPattern, KikoMascot } from './components/ui/Visuals';
import { Badge, Field, Metric, Panel, Select } from './components/ui/Base';
import { LoginPage } from './views/LoginPage';
import { RegisterPage } from './views/RegisterPage';
import { ResetPasswordPage } from './views/ResetPasswordPage';
import { RolePage } from './views/RolePage';
import { DonorSearchPanel, StockSearchPanel } from './components/panels/Panels';
import {
    apiRequest,
    facilityTypeOptions,
    formatDateTime,
    formatFacilityType,
    statusStyle,
    urgencyStyle,
} from './lib/api';

const emptyDashboard = {
    summary: {
        total_stok: 0,
        stok_menipis: 0,
        kantong_kedaluwarsa: 0,
        kantong_segera_kedaluwarsa: 0,
        permintaan_aktif: 0,
        donor_aktif: 0,
        fasilitas: 0,
    },
    stock_by_blood_type: [],
    low_stocks: [],
    recent_requests: [],
};

const emptyReferences = {
    golongan_darah: [],
    fasilitas_kesehatan: [],
    roles: [],
};

const rolePages = [
    { name: 'super_admin', slug: 'super-admin', label: 'Super Admin' },
    { name: 'admin_pmi', slug: 'admin-pmi', label: 'Admin PMI' },
    { name: 'admin_faskes', slug: 'admin-faskes', label: 'Admin Faskes' },
    { name: 'pendonor', slug: 'pendonor', label: 'Pendonor' },
];

const rolePageBySlug = Object.fromEntries(rolePages.map((role) => [role.slug, role]));

const facilityAccent = {
    pmi: { icon: Droplets, badge: 'bg-red-50 text-red-700 ring-red-200/70', iconWrap: 'bg-red-50 text-red-600 ring-red-100' },
    rumah_sakit: { icon: Building2, badge: 'bg-sky-50 text-sky-700 ring-sky-200/70', iconWrap: 'bg-sky-50 text-sky-600 ring-sky-100' },
    puskesmas: { icon: HeartPulse, badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200/70', iconWrap: 'bg-emerald-50 text-emerald-600 ring-emerald-100' },
    klinik: { icon: Stethoscope, badge: 'bg-violet-50 text-violet-700 ring-violet-200/70', iconWrap: 'bg-violet-50 text-violet-600 ring-violet-100' },
};

const portalTabs = [
    { id: 'beranda', label: 'Beranda', icon: BarChart3 },
    { id: 'cari-stok', label: 'Cari Stok', icon: Search },
    { id: 'cari-donor', label: 'Cari Pendonor', icon: Users },
    { id: 'faskes', label: 'Fasilitas Kesehatan', icon: Warehouse },
    { id: 'kebutuhan-darurat', label: 'Kebutuhan Darurat', icon: Siren },
    { id: 'info-donor', label: 'Informasi Donor', icon: HeartPulse },
];

function App() {
    const pathname = window.location.pathname;
    const currentRoleSlug = pathname.match(/^\/roles\/([^/]+)$/)?.[1] ?? null;
    const currentRolePage = currentRoleSlug ? rolePageBySlug[currentRoleSlug] : null;
    const resetPasswordToken = pathname.match(/^\/reset-password\/([^/]+)$/)?.[1] ?? null;
    const isLoginRoute = pathname === '/login';
    const isRegisterRoute = pathname === '/register';
    const isPortalRoute = !isLoginRoute && !isRegisterRoute && !resetPasswordToken && !currentRolePage;

    const [dashboard, setDashboard] = useState(emptyDashboard);
    const [references, setReferences] = useState(emptyReferences);
    const [auth, setAuth] = useState({ authenticated: false, user: null });
    const [loading, setLoading] = useState(!resetPasswordToken);
    const [loadError, setLoadError] = useState('');

    const [facilities, setFacilities] = useState([]);
    const [facilityQuery, setFacilityQuery] = useState({ search: '', jenis_faskes: '', latitude: '', longitude: '' });
    const [emergencyNeeds, setEmergencyNeeds] = useState([]);
    const [needsFilter, setNeedsFilter] = useState({ golongan: '', rhesus: '', tingkat_urgensi: '' });
    const [donorInfo, setDonorInfo] = useState({ statistik: null, syarat_donor: [] });
    const [activeTab, setActiveTab] = useState('beranda');

    function fetchSession() {
        return fetch('/session', {
            credentials: 'same-origin',
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        })
            .then((response) => (response.ok ? response.json() : { authenticated: false, user: null }))
            .catch(() => ({ authenticated: false, user: null }));
    }

    function loadPortalData() {
        setLoading(true);
        Promise.all([
            apiRequest('/api/dashboard'),
            apiRequest('/api/references'),
            fetchSession(),
            apiRequest('/api/fasilitas-kesehatan/publik'),
            apiRequest('/api/kebutuhan-darah'),
            apiRequest('/api/info-donor'),
        ])
            .then(([dashboardData, referenceData, sessionData, facilityData, needsData, donorData]) => {
                setDashboard(dashboardData);
                setReferences(referenceData);
                setAuth(sessionData);
                setFacilities(facilityData.data ?? []);
                setEmergencyNeeds(needsData.data ?? []);
                setDonorInfo({
                    statistik: donorData.statistik ?? donorData,
                    syarat_donor: donorData.syarat_donor ?? [],
                });
                setLoadError('');
            })
            .catch((error) => setLoadError(error.message))
            .finally(() => setLoading(false));
    }

    useEffect(() => {
        if (resetPasswordToken) {
            setLoading(false);
            return;
        }

        if (isLoginRoute) {
            fetchSession()
                .then((sessionData) => setAuth(sessionData))
                .finally(() => setLoading(false));
            return;
        }

        if (isRegisterRoute || currentRolePage) {
            Promise.all([apiRequest('/api/references'), fetchSession()])
                .then(([referenceData, sessionData]) => {
                    setReferences(referenceData);
                    setAuth(sessionData);
                    setLoadError('');
                })
                .catch((error) => setLoadError(error.message))
                .finally(() => setLoading(false));
            return;
        }

        loadPortalData();
    }, []);

    const maxStock = useMemo(
        () => Math.max(...dashboard.stock_by_blood_type.map((item) => item.total_kantong), 1),
        [dashboard.stock_by_blood_type],
    );

    if (isLoginRoute) {
        return <LoginPage auth={auth} loading={loading} loadError={loadError} />;
    }

    if (isRegisterRoute) {
        return <RegisterPage auth={auth} loading={loading} loadError={loadError} references={references} />;
    }

    if (resetPasswordToken) {
        return <ResetPasswordPage token={resetPasswordToken} />;
    }

    if (currentRolePage) {
        return <RolePage auth={auth} references={references} rolePage={currentRolePage} />;
    }

    function filterFacilities(nextQuery = facilityQuery) {
        const params = new URLSearchParams();
        if (nextQuery.search.trim()) params.set('search', nextQuery.search.trim());
        if (nextQuery.jenis_faskes) params.set('jenis_faskes', nextQuery.jenis_faskes);
        if (nextQuery.latitude && nextQuery.longitude) {
            params.set('latitude', nextQuery.latitude);
            params.set('longitude', nextQuery.longitude);
        }

        apiRequest(`/api/fasilitas-kesehatan/publik?${params.toString()}`)
            .then((res) => {
                setFacilities(res.data ?? []);
                setLoadError('');
            })
            .catch((err) => setLoadError(err.message));
    }

    function resetFacilityFilter() {
        const cleared = { search: '', jenis_faskes: '', latitude: '', longitude: '' };
        setFacilityQuery(cleared);
        filterFacilities(cleared);
    }

    function sortFacilitiesByLocation() {
        if (!navigator.geolocation) {
            setLoadError('Browser tidak mendukung geolokasi.');
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const nextQuery = {
                    ...facilityQuery,
                    latitude: pos.coords.latitude.toFixed(6),
                    longitude: pos.coords.longitude.toFixed(6),
                };
                setFacilityQuery(nextQuery);
                filterFacilities(nextQuery);
            },
            () => setLoadError('Akses lokasi ditolak atau tidak tersedia.'),
        );
    }

    function filterEmergencyNeeds(event, override = null) {
        if (event) event.preventDefault();
        const activeFilter = override ?? needsFilter;
        const params = new URLSearchParams();
        if (activeFilter.golongan) params.set('golongan', activeFilter.golongan);
        if (activeFilter.rhesus) params.set('rhesus', activeFilter.rhesus);
        if (activeFilter.tingkat_urgensi) params.set('tingkat_urgensi', activeFilter.tingkat_urgensi);

        apiRequest(`/api/kebutuhan-darah?${params.toString()}`)
            .then((res) => {
                setEmergencyNeeds(res.data ?? []);
                setLoadError('');
            })
            .catch((err) => setLoadError(err.message));
    }

    function resetNeedsFilter() {
        const cleared = { golongan: '', rhesus: '', tingkat_urgensi: '' };
        setNeedsFilter(cleared);
        filterEmergencyNeeds(null, cleared);
    }

    function handleLogout() {
        apiRequest('/logout', { method: 'POST' }).finally(() => {
            window.location.href = '/';
        });
    }

    const donorStats = donorInfo.statistik;
    const donorRequirements = donorInfo.syarat_donor ?? [];
    const urgentCount = emergencyNeeds.filter((item) => item.tingkat_urgensi === 'darurat').length;

    return (
        <main className="min-h-screen flex flex-col">
            <header className="sticky top-0 z-30 border-b border-zinc-200/70 bg-white/85 backdrop-blur-xl shadow-xs">
                <div className="mx-auto flex max-w-7xl flex-col gap-3.5 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
                    <button
                        type="button"
                        onClick={() => setActiveTab('beranda')}
                        className="flex items-center gap-3 text-left group self-start"
                    >
                        <div className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-rose-50 to-red-100/70 ring-1 ring-red-200/60 shadow-xs group-hover:scale-105 transition-transform">
                            <BloodCareLogo size={34} />
                        </div>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-black tracking-tight bg-gradient-to-r from-red-600 via-red-700 to-rose-700 bg-clip-text text-transparent">
                                BloodCare
                            </h1>
                            <p className="text-[11px] text-zinc-500 font-bold tracking-widest uppercase">Portal DarahSiaga</p>
                        </div>
                    </button>

                    <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm sm:self-end lg:self-auto">
                        <button
                            type="button"
                            onClick={loadPortalData}
                            title="Segarkan data stok dan permintaan"
                            className="inline-flex items-center gap-2 rounded-xl bg-emerald-50/90 px-3 py-2 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200/80 hover:bg-emerald-100 transition-colors"
                        >
                            {loading ? (
                                <RefreshCw size={13} className="animate-spin" />
                            ) : (
                                <span className="size-2 rounded-full bg-emerald-500 animate-pulse-soft" />
                            )}
                            {loading ? 'Sinkronisasi...' : 'Live Sync'}
                        </button>

                        {auth.authenticated ? (
                            <>
                                <a
                                    href={auth.user?.role_url ?? '/'}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-4 py-2 font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all"
                                >
                                    Dashboard ({auth.user?.name})
                                </a>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 font-bold text-zinc-700 hover:bg-zinc-50 transition-colors"
                                >
                                    <LogOut size={14} /> Keluar
                                </button>
                            </>
                        ) : (
                            <>
                                <a
                                    href="/register"
                                    className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 py-2 font-bold text-zinc-700 hover:border-red-200 hover:bg-rose-50/40 hover:text-red-700 transition-all"
                                >
                                    Daftar Pendonor
                                </a>
                                <a
                                    href="/login"
                                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-4 py-2 font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all"
                                >
                                    Masuk <ArrowRight size={14} />
                                </a>
                            </>
                        )}
                    </div>
                </div>

                <div className="border-t border-zinc-100/90 bg-zinc-50/60">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-2" aria-label="Navigasi Portal">
                            {portalTabs.map((tab) => {
                                const isActive = activeTab === tab.id;
                                const Icon = tab.icon;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        aria-current={isActive ? 'page' : undefined}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
                                            isActive
                                                ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/20'
                                                : 'text-zinc-600 hover:bg-white hover:text-zinc-950 hover:shadow-xs'
                                        }`}
                                    >
                                        <Icon size={15} className={isActive ? 'text-white' : 'text-zinc-400'} />
                                        {tab.label}
                                        {tab.id === 'kebutuhan-darurat' && emergencyNeeds.length > 0 && (
                                            <span
                                                className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                                                    isActive ? 'bg-white/25 text-white' : 'bg-red-100 text-red-700'
                                                }`}
                                            >
                                                {emergencyNeeds.length}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </nav>
                    </div>
                </div>
            </header>

            <div className="mx-auto max-w-7xl w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
                {loadError && (
                    <div role="alert" className="mb-6 rounded-2xl bg-red-50 px-4 py-3.5 text-sm font-semibold text-red-700 ring-1 ring-red-200 flex items-center justify-between gap-3">
                        <span>⚠ {loadError}</span>
                        <button
                            type="button"
                            onClick={loadPortalData}
                            className="rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-700 shrink-0"
                        >
                            Coba Lagi
                        </button>
                    </div>
                )}

                {activeTab === 'beranda' && (
                    <div className="space-y-6 animate-fade-up">
                        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-red-700 via-red-600 to-rose-700 p-7 sm:p-10 lg:px-12 lg:py-12 text-white shadow-xl shadow-red-900/15">
                            <div className="absolute -right-24 -top-24 size-96 rounded-full bg-white/10 blur-3xl" />
                            <div className="absolute -left-24 -bottom-24 size-80 rounded-full bg-black/20 blur-3xl" />
                            <HeartbeatPattern className="pointer-events-none absolute inset-x-0 bottom-6 w-full text-white/10" />

                            <div className="relative grid items-center gap-8 lg:grid-cols-[1.45fr_1fr]">
                                <div className="space-y-5 text-left">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-white ring-1 ring-white/25">
                                            <Sparkles size={12} />
                                            Jaringan DarahSiaga
                                        </span>
                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/15 backdrop-blur-md px-3 py-1 text-xs font-semibold text-rose-100 ring-1 ring-white/10">
                                            <ShieldCheck size={12} />
                                            Privasi Pasien & Pendonor Terlindungi
                                        </span>
                                    </div>

                                    <h2 className="text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl leading-[1.12]">
                                        Setetes Kasih, <span className="text-rose-200">Sejuta Harapan</span>
                                    </h2>

                                    <p className="text-sm sm:text-base text-rose-100/95 max-w-xl leading-relaxed font-medium">
                                        Pantau ketersediaan stok darah secara real-time di PMI, rumah sakit, puskesmas, dan klinik mitra. Temukan lokasi stok terdekat atau bergabung menjadi pendonor sukarela bersama <strong>BloodCare</strong>.
                                    </p>

                                    <div className="pt-1 flex flex-wrap gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setActiveTab('cari-stok')}
                                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-red-700 shadow-lg shadow-black/10 hover:bg-rose-50 hover:-translate-y-0.5 transition-all"
                                        >
                                            <Search size={16} />
                                            Cari Stok Darah
                                        </button>
                                        <a
                                            href="/register"
                                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/15 backdrop-blur-md hover:bg-white/25 px-5 py-3 text-sm font-bold text-white ring-1 ring-white/30 hover:-translate-y-0.5 transition-all"
                                        >
                                            <HeartHandshake size={16} />
                                            Jadi Pendonor Aktif
                                        </a>
                                    </div>
                                </div>

                                <div className="flex justify-center lg:justify-end">
                                    <div className="relative flex flex-col items-center">
                                        <div className="rounded-full bg-white/12 p-5 ring-1 ring-white/25 backdrop-blur-xs shadow-2xl">
                                            <KikoMascot size={195} />
                                        </div>
                                        <div className="mt-3 bg-white text-zinc-900 px-4 py-1.5 rounded-full text-xs font-extrabold shadow-lg border border-rose-100 whitespace-nowrap">
                                            "Yuk, bantu sesama lewat donor darah!"
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {emergencyNeeds.length > 0 && (
                            <div className="rounded-2xl border border-red-200/80 bg-gradient-to-r from-red-50 via-rose-50/70 to-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 text-left">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="grid size-10 place-items-center rounded-xl bg-red-600 text-white shadow-sm shadow-red-600/25 shrink-0">
                                        <Siren size={19} />
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-sm font-extrabold text-zinc-950">
                                            {emergencyNeeds.length} Kebutuhan Darah Aktif {urgentCount > 0 ? `(${urgentCount} Darurat)` : ''}
                                        </div>
                                        <p className="text-xs text-zinc-600 truncate">
                                            Golongan dibutuhkan:{' '}
                                            <strong className="text-red-700">
                                                {[...new Set(emergencyNeeds.map((item) => item.golongan))].join(', ')}
                                            </strong>
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('kebutuhan-darurat')}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-red-700 transition-colors shrink-0"
                                >
                                    Lihat Kebutuhan <ArrowRight size={14} />
                                </button>
                            </div>
                        )}

                        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <Metric icon={Warehouse} label="Total Stok Darah" value={dashboard.summary.total_stok} tone="red" suffix="kantong" />
                            <Metric icon={AlertTriangle} label="Lokasi Stok Menipis" value={dashboard.summary.stok_menipis} tone="amber" suffix="lokasi" />
                            <Metric icon={ClipboardList} label="Permintaan Aktif" value={dashboard.summary.permintaan_aktif} tone="sky" suffix="request" />
                            <Metric icon={Users} label="Pendonor Siap Donor" value={dashboard.summary.donor_aktif} tone="emerald" suffix="orang" />
                        </section>

                        <section className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
                            <Panel
                                title="Stok Darah Real-Time per Golongan"
                                subtitle="Distribusi stok terkonsolidasi dari seluruh fasilitas kesehatan mitra."
                                icon={BarChart3}
                                action={
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-red-700 ring-1 ring-red-200/70">
                                        <Warehouse size={12} />
                                        {dashboard.summary.fasilitas} Fasilitas
                                    </span>
                                }
                            >
                                <div className="grid gap-3.5 sm:grid-cols-2">
                                    {dashboard.stock_by_blood_type.map((item) => {
                                        const stockStatus =
                                            item.total_kantong > 30
                                                ? { text: 'Aman', color: 'text-emerald-700 bg-emerald-50 ring-emerald-200', bar: 'from-emerald-500 to-teal-600' }
                                                : item.total_kantong <= 5
                                                  ? { text: 'Kritis', color: 'text-red-700 bg-red-50 ring-red-200', bar: 'from-red-600 to-rose-600' }
                                                  : { text: 'Cukup', color: 'text-amber-800 bg-amber-50 ring-amber-200', bar: 'from-red-500 to-rose-600' };

                                        return (
                                            <div
                                                key={item.id}
                                                className="group rounded-2xl border border-zinc-200/80 bg-gradient-to-b from-white to-zinc-50/50 p-4 shadow-xs hover:border-red-200 hover:shadow-md transition-all duration-300 text-left"
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="grid size-12 place-items-center rounded-xl bg-gradient-to-br from-rose-50 to-red-100/80 text-lg font-black text-red-700 ring-1 ring-red-200/70 group-hover:scale-105 transition-transform">
                                                            {item.label}
                                                        </div>
                                                        <div>
                                                            <div className="flex items-center gap-1.5">
                                                                <span className="text-xl font-extrabold text-zinc-950 tabular-nums">{item.total_kantong}</span>
                                                                <span className="text-xs font-semibold text-zinc-500">kantong</span>
                                                            </div>
                                                            <Badge className={`mt-0.5 ${stockStatus.color}`}>{stockStatus.text}</Badge>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="mt-3.5 h-2 rounded-full bg-zinc-100 overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full bg-gradient-to-r ${stockStatus.bar} transition-all duration-500`}
                                                        style={{ width: `${Math.max((item.total_kantong / maxStock) * 100, item.total_kantong > 0 ? 8 : 0)}%` }}
                                                    />
                                                </div>

                                                {item.breakdown && item.breakdown.length > 0 ? (
                                                    <div className="mt-3 space-y-1.5 border-t border-zinc-100 pt-2.5">
                                                        {item.breakdown.map((b, idx) => (
                                                            <div key={idx} className="flex justify-between items-center text-xs text-zinc-600 gap-2">
                                                                <span className="truncate font-medium" title={b.faskes}>
                                                                    {b.faskes}
                                                                </span>
                                                                <span className="font-bold text-red-700 tabular-nums shrink-0">{b.jumlah_kantong} ktg</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="mt-3 border-t border-zinc-100 pt-2 text-[11px] text-zinc-400 italic">
                                                        Belum ada stok tersedia di fasilitas
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </Panel>

                            <Panel
                                title="Prioritas Stok Kritis"
                                subtitle="Lokasi dengan stok ≤ 5 kantong yang memerlukan donor."
                                icon={AlertTriangle}
                            >
                                <div className="space-y-2.5">
                                    {dashboard.low_stocks.length > 0 ? (
                                        dashboard.low_stocks.map((stock) => (
                                            <div
                                                key={stock.id}
                                                className="relative overflow-hidden rounded-xl border border-zinc-200/80 bg-zinc-50/40 p-3.5 pl-4 flex items-center justify-between gap-3 hover:border-red-200 hover:bg-rose-50/30 transition-colors text-left"
                                            >
                                                <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-red-500 to-rose-600" />
                                                <div className="min-w-0">
                                                    <div className="font-bold text-zinc-950 truncate text-sm">{stock.faskes}</div>
                                                    <div className="text-xs text-zinc-500 mt-0.5">{formatFacilityType(stock.jenis_faskes)}</div>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <div className="font-black text-red-700 text-sm flex items-center justify-end gap-1.5">
                                                        <span className="size-2 rounded-full bg-red-600 animate-pulse-soft" />
                                                        {stock.golongan}
                                                    </div>
                                                    <div className="text-[11px] font-bold text-red-700 mt-0.5 bg-red-50 ring-1 ring-red-200/70 rounded-full px-2.5 py-0.5 inline-block tabular-nums">
                                                        {stock.jumlah_kantong} kantong
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="py-10 text-center space-y-2.5 rounded-xl bg-emerald-50/50 border border-emerald-200/60">
                                            <CheckCircle2 className="mx-auto text-emerald-600" size={34} />
                                            <p className="text-sm font-bold text-emerald-950">Semua stok darah dalam kondisi aman</p>
                                            <p className="text-xs text-emerald-700">Tidak ada lokasi dengan stok di bawah batas kritis.</p>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-5 pt-4 border-t border-zinc-100 flex items-center justify-between gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('cari-stok')}
                                        className="text-xs font-extrabold text-red-600 hover:text-red-700 inline-flex items-center gap-1"
                                    >
                                        Cari Stok Terdekat <ArrowRight size={13} />
                                    </button>
                                    <a href="/register" className="text-xs font-bold text-zinc-600 hover:text-zinc-950">
                                        Bantu Donor →
                                    </a>
                                </div>
                            </Panel>
                        </section>
                    </div>
                )}

                {activeTab === 'cari-stok' && (
                    <div className="animate-fade-up">
                        <StockSearchPanel />
                    </div>
                )}

                {activeTab === 'cari-donor' && (
                    <div className="animate-fade-up">
                        <DonorSearchPanel />
                    </div>
                )}

                {activeTab === 'faskes' && (
                    <div className="animate-fade-up">
                        <Panel
                            title="Fasilitas Kesehatan Terhubung"
                            subtitle="Daftar PMI, rumah sakit, puskesmas, dan klinik mitra jaringan DarahSiaga."
                            icon={Warehouse}
                            action={
                                <button
                                    type="button"
                                    onClick={sortFacilitiesByLocation}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-bold text-zinc-700 hover:border-red-200 hover:bg-rose-50/50 hover:text-red-700 transition-all"
                                >
                                    <MapPin size={14} className="text-red-500" /> Urutkan Terdekat
                                </button>
                            }
                        >
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    filterFacilities();
                                }}
                                className="grid gap-3 sm:grid-cols-[1fr_1.5fr_auto_auto]"
                            >
                                <Select
                                    label="Jenis Fasilitas"
                                    value={facilityQuery.jenis_faskes}
                                    onChange={(value) => {
                                        const next = { ...facilityQuery, jenis_faskes: value };
                                        setFacilityQuery(next);
                                        filterFacilities(next);
                                    }}
                                    options={[{ value: '', label: 'Semua Fasilitas' }, ...facilityTypeOptions]}
                                />
                                <Field
                                    label="Cari Nama atau Alamat"
                                    placeholder="Contoh: PMI atau Candisari"
                                    value={facilityQuery.search}
                                    onChange={(value) => setFacilityQuery({ ...facilityQuery, search: value })}
                                />
                                <button
                                    type="submit"
                                    className="h-10 self-end inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 text-sm font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700"
                                >
                                    <Search size={15} /> Filter
                                </button>
                                <button
                                    type="button"
                                    onClick={resetFacilityFilter}
                                    className="h-10 self-end inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
                                >
                                    <RotateCcw size={14} /> Reset
                                </button>
                            </form>

                            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {facilities.length > 0 ? (
                                    facilities.map((faskes) => {
                                        const theme = facilityAccent[faskes.jenis_faskes] ?? facilityAccent.rumah_sakit;
                                        const TypeIcon = theme.icon;

                                        return (
                                            <div
                                                key={faskes.id}
                                                className="group rounded-2xl border border-zinc-200/80 p-5 hover:-translate-y-0.5 hover:shadow-md hover:border-red-200/80 transition-all bg-white flex flex-col justify-between gap-4 text-left"
                                            >
                                                <div className="space-y-3">
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div className="flex items-center gap-3 min-w-0">
                                                            <div className={`grid size-10 place-items-center rounded-xl ring-1 shrink-0 ${theme.iconWrap}`}>
                                                                <TypeIcon size={18} />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <h3 className="font-extrabold text-zinc-950 text-sm sm:text-base truncate" title={faskes.nama_faskes}>
                                                                    {faskes.nama_faskes}
                                                                </h3>
                                                                <Badge className={`mt-1 ${theme.badge}`}>{formatFacilityType(faskes.jenis_faskes)}</Badge>
                                                            </div>
                                                        </div>
                                                        {faskes.jarak_km !== null && faskes.jarak_km !== undefined && (
                                                            <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-extrabold text-teal-700 ring-1 ring-teal-200/70 shrink-0 tabular-nums">
                                                                {faskes.jarak_km} km
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="flex items-start gap-2 text-xs sm:text-sm text-zinc-600 leading-relaxed">
                                                        <MapPin size={15} className="mt-0.5 shrink-0 text-red-500" />
                                                        <span className="line-clamp-2">{faskes.alamat}</span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between gap-2 border-t border-zinc-100 pt-3 text-xs">
                                                    {faskes.no_telepon ? (
                                                        <a
                                                            href={`tel:${faskes.no_telepon.replace(/[^0-9+]/g, '')}`}
                                                            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-50 px-2.5 py-1.5 font-bold text-zinc-700 ring-1 ring-zinc-200/80 hover:bg-red-50 hover:text-red-700 hover:ring-red-200 transition-colors"
                                                        >
                                                            <Phone size={12} /> {faskes.no_telepon}
                                                        </a>
                                                    ) : (
                                                        <span className="text-zinc-400">Kontak belum tersedia</span>
                                                    )}
                                                    {faskes.latitude && faskes.longitude && (
                                                        <a
                                                            href={`https://www.google.com/maps?q=${encodeURIComponent(`${faskes.latitude},${faskes.longitude}`)}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 font-bold text-red-700 ring-1 ring-red-200/60 hover:bg-red-600 hover:text-white transition-colors"
                                                        >
                                                            Peta <ExternalLink size={11} />
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="col-span-full py-10 text-center text-sm text-zinc-500 bg-zinc-50 rounded-2xl border border-dashed border-zinc-200">
                                        Tidak ada fasilitas kesehatan yang sesuai filter.
                                    </div>
                                )}
                            </div>
                        </Panel>
                    </div>
                )}

                {activeTab === 'kebutuhan-darurat' && (
                    <div className="animate-fade-up">
                        <Panel
                            title="Kebutuhan Darah Darurat & Aktif"
                            subtitle="Daftar permintaan darah aktif tanpa menampilkan data medis sensitif pasien."
                            icon={Siren}
                        >
                            <form onSubmit={filterEmergencyNeeds} className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto_auto]">
                                <Select
                                    label="Golongan"
                                    value={needsFilter.golongan}
                                    onChange={(v) => setNeedsFilter({ ...needsFilter, golongan: v })}
                                    options={[{ value: '', label: 'Semua' }, ...['A', 'B', 'AB', 'O'].map((v) => ({ value: v, label: v }))]}
                                />
                                <Select
                                    label="Rhesus"
                                    value={needsFilter.rhesus}
                                    onChange={(v) => setNeedsFilter({ ...needsFilter, rhesus: v })}
                                    options={[
                                        { value: '', label: 'Semua' },
                                        { value: '+', label: 'Positif (+)' },
                                        { value: '-', label: 'Negatif (-)' },
                                    ]}
                                />
                                <Select
                                    label="Urgensi"
                                    value={needsFilter.tingkat_urgensi}
                                    onChange={(v) => setNeedsFilter({ ...needsFilter, tingkat_urgensi: v })}
                                    options={[
                                        { value: '', label: 'Semua' },
                                        { value: 'darurat', label: 'Darurat' },
                                        { value: 'sedang', label: 'Sedang' },
                                        { value: 'rendah', label: 'Rendah' },
                                    ]}
                                />
                                <button
                                    type="submit"
                                    className="h-10 self-end inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 text-sm font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700"
                                >
                                    <Search size={15} /> Filter
                                </button>
                                <button
                                    type="button"
                                    onClick={resetNeedsFilter}
                                    className="h-10 self-end inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
                                >
                                    <RotateCcw size={14} /> Reset
                                </button>
                            </form>

                            <div className="mt-5 overflow-x-auto rounded-xl border border-zinc-200/80">
                                {emergencyNeeds.length > 0 ? (
                                    <table className="w-full min-w-[720px] text-left text-sm">
                                        <thead className="border-b border-zinc-200/80 bg-zinc-50/90 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                                            <tr>
                                                <th className="px-4 py-3 font-bold">Permintaan</th>
                                                <th className="px-4 py-3 font-bold">Fasilitas Peminta</th>
                                                <th className="px-4 py-3 font-bold">Golongan Darah</th>
                                                <th className="px-4 py-3 font-bold">Jumlah</th>
                                                <th className="px-4 py-3 font-bold">Urgensi</th>
                                                <th className="px-4 py-3 font-bold">Status</th>
                                                <th className="px-4 py-3 font-bold">Tanggal</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-zinc-100 bg-white">
                                            {emergencyNeeds.map((req) => (
                                                <tr key={req.id} className="hover:bg-rose-50/30 transition-colors">
                                                    <td className="px-4 py-3.5 font-bold text-zinc-900 tabular-nums">Kebutuhan #{req.id}</td>
                                                    <td className="px-4 py-3.5 font-medium text-zinc-700">{req.faskes?.nama_faskes ?? 'Fasilitas Kesehatan'}</td>
                                                    <td className="px-4 py-3.5">
                                                        <Badge className="bg-red-50 text-red-700 ring-red-200/70">{req.golongan}</Badge>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-zinc-950 font-extrabold tabular-nums">{req.jumlah_kantong} kantong</td>
                                                    <td className="px-4 py-3.5">
                                                        <Badge className={urgencyStyle[req.tingkat_urgensi] ?? 'bg-zinc-100 text-zinc-800'}>
                                                            {req.tingkat_urgensi === 'darurat' && (
                                                                <span className="size-1.5 rounded-full bg-red-600 animate-pulse-soft" />
                                                            )}
                                                            {req.tingkat_urgensi}
                                                        </Badge>
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <Badge className={statusStyle[req.status] ?? 'bg-zinc-100 text-zinc-800'}>{req.status}</Badge>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-zinc-500 text-xs">{formatDateTime(req.tanggal_permintaan)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                ) : (
                                    <div className="py-10 text-center text-sm text-zinc-500 bg-zinc-50">
                                        Belum ada kebutuhan darah aktif yang sesuai.
                                    </div>
                                )}
                            </div>
                        </Panel>
                    </div>
                )}

                {activeTab === 'info-donor' && (
                    <div className="space-y-6 animate-fade-up">
                        <div className="rounded-3xl border border-rose-200/60 bg-gradient-to-br from-white via-rose-50/30 to-red-50/50 p-6 sm:p-8 shadow-xs flex flex-col md:flex-row items-center gap-6">
                            <div className="shrink-0 bg-white p-4 rounded-2xl ring-1 ring-rose-100 shadow-sm">
                                <DonorIllustration size={150} />
                            </div>
                            <div className="space-y-2.5 text-left flex-1">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-extrabold text-red-700">
                                    <HeartPulse size={12} />
                                    Edukasi & Partisipasi Donor
                                </span>
                                <h2 className="text-2xl font-extrabold tracking-tight text-zinc-950">Mengapa Donor Darah Itu Penting?</h2>
                                <p className="text-zinc-600 text-sm leading-relaxed max-w-2xl">
                                    Setiap kantong darah yang Anda donorkan membantu pasien operasi darurat, penderita anemia berat, ibu melahirkan, serta menjaga kesehatan sirkulasi tubuh Anda melalui pemeriksaan rutin.
                                </p>
                            </div>
                            <a
                                href="/register"
                                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all shrink-0"
                            >
                                Daftar Pendonor <ArrowRight size={15} />
                            </a>
                        </div>

                        <div className="grid gap-6 lg:grid-cols-2">
                            <Panel title="Statistik Pendonor Aktif" subtitle="Sebaran pendonor sukarela yang siap dipanggil." icon={BarChart3}>
                                <div className="grid gap-4 grid-cols-2">
                                    <div className="rounded-2xl bg-gradient-to-br from-rose-50 to-red-50 p-5 text-center ring-1 ring-red-200/70">
                                        <div className="text-3xl sm:text-4xl font-black text-red-600 tabular-nums">{donorStats?.total_donor_aktif ?? 0}</div>
                                        <div className="text-xs text-red-900/80 font-bold mt-1">Pendonor Siap Donor</div>
                                    </div>
                                    <div className="rounded-2xl bg-zinc-50 p-5 text-center ring-1 ring-zinc-200/80">
                                        <div className="text-3xl sm:text-4xl font-black text-zinc-800 tabular-nums">{donorStats?.total_pendonor_terdaftar ?? 0}</div>
                                        <div className="text-xs text-zinc-600 font-bold mt-1">Total Terdaftar</div>
                                    </div>
                                </div>

                                <div className="mt-6">
                                    <h3 className="font-bold text-zinc-900 text-xs uppercase tracking-wider mb-3 text-left">
                                        Pendonor Siap Sedia per Golongan Darah
                                    </h3>
                                    <div className="grid gap-2.5 grid-cols-2">
                                        {donorStats?.donor_by_blood_type?.map((item, idx) => (
                                            <div
                                                key={idx}
                                                className="flex justify-between items-center border border-zinc-200/80 rounded-xl p-3 text-sm bg-zinc-50/50 hover:border-red-200 hover:bg-rose-50/30 transition-colors"
                                            >
                                                <span className="font-black text-red-700 bg-red-50 size-8 grid place-items-center rounded-lg ring-1 ring-red-200/70">
                                                    {item.label}
                                                </span>
                                                <span className="text-zinc-800 font-extrabold tabular-nums">{item.total} Orang</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </Panel>

                            <Panel title="Syarat Menjadi Pendonor Darah" subtitle="Kriteria umum kelayakan donor sukarela." icon={HeartPulse}>
                                <div className="space-y-2.5 text-sm text-zinc-700 text-left leading-relaxed">
                                    {donorRequirements.map((reqText, idx) => (
                                        <div key={idx} className="flex items-start gap-3 rounded-xl bg-zinc-50/70 p-2.5 border border-zinc-100">
                                            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-red-100 text-[11px] font-extrabold text-red-700">
                                                {idx + 1}
                                            </span>
                                            <span className="pt-0.5 text-xs sm:text-sm font-medium">{reqText}</span>
                                        </div>
                                    ))}
                                </div>
                            </Panel>
                        </div>
                    </div>
                )}
            </div>

            {isPortalRoute && (
                <footer className="mt-14 border-t border-zinc-200/80 bg-white">
                    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 grid gap-6 md:grid-cols-[1.3fr_1fr_1fr] text-left text-xs text-zinc-500">
                        <div className="space-y-2.5">
                            <div className="flex items-center gap-2.5">
                                <BloodCareLogo size={28} />
                                <span className="text-base font-black text-zinc-950 tracking-tight">BloodCare</span>
                            </div>
                            <p className="leading-relaxed max-w-sm">
                                Platform koordinasi stok darah, permintaan darurat, dan jaringan pendonor sukarela terpadu untuk PMI dan fasilitas kesehatan mitra.
                            </p>
                        </div>

                        <div className="space-y-2">
                            <div className="font-extrabold uppercase tracking-wider text-zinc-900">Navigasi Cepat</div>
                            <div className="grid grid-cols-2 gap-1.5">
                                {portalTabs.map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => {
                                            setActiveTab(tab.id);
                                            window.scrollTo({ top: 0, behavior: 'smooth' });
                                        }}
                                        className="text-left font-semibold text-zinc-600 hover:text-red-600 transition-colors"
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-4 flex items-start gap-2.5 text-emerald-950">
                            <ShieldCheck size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                            <div>
                                <div className="font-extrabold">Privasi & Keamanan Data</div>
                                <p className="mt-1 text-emerald-900/80 leading-relaxed">
                                    Data medis pasien, NIK, dan kontak pribadi pendonor dilindungi serta tidak pernah dipublikasikan.
                                </p>
                            </div>
                        </div>
                    </div>
                </footer>
            )}
        </main>
    );
}

createRoot(document.getElementById('root')).render(<App />);
