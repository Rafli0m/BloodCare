import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
    Activity,
    AlertTriangle,
    BarChart3,
    ClipboardList,
    HeartPulse,
    LogOut,
    MapPin,
    Search,
    Siren,
    Users,
    Warehouse,
} from 'lucide-react';
import { BloodCareLogo, DonorIllustration, KikoMascot } from './components/ui/Visuals';
import { Badge, Field, Metric, Select } from './components/ui/Base';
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

function App() {
    const [dashboard, setDashboard] = useState(emptyDashboard);
    const [references, setReferences] = useState(emptyReferences);
    const [auth, setAuth] = useState({ authenticated: false, user: null });
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');

    const [facilities, setFacilities] = useState([]);
    const [facilityQuery, setFacilityQuery] = useState({ search: '', jenis_faskes: '', latitude: '', longitude: '' });
    const [emergencyNeeds, setEmergencyNeeds] = useState([]);
    const [needsFilter, setNeedsFilter] = useState({ golongan: '', rhesus: '', tingkat_urgensi: '' });
    const [donorInfo, setDonorInfo] = useState({ statistik: null, syarat_donor: [] });
    const [activeTab, setActiveTab] = useState('beranda');

    useEffect(() => {
        Promise.all([
            apiRequest('/api/dashboard'),
            apiRequest('/api/references'),
            fetch('/session', { headers: { Accept: 'application/json' } }).then((response) =>
                response.ok ? response.json() : { authenticated: false, user: null },
            ),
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
    }, []);

    const maxStock = useMemo(
        () => Math.max(...dashboard.stock_by_blood_type.map((item) => item.total_kantong), 1),
        [dashboard.stock_by_blood_type],
    );

    const currentRoleSlug = window.location.pathname.match(/^\/roles\/([^/]+)$/)?.[1] ?? null;
    const currentRolePage = currentRoleSlug ? rolePageBySlug[currentRoleSlug] : null;
    const resetPasswordToken = window.location.pathname.match(/^\/reset-password\/([^/]+)$/)?.[1] ?? null;

    if (window.location.pathname === '/login') {
        return <LoginPage auth={auth} loading={loading} loadError={loadError} />;
    }

    if (window.location.pathname === '/register') {
        return <RegisterPage loading={loading} loadError={loadError} references={references} />;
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
            .then((res) => setFacilities(res.data ?? []))
            .catch((err) => setLoadError(err.message));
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

    function filterEmergencyNeeds(event) {
        event.preventDefault();
        const params = new URLSearchParams();
        if (needsFilter.golongan) params.set('golongan', needsFilter.golongan);
        if (needsFilter.rhesus) params.set('rhesus', needsFilter.rhesus);
        if (needsFilter.tingkat_urgensi) params.set('tingkat_urgensi', needsFilter.tingkat_urgensi);

        apiRequest(`/api/kebutuhan-darah?${params.toString()}`)
            .then((res) => setEmergencyNeeds(res.data ?? []))
            .catch((err) => setLoadError(err.message));
    }

    function handleLogout() {
        apiRequest('/logout', { method: 'POST' }).finally(() => {
            window.location.href = '/';
        });
    }

    const donorStats = donorInfo.statistik;
    const donorRequirements = donorInfo.syarat_donor ?? [];

    return (
        <main className="min-h-screen bg-stone-50">
            <header className="border-b border-zinc-200 bg-white sticky top-0 z-20 shadow-md">
                <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
                    <div className="flex items-center gap-3">
                        <BloodCareLogo size={46} className="drop-shadow-sm hover:scale-110 transition-transform duration-300" />
                        <div className="text-left">
                            <h1 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-red-600 to-red-800 bg-clip-text text-transparent">
                                BloodCare
                            </h1>
                            <p className="text-xs text-zinc-500 font-semibold tracking-wider uppercase">Portal Informasi DarahSiaga</p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-sm sm:self-end lg:self-auto">
                        <span className="inline-flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-2 font-medium text-emerald-700 ring-1 ring-emerald-200 mr-1">
                            <Activity size={16} />
                            {loading ? 'Sinkronisasi...' : 'Data aktif'}
                        </span>
                        {auth.authenticated ? (
                            <>
                                <a
                                    href={auth.user?.role_url ?? '/'}
                                    className="inline-flex items-center justify-center rounded-md bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700 transition-colors shadow-sm"
                                >
                                    Dashboard ({auth.user?.name})
                                </a>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-4 py-2 font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors shadow-sm"
                                >
                                    <LogOut size={15} /> Keluar
                                </button>
                            </>
                        ) : (
                            <>
                                <a
                                    href="/register"
                                    className="inline-flex items-center justify-center rounded-md border border-zinc-200 bg-white px-4 py-2 font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors shadow-sm"
                                >
                                    Daftar Pendonor
                                </a>
                                <a
                                    href="/login"
                                    className="inline-flex items-center justify-center rounded-md bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700 transition-colors shadow-sm"
                                >
                                    Login ke Sistem
                                </a>
                            </>
                        )}
                    </div>
                </div>

                <div className="border-t border-zinc-100 bg-zinc-50">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <nav className="-mb-px flex space-x-6 overflow-x-auto py-2" aria-label="Tabs">
                            {[
                                { id: 'beranda', label: 'Beranda', icon: BarChart3 },
                                { id: 'cari-stok', label: 'Cari Stok', icon: Search },
                                { id: 'cari-donor', label: 'Cari Pendonor', icon: Users },
                                { id: 'faskes', label: 'Fasilitas Kesehatan', icon: Warehouse },
                                { id: 'kebutuhan-darurat', label: 'Kebutuhan Darurat', icon: Siren },
                                { id: 'info-donor', label: 'Informasi Donor', icon: HeartPulse },
                            ].map((tab) => {
                                const isActive = activeTab === tab.id;
                                const Icon = tab.icon;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`whitespace-nowrap pb-2 pt-2 px-1.5 border-b-2 font-semibold text-sm transition-all flex items-center gap-2 ${
                                            isActive
                                                ? 'border-red-600 text-red-600'
                                                : 'border-transparent text-zinc-500 hover:text-zinc-700 hover:border-zinc-300'
                                        }`}
                                    >
                                        <Icon size={16} className={isActive ? 'text-red-600' : 'text-zinc-400'} />
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </nav>
                    </div>
                </div>
            </header>

            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                {loadError && (
                    <div className="mb-6 rounded-md bg-red-50 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-red-100">
                        {loadError}
                    </div>
                )}

                {activeTab === 'beranda' && (
                    <div className="space-y-6">
                        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-red-600 to-red-800 p-6 text-white shadow-xl lg:px-12 lg:py-10">
                            <div className="absolute -right-20 -top-20 size-80 rounded-full bg-white opacity-5" />
                            <div className="absolute -left-20 -bottom-20 size-80 rounded-full bg-black opacity-10" />

                            <div className="relative grid items-center gap-6 lg:grid-cols-[1.5fr_1fr]">
                                <div className="space-y-4 text-left">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/30 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-red-100 ring-1 ring-white/10">
                                        <HeartPulse size={12} />
                                        Kenalan dengan Kiko
                                    </span>
                                    <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
                                        Setetes Kasih, Sejuta Harapan
                                    </h2>
                                    <p className="text-base text-red-100 max-w-xl leading-relaxed font-medium">
                                        Halo! Aku <strong>Kiko Si Tetes Darah</strong>! Selamat datang di BloodCare. Bersama-sama, kita bisa membantu menyelamatkan banyak nyawa dengan memantau ketersediaan stok darah dan berpartisipasi menjadi pendonor aktif!
                                    </p>
                                    <div className="pt-2 flex flex-wrap gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setActiveTab('cari-stok')}
                                            className="inline-flex items-center justify-center rounded-lg bg-white px-5 py-3 text-sm font-bold text-red-700 shadow-md hover:bg-red-50 hover:scale-105 active:scale-95 transition-all"
                                        >
                                            <Search size={16} className="mr-2" />
                                            Cari Stok Darah
                                        </button>
                                        <a
                                            href="/register"
                                            className="inline-flex items-center justify-center rounded-lg bg-red-500 hover:bg-red-400 px-5 py-3 text-sm font-bold text-white shadow-md ring-1 ring-white/20 hover:scale-105 active:scale-95 transition-all"
                                        >
                                            <Users size={16} className="mr-2" />
                                            Jadi Pendonor Aktif
                                        </a>
                                    </div>
                                </div>
                                <div className="flex justify-center lg:justify-end">
                                    <div className="relative flex flex-col items-center">
                                        <KikoMascot size={220} className="hover:rotate-6 duration-300" />
                                        <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-white text-zinc-800 px-4 py-1.5 rounded-full text-xs font-extrabold shadow-md border border-red-200 whitespace-nowrap animate-bounce">
                                            "Yuk, Donor Darah!"
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <Metric icon={Warehouse} label="Total stok" value={dashboard.summary.total_stok} tone="red" suffix="kantong" />
                            <Metric icon={AlertTriangle} label="Stok menipis" value={dashboard.summary.stok_menipis} tone="amber" suffix="lokasi" />
                            <Metric icon={ClipboardList} label="Permintaan aktif" value={dashboard.summary.permintaan_aktif} tone="sky" suffix="request" />
                            <Metric icon={Users} label="Donor aktif" value={dashboard.summary.donor_aktif} tone="emerald" suffix="orang" />
                        </section>

                        <section className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
                            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-md hover:shadow-lg transition-shadow duration-300">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-100 pb-4">
                                    <div className="flex items-center gap-2.5 text-left">
                                        <BarChart3 className="text-red-500" size={24} />
                                        <div>
                                            <h2 className="text-lg font-bold text-zinc-950">Visualisasi Stok Darah Real-Time</h2>
                                            <p className="text-sm text-zinc-500">Distribusi stok terkonsolidasi dari seluruh fasilitas kesehatan.</p>
                                        </div>
                                    </div>
                                    <span className="inline-flex items-center rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700 ring-1 ring-red-100">
                                        {dashboard.summary.fasilitas} Fasilitas Terkoneksi
                                    </span>
                                </div>

                                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                                    {dashboard.stock_by_blood_type.map((item) => {
                                        const stockStatus =
                                            item.total_kantong > 30
                                                ? { text: 'Aman', color: 'text-emerald-600 bg-emerald-50 border-emerald-200' }
                                                : item.total_kantong <= 5
                                                  ? { text: 'Menipis', color: 'text-red-600 bg-red-50 border-red-200 animate-pulse' }
                                                  : { text: 'Cukup', color: 'text-amber-600 bg-amber-50 border-amber-200' };

                                        return (
                                            <div
                                                key={item.id}
                                                className="group grid grid-cols-[3.5rem_1fr_3.5rem] items-start gap-4 rounded-xl border border-zinc-200 bg-gradient-to-br from-white to-zinc-50/50 p-4 shadow-sm hover:border-red-200 hover:shadow-md transition-all duration-300"
                                            >
                                                <div className="grid size-12 place-items-center rounded-lg bg-gradient-to-br from-red-50 to-red-100/50 text-lg font-extrabold text-red-700 ring-1 ring-red-200/60 group-hover:scale-105 transition-transform duration-300">
                                                    {item.label}
                                                </div>
                                                <div className="space-y-1.5 min-w-0 text-left">
                                                    <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
                                                        <span className={`inline-flex rounded-full px-2 py-0.5 border text-[10px] ${stockStatus.color}`}>
                                                            {stockStatus.text}
                                                        </span>
                                                        <span className="text-zinc-700 font-bold">{item.total_kantong} ktg</span>
                                                    </div>
                                                    <div className="h-3 rounded-full bg-zinc-100/80 p-0.5 overflow-hidden shadow-inner">
                                                        <div
                                                            className="h-2 rounded-full bg-gradient-to-r from-red-500 to-red-700 transition-all duration-500"
                                                            style={{ width: `${Math.max((item.total_kantong / maxStock) * 100, item.total_kantong > 0 ? 8 : 0)}%` }}
                                                        />
                                                    </div>

                                                    {item.breakdown && item.breakdown.length > 0 ? (
                                                        <div className="mt-2 space-y-1 border-t border-zinc-100 pt-1.5">
                                                            {item.breakdown.map((b, idx) => (
                                                                <div key={idx} className="flex justify-between items-center text-[10px] text-zinc-600 font-medium gap-2">
                                                                    <span className="truncate" title={b.faskes}>
                                                                        {b.faskes}
                                                                    </span>
                                                                    <span className="font-bold text-red-600 shrink-0">{b.jumlah_kantong} ktg</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : item.total_kantong > 0 ? null : (
                                                        <div className="mt-1 text-[10px] text-zinc-400 italic">Tidak ada stok di faskes mana pun</div>
                                                    )}
                                                </div>
                                                <div className="text-right text-base font-extrabold text-zinc-900 group-hover:text-red-600 transition-colors">
                                                    {item.total_kantong}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-md hover:shadow-lg transition-shadow duration-300 text-left">
                                <div className="flex items-center gap-2.5 border-b border-zinc-100 pb-4">
                                    <div className="grid size-9 place-items-center rounded-lg bg-amber-50 ring-1 ring-amber-200">
                                        <AlertTriangle className="text-amber-600" size={20} />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-bold text-zinc-950">Prioritas Notifikasi</h2>
                                        <p className="text-sm text-zinc-500">Stok kritis yang memerlukan aksi donor segera.</p>
                                    </div>
                                </div>

                                <div className="mt-4 divide-y divide-zinc-100">
                                    {dashboard.low_stocks.map((stock) => (
                                        <div key={stock.id} className="flex items-center justify-between gap-4 py-3.5 hover:bg-zinc-50/50 px-2 rounded-lg transition-colors">
                                            <div className="min-w-0">
                                                <div className="font-semibold text-zinc-950 truncate text-sm">{stock.faskes}</div>
                                                <div className="text-xs text-zinc-500 mt-0.5">{formatFacilityType(stock.jenis_faskes)}</div>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <div className="font-bold text-red-600 text-sm flex items-center justify-end gap-1">
                                                    <span className="size-2 rounded-full bg-red-600 animate-ping" />
                                                    {stock.golongan}
                                                </div>
                                                <div className="text-xs font-semibold text-zinc-600 mt-0.5 bg-red-50 border border-red-100 rounded-full px-2 py-0.5 inline-block">
                                                    {stock.jumlah_kantong} kantong
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </section>
                    </div>
                )}

                {activeTab === 'cari-stok' && <StockSearchPanel />}

                {activeTab === 'cari-donor' && <DonorSearchPanel />}

                {activeTab === 'faskes' && (
                    <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm text-left">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4">
                            <div>
                                <h2 className="text-lg font-semibold text-zinc-950">Fasilitas Kesehatan Terhubung</h2>
                                <p className="text-sm text-zinc-500">Daftar PMI, rumah sakit, puskesmas, dan klinik mitra DarahSiaga.</p>
                            </div>
                            <button
                                type="button"
                                onClick={sortFacilitiesByLocation}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-100"
                            >
                                <MapPin size={14} className="text-red-500" /> Urutkan Terdekat
                            </button>
                        </div>

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                filterFacilities();
                            }}
                            className="mt-4 grid gap-3 sm:grid-cols-[1fr_1.5fr_auto]"
                        >
                            <Select
                                label="Jenis Fasilitas"
                                value={facilityQuery.jenis_faskes}
                                onChange={(value) => {
                                    const next = { ...facilityQuery, jenis_faskes: value };
                                    setFacilityQuery(next);
                                    filterFacilities(next);
                                }}
                                options={[{ value: '', label: 'Semua' }, ...facilityTypeOptions]}
                            />
                            <Field
                                label="Cari Nama atau Alamat"
                                placeholder="Contoh: PMI atau Candisari"
                                value={facilityQuery.search}
                                onChange={(value) => setFacilityQuery({ ...facilityQuery, search: value })}
                            />
                            <button
                                type="submit"
                                className="h-10 self-end inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 font-bold text-white shadow-sm hover:bg-red-700"
                            >
                                <Search size={16} /> Filter
                            </button>
                        </form>

                        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {facilities.length > 0 ? (
                                facilities.map((faskes) => (
                                    <div key={faskes.id} className="rounded-md border border-zinc-200 p-4 hover:shadow-md transition-shadow bg-white ring-1 ring-zinc-100">
                                        <div className="flex items-start justify-between gap-2">
                                            <h3 className="font-semibold text-zinc-950 text-base truncate" title={faskes.nama_faskes}>
                                                {faskes.nama_faskes}
                                            </h3>
                                            <span className="inline-flex items-center rounded bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-800 shrink-0">
                                                {formatFacilityType(faskes.jenis_faskes)}
                                            </span>
                                        </div>
                                        <div className="mt-3 space-y-2 text-sm text-zinc-600">
                                            <div className="flex items-start gap-2">
                                                <MapPin size={16} className="mt-0.5 shrink-0 text-red-500" />
                                                <span className="line-clamp-2">{faskes.alamat}</span>
                                            </div>
                                            <div className="flex items-center justify-between gap-2 text-xs">
                                                <span>Telp: {faskes.no_telepon ?? '-'}</span>
                                                {faskes.jarak_km !== null && faskes.jarak_km !== undefined && (
                                                    <span className="font-bold text-teal-700">{faskes.jarak_km} km</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="col-span-full py-8 text-center text-sm text-zinc-500 bg-zinc-50 rounded-md">
                                    Tidak ada fasilitas kesehatan yang sesuai filter.
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'kebutuhan-darurat' && (
                    <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm text-left">
                        <div className="flex items-center justify-between gap-3 border-b border-zinc-100 pb-3">
                            <div>
                                <h2 className="text-lg font-semibold text-zinc-950">Kebutuhan Darah Darurat & Aktif</h2>
                                <p className="text-sm text-zinc-500">Daftar permintaan darah aktif tanpa menampilkan data medis sensitif pasien.</p>
                            </div>
                            <Siren className="text-red-600" size={24} />
                        </div>

                        <form onSubmit={filterEmergencyNeeds} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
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
                                className="h-10 self-end inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 font-bold text-white shadow-sm hover:bg-red-700"
                            >
                                <Search size={16} /> Filter
                            </button>
                        </form>

                        <div className="mt-5 overflow-x-auto">
                            {emergencyNeeds.length > 0 ? (
                                <table className="w-full min-w-[720px] text-left text-sm">
                                    <thead className="border-b border-zinc-200 text-zinc-500">
                                        <tr>
                                            <th className="py-3 pr-4 font-medium">Permintaan</th>
                                            <th className="py-3 pr-4 font-medium">Fasilitas Peminta</th>
                                            <th className="py-3 pr-4 font-medium">Golongan Darah</th>
                                            <th className="py-3 pr-4 font-medium">Jumlah</th>
                                            <th className="py-3 pr-4 font-medium">Urgensi</th>
                                            <th className="py-3 pr-4 font-medium">Status</th>
                                            <th className="py-3 pr-4 font-medium">Tanggal</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-zinc-100">
                                        {emergencyNeeds.map((req) => (
                                            <tr key={req.id}>
                                                <td className="py-3 pr-4 font-medium text-zinc-900">Kebutuhan #{req.id}</td>
                                                <td className="py-3 pr-4 text-zinc-600">{req.faskes?.nama_faskes ?? 'Fasilitas Kesehatan'}</td>
                                                <td className="py-3 pr-4 text-zinc-950 font-semibold">{req.golongan}</td>
                                                <td className="py-3 pr-4 text-zinc-950 font-semibold">{req.jumlah_kantong} kantong</td>
                                                <td className="py-3 pr-4">
                                                    <Badge className={urgencyStyle[req.tingkat_urgensi] ?? 'bg-zinc-100 text-zinc-800'}>
                                                        {req.tingkat_urgensi}
                                                    </Badge>
                                                </td>
                                                <td className="py-3 pr-4">
                                                    <Badge className={statusStyle[req.status] ?? 'bg-zinc-100 text-zinc-800'}>{req.status}</Badge>
                                                </td>
                                                <td className="py-3 pr-4 text-zinc-500 text-xs">{formatDateTime(req.tanggal_permintaan)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <div className="py-8 text-center text-sm text-zinc-500 bg-zinc-50 rounded-md">
                                    Belum ada kebutuhan darah aktif yang sesuai.
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'info-donor' && (
                    <div className="space-y-6">
                        <div className="rounded-2xl border border-zinc-200 bg-gradient-to-br from-white to-red-50/20 p-6 shadow-md flex flex-col md:flex-row items-center gap-6">
                            <div className="shrink-0 bg-red-50/50 p-4 rounded-xl border border-red-100/50">
                                <DonorIllustration size={160} className="animate-pulse" />
                            </div>
                            <div className="space-y-2 text-left">
                                <span className="inline-flex rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">
                                    Mari Berbagi Kehidupan
                                </span>
                                <h2 className="text-xl font-bold text-zinc-950">Mengapa Donor Darah Itu Penting?</h2>
                                <p className="text-zinc-600 text-sm leading-relaxed max-w-2xl">
                                    Setiap tetes darah yang Anda donorkan membantu pasien operasi darurat, anemia berat, serta kebutuhan medis lainnya sekaligus membantu memantau kesehatan diri secara rutin.
                                </p>
                            </div>
                        </div>

                        <div className="grid gap-6 lg:grid-cols-2">
                            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-md hover:shadow-lg transition-all duration-300">
                                <h2 className="text-lg font-bold text-zinc-950 border-b border-zinc-100 pb-3 flex items-center gap-2">
                                    <BarChart3 className="text-red-500" size={20} />
                                    Statistik Pendonor Aktif
                                </h2>

                                <div className="mt-4 grid gap-4 grid-cols-2">
                                    <div className="rounded-xl bg-red-50 p-4 text-center ring-1 ring-red-100">
                                        <div className="text-3xl font-extrabold text-red-600">{donorStats?.total_donor_aktif ?? 0}</div>
                                        <div className="text-xs text-zinc-600 font-semibold mt-1">Pendonor Siap Donor</div>
                                    </div>
                                    <div className="rounded-xl bg-zinc-50 p-4 text-center ring-1 ring-zinc-100">
                                        <div className="text-3xl font-extrabold text-zinc-700">{donorStats?.total_pendonor_terdaftar ?? 0}</div>
                                        <div className="text-xs text-zinc-600 font-semibold mt-1">Total Terdaftar</div>
                                    </div>
                                </div>

                                <div className="mt-6">
                                    <h3 className="font-bold text-zinc-900 text-sm mb-3 text-left">Pendonor Siap Sedia per Golongan Darah:</h3>
                                    <div className="grid gap-2 grid-cols-2">
                                        {donorStats?.donor_by_blood_type?.map((item, idx) => (
                                            <div
                                                key={idx}
                                                className="flex justify-between items-center border border-zinc-200 rounded-lg p-2.5 text-sm bg-zinc-50/50 hover:border-red-200 transition-colors"
                                            >
                                                <span className="font-extrabold text-red-700 bg-red-50 size-7 grid place-items-center rounded-md border border-red-100">
                                                    {item.label}
                                                </span>
                                                <span className="text-zinc-700 font-bold">{item.total} Orang</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-md hover:shadow-lg transition-all duration-300">
                                <h2 className="text-lg font-bold text-zinc-950 border-b border-zinc-100 pb-3 flex items-center gap-2">
                                    <HeartPulse className="text-red-500" size={20} />
                                    Syarat Menjadi Pendonor Darah
                                </h2>
                                <div className="mt-4 space-y-3 text-sm text-zinc-600 text-left leading-relaxed">
                                    {donorRequirements.map((reqText, idx) => (
                                        <div key={idx} className="flex gap-2.5">
                                            <span className="font-semibold text-red-500 shrink-0">•</span>
                                            <span>{reqText}</span>
                                        </div>
                                    ))}
                                    <div className="mt-4 rounded-xl bg-gradient-to-br from-red-50 to-red-100/50 p-4 border border-red-200 text-xs text-red-700 text-center font-bold">
                                        "Setetes darah Anda adalah nyawa bagi sesama. Mari daftarkan diri Anda sekarang!"
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </main>
    );
}

createRoot(document.getElementById('root')).render(<App />);
