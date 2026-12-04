import React, { useEffect, useMemo, useState } from 'react';
import {
    Activity,
    BellRing,
    CheckCheck,
    Droplets,
    ExternalLink,
    HeartHandshake,
    History,
    MapPin,
    Phone,
    Search,
    UserCheck,
    Warehouse,
} from 'lucide-react';
import { HeartbeatPattern } from '../components/ui/Visuals';
import { Badge, EmptyState, Field, Panel, RoleStat, Select, TextArea, WorkspaceNav } from '../components/ui/Base';
import { PaginationBar, SimpleTable } from '../components/tables/Tables';
import {
    apiRequest,
    donorStatusOptions,
    facilityTypeOptions,
    formatDate,
    formatDateTime,
    formatDonorStatus,
    formatFacilityType,
    getPasswordStrength,
    notifyError,
    notifySuccess,
} from '../lib/api';

export function PendonorWorkspace({ references, roleData, refreshRoleData, onQueryChange = null, setMessage }) {
    const [subTab, setSubTab] = useState('dashboard');
    const today = new Date().toISOString().slice(0, 10);
    const user = roleData.user ?? {};
    const donor = user.pendonor ?? null;
    const bloodTypes = references.golongan_darah ?? [];
    const donorHistory = roleData.donor_history ?? [];
    const totalDonorHistory = roleData.pagination?.donor_history?.total ?? donorHistory.length;
    const notifications = roleData.notifications ?? [];
    const unreadCount = roleData.summary?.unread_notifications ?? notifications.filter((n) => n.status_baca === 'belum').length;

    const [statusValue, setStatusValue] = useState(donor?.status_donor ?? 'tersedia');
    const [updatingStatus, setUpdatingStatus] = useState(false);

    const [profileForm, setProfileForm] = useState({
        name: user.name ?? '',
        email: user.email ?? '',
        password: '',
        no_hp: donor?.no_hp ?? user.no_hp ?? '',
        nik: donor?.nik ?? '',
        alamat: donor?.alamat ?? '',
        tanggal_lahir: donor?.tanggal_lahir ?? '',
        jenis_kelamin: donor?.jenis_kelamin ?? 'L',
        golongan_darah_id: donor?.golongan_darah_id ?? bloodTypes[0]?.id ?? '',
        berat_badan: donor?.berat_badan ?? '',
        riwayat_penyakit: donor?.riwayat_penyakit ?? '',
        status_donor: donor?.status_donor ?? 'tersedia',
    });
    const [savingProfile, setSavingProfile] = useState(false);

    const [facilityFilter, setFacilityFilter] = useState({ jenis_faskes: '', search: '', latitude: '', longitude: '' });
    const [facilities, setFacilities] = useState(roleData.facilities ?? []);
    const [searchingFacilities, setSearchingFacilities] = useState(false);

    useEffect(() => {
        setStatusValue(donor?.status_donor ?? 'tersedia');
        setProfileForm({
            name: user.name ?? '',
            email: user.email ?? '',
            password: '',
            no_hp: donor?.no_hp ?? user.no_hp ?? '',
            nik: donor?.nik ?? '',
            alamat: donor?.alamat ?? '',
            tanggal_lahir: donor?.tanggal_lahir ?? '',
            jenis_kelamin: donor?.jenis_kelamin ?? 'L',
            golongan_darah_id: donor?.golongan_darah_id ?? bloodTypes[0]?.id ?? '',
            berat_badan: donor?.berat_badan ?? '',
            riwayat_penyakit: donor?.riwayat_penyakit ?? '',
            status_donor: donor?.status_donor ?? 'tersedia',
        });
    }, [user.id, user.name, user.email, user.no_hp, donor?.id, donor?.status_donor, bloodTypes[0]?.id]);

    useEffect(() => {
        setFacilities(roleData.facilities ?? []);
    }, [roleData.facilities]);

    const passwordStrength = getPasswordStrength(profileForm.password);

    const daysSinceLastDonation = useMemo(() => {
        if (!donor?.tanggal_donor_terakhir) return null;
        const last = new Date(`${donor.tanggal_donor_terakhir}T00:00:00`);
        if (Number.isNaN(last.getTime())) return null;
        return Math.floor((Date.now() - last.getTime()) / (1000 * 60 * 60 * 24));
    }, [donor?.tanggal_donor_terakhir]);

    function submitStatus(event) {
        event.preventDefault();
        setUpdatingStatus(true);
        apiRequest('/api/pendonor/me/status', {
            method: 'PATCH',
            body: JSON.stringify({ status_donor: statusValue }),
        })
            .then(() => {
                notifySuccess(setMessage, 'Status ketersediaan donor berhasil diperbarui.');
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setUpdatingStatus(false));
    }

    function submitProfile(event) {
        event.preventDefault();

        if (!/^\d{16}$/.test(String(profileForm.nik).trim())) {
            notifyError(setMessage, new Error('NIK harus terdiri dari tepat 16 digit angka.'));
            return;
        }

        if (profileForm.password && profileForm.password.length < 8) {
            notifyError(setMessage, new Error('Kata sandi baru minimal harus terdiri dari 8 karakter.'));
            return;
        }

        setSavingProfile(true);

        const payload = {
            name: profileForm.name.trim(),
            email: profileForm.email.trim(),
            no_hp: profileForm.no_hp.trim(),
            nik: String(profileForm.nik).trim(),
            alamat: profileForm.alamat.trim(),
            tanggal_lahir: profileForm.tanggal_lahir,
            jenis_kelamin: profileForm.jenis_kelamin,
            golongan_darah_id: Number(profileForm.golongan_darah_id),
            berat_badan: Number(profileForm.berat_badan),
            riwayat_penyakit: profileForm.riwayat_penyakit.trim() || null,
            status_donor: profileForm.status_donor,
        };

        if (profileForm.password) {
            payload.password = profileForm.password;
        }

        apiRequest('/api/pendonor/me/profile', {
            method: 'PATCH',
            body: JSON.stringify(payload),
        })
            .then(() => {
                notifySuccess(setMessage, 'Profil pendonor berhasil disimpan.');
                setProfileForm((current) => ({ ...current, password: '' }));
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setSavingProfile(false));
    }

    function markRead(id) {
        apiRequest(`/api/notifikasi/${id}/read`, { method: 'PATCH' })
            .then(() => {
                notifySuccess(setMessage, 'Notifikasi ditandai sudah dibaca.');
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err));
    }

    function markAllRead() {
        apiRequest('/api/notifikasi/read-all', { method: 'PATCH' })
            .then(() => {
                notifySuccess(setMessage, 'Semua notifikasi ditandai sudah dibaca.');
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err));
    }

    function searchFacilities(nextFilter = facilityFilter) {
        setSearchingFacilities(true);
        const params = new URLSearchParams();
        if (nextFilter.jenis_faskes) params.set('jenis_faskes', nextFilter.jenis_faskes);
        if (nextFilter.search.trim()) params.set('search', nextFilter.search.trim());
        if (nextFilter.latitude && nextFilter.longitude) {
            params.set('latitude', nextFilter.latitude);
            params.set('longitude', nextFilter.longitude);
        }

        apiRequest(`/api/fasilitas-kesehatan/publik?${params.toString()}`)
            .then((res) => setFacilities(res.data ?? []))
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setSearchingFacilities(false));
    }

    function locateNearby() {
        if (!navigator.geolocation) {
            notifyError(setMessage, new Error('Browser tidak mendukung geolokasi.'));
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const next = {
                    ...facilityFilter,
                    latitude: pos.coords.latitude.toFixed(6),
                    longitude: pos.coords.longitude.toFixed(6),
                };
                setFacilityFilter(next);
                searchFacilities(next);
            },
            () => notifyError(setMessage, new Error('Akses lokasi ditolak atau tidak tersedia.')),
        );
    }

    const menus = [
        { id: 'dashboard', label: 'Ringkasan & Notifikasi', icon: BellRing, color: 'text-red-600 bg-red-50 border-red-100', badge: unreadCount },
        { id: 'profil', label: 'Profil Pendonor', icon: UserCheck, color: 'text-sky-600 bg-sky-50 border-sky-100' },
        { id: 'riwayat', label: 'Riwayat Donor', icon: History, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
        { id: 'lokasi', label: 'Lokasi Donor Terdekat', icon: MapPin, color: 'text-amber-600 bg-amber-50 border-amber-100' },
    ];

    return (
        <div className="grid gap-6 lg:grid-cols-[260px_1fr] text-left items-start">
            <WorkspaceNav
                eyebrow="Area Pendonor"
                title={user.name ?? 'Pendonor'}
                menus={menus}
                activeId={subTab}
                onSelect={(id) => {
                    setSubTab(id);
                    setMessage('');
                }}
            />

            <div className="min-w-0 space-y-6 animate-fade-up">
                {!donor && (
                    <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-950 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                        <span className="font-semibold">Profil medis pendonor Anda belum dilengkapi. Lengkapi profil agar bisa menerima panggilan donor sesuai golongan darah.</span>
                        <button
                            type="button"
                            onClick={() => setSubTab('profil')}
                            className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 shadow-xs"
                        >
                            Lengkapi Profil
                        </button>
                    </div>
                )}

                {subTab === 'dashboard' && (
                    <div className="space-y-6">
                        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-700 via-red-600 to-red-800 p-6 sm:p-8 text-white shadow-xl border border-red-500/20">
                            <div className="absolute -right-20 -top-20 size-64 rounded-full bg-white/10 blur-3xl" />
                            <HeartbeatPattern className="pointer-events-none absolute inset-x-0 bottom-3 w-full text-white/10" />

                            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                                <div className="space-y-2.5 text-left">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-xs font-bold uppercase tracking-wider text-rose-50 ring-1 ring-white/20">
                                        <HeartHandshake size={13} />
                                        Kartu Pendonor Digital
                                    </span>
                                    <h2 className="text-2xl sm:text-3xl font-black tracking-tight">{user.name ?? 'Pendonor BloodCare'}</h2>
                                    <p className="text-sm text-rose-100/95 max-w-xl">
                                        Status ketersediaan saat ini:{' '}
                                        <strong className="text-white underline decoration-rose-300/60 underline-offset-4">
                                            {donor ? formatDonorStatus(donor.status_donor) : 'Belum Lengkap'}
                                        </strong>
                                        {donor?.tanggal_donor_terakhir && ` • Donor terakhir ${formatDate(donor.tanggal_donor_terakhir)}`}
                                    </p>
                                </div>

                                <div className="flex items-center gap-3 self-start sm:self-center shrink-0">
                                    <div className="rounded-2xl bg-white/15 backdrop-blur-md px-5 py-3.5 text-center ring-1 ring-white/25 shadow-lg">
                                        <div className="text-[10px] font-bold uppercase tracking-widest text-rose-100">Golongan</div>
                                        <div className="text-3xl font-black tracking-tight mt-0.5">{donor?.golongan ?? '-'}</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            <RoleStat
                                label="Status Donor"
                                value={donor ? formatDonorStatus(donor.status_donor) : 'Belum Lengkap'}
                                icon={Activity}
                                tone="emerald"
                            />
                            <RoleStat label="Golongan Darah" value={donor?.golongan ?? '-'} icon={Droplets} tone="red" />
                            <RoleStat label="Riwayat Donor" value={`${totalDonorHistory} Kali`} icon={History} tone="sky" />
                            <RoleStat label="Notifikasi Baru" value={unreadCount} icon={BellRing} tone="amber" />
                        </section>

                        {donor && (
                            <form
                                onSubmit={submitStatus}
                                className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs flex flex-col sm:flex-row sm:items-end gap-4"
                            >
                                <div className="flex-1">
                                    <Select
                                        label="Atur Status Ketersediaan Donor Anda"
                                        value={statusValue}
                                        onChange={setStatusValue}
                                        options={donorStatusOptions}
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={updatingStatus}
                                    className="h-10 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 text-sm font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all disabled:opacity-70"
                                >
                                    {updatingStatus ? 'Menyimpan...' : 'Perbarui Status'}
                                </button>
                            </form>
                        )}

                        <div className="grid gap-6 xl:grid-cols-[1.15fr_.85fr]">
                            <Panel
                                title="Pusat Notifikasi Kebutuhan Darah"
                                subtitle="Panggilan darurat dari PMI & fasilitas kesehatan terdekat."
                                icon={BellRing}
                                action={
                                    unreadCount > 0 && (
                                        <button
                                            type="button"
                                            onClick={markAllRead}
                                            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-100 transition-colors"
                                        >
                                            <CheckCheck size={14} /> Tandai Semua Dibaca
                                        </button>
                                    )
                                }
                            >
                                {notifications.length ? (
                                    <div className="space-y-3 text-left">
                                        {notifications.map((notif) => (
                                            <div
                                                key={notif.id}
                                                className={`rounded-xl border p-4 text-sm space-y-1.5 transition-colors ${
                                                    notif.status_baca === 'belum'
                                                        ? 'border-red-200/80 bg-rose-50/40'
                                                        : 'border-zinc-100 bg-zinc-50/40'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-extrabold text-zinc-950">{notif.judul}</span>
                                                    <div className="flex items-center gap-2 shrink-0">
                                                        <Badge
                                                            className={
                                                                notif.status_baca === 'belum'
                                                                    ? 'bg-red-100 text-red-700 ring-red-200'
                                                                    : 'bg-zinc-100 text-zinc-600 ring-zinc-200'
                                                            }
                                                        >
                                                            {notif.status_baca}
                                                        </Badge>
                                                        {notif.status_baca === 'belum' && (
                                                            <button
                                                                type="button"
                                                                onClick={() => markRead(notif.id)}
                                                                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 transition-colors"
                                                            >
                                                                Dibaca
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                                <p className="text-zinc-600 leading-relaxed">{notif.pesan}</p>
                                                <span className="text-[11px] font-medium text-zinc-400 block">{formatDateTime(notif.created_at)}</span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <EmptyState message="Belum ada notifikasi panggilan donor saat ini." />
                                )}
                                <PaginationBar
                                    meta={roleData.pagination?.notifications}
                                    onPageChange={onQueryChange ? (page) => onQueryChange({ notifications_page: page }) : null}
                                />
                            </Panel>

                            <Panel title="Riwayat Donor Terakhir" subtitle="Catatan aktivitas donor terbaru Anda." icon={History}>
                                <SimpleTable
                                    columns={['Tanggal', 'Lokasi Faskes', 'Kantong', 'Status']}
                                    rows={donorHistory.map((item) => [
                                        formatDate(item.tanggal_donor),
                                        item.faskes ?? '-',
                                        <span className="font-bold tabular-nums">{item.jumlah_kantong} Ktg</span>,
                                        <Badge className={item.status === 'berhasil' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-red-50 text-red-700 ring-red-200'}>
                                            {item.status}
                                        </Badge>,
                                    ])}
                                />
                            </Panel>
                        </div>
                    </div>
                )}

                {subTab === 'profil' && (
                    <Panel
                        title="Profil Akun & Data Medis Pendonor"
                        subtitle="Pastikan data kontak, golongan darah, dan alamat selalu mutakhir."
                        icon={UserCheck}
                    >
                        <form onSubmit={submitProfile} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field label="Nama Lengkap" value={profileForm.name} onChange={(v) => setProfileForm({ ...profileForm, name: v })} required />
                                <Field label="Email" type="email" value={profileForm.email} onChange={(v) => setProfileForm({ ...profileForm, email: v })} required />
                                <div>
                                    <Field
                                        label="Kata Sandi Baru (Opsional — kosongkan jika tidak diubah)"
                                        type="password"
                                        autoComplete="new-password"
                                        minLength={8}
                                        maxLength={128}
                                        placeholder="Minimal 8 karakter"
                                        value={profileForm.password}
                                        onChange={(v) => setProfileForm({ ...profileForm, password: v })}
                                    />
                                    {profileForm.password && (
                                        <div className="mt-1.5 space-y-1">
                                            <div className="grid grid-cols-3 gap-1">
                                                {[1, 2, 3].map((step) => (
                                                    <div
                                                        key={step}
                                                        className={`h-1.5 rounded-full transition-colors ${
                                                            passwordStrength.score >= step ? passwordStrength.barClass : 'bg-zinc-200'
                                                        }`}
                                                    />
                                                ))}
                                            </div>
                                            <p className={`text-[11px] font-semibold ${passwordStrength.textClass}`}>
                                                Kekuatan: {passwordStrength.label}
                                            </p>
                                        </div>
                                    )}
                                </div>
                                <Field label="Nomor Handphone" type="tel" value={profileForm.no_hp} onChange={(v) => setProfileForm({ ...profileForm, no_hp: v })} required />
                                <Field
                                    label="NIK (16 Digit)"
                                    inputMode="numeric"
                                    maxLength={16}
                                    pattern="\d{16}"
                                    value={profileForm.nik}
                                    onChange={(v) => setProfileForm({ ...profileForm, nik: v.replace(/\D/g, '').slice(0, 16) })}
                                    required
                                />
                                <Field
                                    label="Tanggal Lahir"
                                    type="date"
                                    max={today}
                                    value={profileForm.tanggal_lahir}
                                    onChange={(v) => setProfileForm({ ...profileForm, tanggal_lahir: v })}
                                    required
                                />
                                <Select
                                    label="Jenis Kelamin"
                                    value={profileForm.jenis_kelamin}
                                    onChange={(v) => setProfileForm({ ...profileForm, jenis_kelamin: v })}
                                    options={[
                                        { value: 'L', label: 'Laki-laki' },
                                        { value: 'P', label: 'Perempuan' },
                                    ]}
                                />
                                <Select
                                    label="Golongan Darah"
                                    value={profileForm.golongan_darah_id}
                                    onChange={(v) => setProfileForm({ ...profileForm, golongan_darah_id: v })}
                                    options={bloodTypes.map((g) => ({ value: g.id, label: `${g.golongan}${g.rhesus}` }))}
                                />
                                <Field
                                    label="Berat Badan (kg)"
                                    type="number"
                                    min="30"
                                    max="300"
                                    step="0.1"
                                    value={profileForm.berat_badan}
                                    onChange={(v) => setProfileForm({ ...profileForm, berat_badan: v })}
                                    required
                                />
                                <Select
                                    label="Status Ketersediaan Donor"
                                    value={profileForm.status_donor}
                                    onChange={(v) => setProfileForm({ ...profileForm, status_donor: v })}
                                    options={donorStatusOptions}
                                />
                            </div>
                            <TextArea
                                label="Alamat Lengkap (gunakan format Jalan/Kecamatan, Kota)"
                                value={profileForm.alamat}
                                onChange={(v) => setProfileForm({ ...profileForm, alamat: v })}
                                required
                            />
                            <TextArea
                                label="Riwayat Penyakit (Opsional)"
                                value={profileForm.riwayat_penyakit}
                                onChange={(v) => setProfileForm({ ...profileForm, riwayat_penyakit: v })}
                            />
                            <button
                                type="submit"
                                disabled={savingProfile}
                                className="w-full inline-flex h-11 items-center justify-center rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-6 font-bold text-white shadow-md shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all disabled:opacity-70"
                            >
                                {savingProfile ? 'Menyimpan...' : 'Simpan Profil Pendonor'}
                            </button>
                        </form>
                    </Panel>
                )}

                {subTab === 'riwayat' && (
                    <div className="space-y-4">
                        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Donor Terakhir</div>
                                <div className="text-lg font-extrabold text-zinc-950 mt-0.5">
                                    {donor?.tanggal_donor_terakhir ? formatDate(donor.tanggal_donor_terakhir) : 'Belum pernah tercatat'}
                                </div>
                            </div>
                            {daysSinceLastDonation !== null && (
                                <Badge
                                    className={
                                        daysSinceLastDonation >= 56
                                            ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                                            : 'bg-amber-50 text-amber-800 ring-amber-200'
                                    }
                                >
                                    {daysSinceLastDonation >= 56
                                        ? `Memenuhi jarak minimal donor (${daysSinceLastDonation} hari lalu)`
                                        : `Menunggu jeda minimal 56 hari (${daysSinceLastDonation} hari lalu)`}
                                </Badge>
                            )}
                        </div>

                        <Panel title="Riwayat Aktivitas Donor Darah" icon={History}>
                            <SimpleTable
                                columns={['Tanggal Donor', 'Lokasi Faskes', 'Jumlah Kantong', 'Status', 'Catatan']}
                                rows={donorHistory.map((item) => [
                                    formatDate(item.tanggal_donor),
                                    item.faskes ?? '-',
                                    `${item.jumlah_kantong} Kantong`,
                                    <Badge className={item.status === 'berhasil' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-red-50 text-red-700 ring-red-200'}>
                                        {item.status}
                                    </Badge>,
                                    item.catatan ?? '-',
                                ])}
                            />
                            <PaginationBar
                                meta={roleData.pagination?.donor_history}
                                onPageChange={onQueryChange ? (page) => onQueryChange({ donor_history_page: page }) : null}
                            />
                        </Panel>
                    </div>
                )}

                {subTab === 'lokasi' && (
                    <Panel
                        title="Cari Lokasi Donor & Fasilitas Kesehatan Terdekat"
                        subtitle="Temukan PMI atau fasilitas kesehatan mitra terdekat dari lokasi Anda."
                        icon={Warehouse}
                    >
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                searchFacilities();
                            }}
                            className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto_auto]"
                        >
                            <Select
                                label="Jenis Fasilitas"
                                value={facilityFilter.jenis_faskes}
                                onChange={(v) => setFacilityFilter({ ...facilityFilter, jenis_faskes: v })}
                                options={[{ value: '', label: 'Semua' }, ...facilityTypeOptions]}
                            />
                            <Field
                                label="Cari Nama / Alamat"
                                placeholder="Contoh: PMI atau Semarang"
                                value={facilityFilter.search}
                                onChange={(v) => setFacilityFilter({ ...facilityFilter, search: v })}
                            />
                            <button
                                type="button"
                                onClick={locateNearby}
                                className="h-10 self-end inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-xs font-bold text-zinc-700 hover:bg-zinc-100 transition-colors"
                            >
                                <MapPin size={15} className="text-red-500" /> Lokasi Saya
                            </button>
                            <button
                                type="submit"
                                disabled={searchingFacilities}
                                className="h-10 self-end inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 text-sm font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700 disabled:opacity-70"
                            >
                                <Search size={15} /> {searchingFacilities ? 'Mencari...' : 'Cari'}
                            </button>
                        </form>

                        <div className="mt-5 grid gap-4 sm:grid-cols-2">
                            {facilities.length ? (
                                facilities.map((f) => (
                                    <div
                                        key={f.id}
                                        className="rounded-2xl border border-zinc-200/80 p-4 bg-white hover:border-red-200 hover:shadow-md transition-all space-y-2.5"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <h4 className="font-extrabold text-zinc-950">{f.nama_faskes}</h4>
                                            <Badge className="bg-zinc-100 text-zinc-800 ring-zinc-200 shrink-0">{formatFacilityType(f.jenis_faskes)}</Badge>
                                        </div>
                                        <p className="text-xs text-zinc-600 flex items-start gap-1.5 leading-relaxed">
                                            <MapPin size={14} className="text-red-500 shrink-0 mt-0.5" />
                                            <span>{f.alamat}</span>
                                        </p>
                                        <div className="flex items-center justify-between text-xs text-zinc-500 pt-2 border-t border-zinc-100">
                                            {f.no_telepon ? (
                                                <a
                                                    href={`tel:${f.no_telepon.replace(/[^0-9+]/g, '')}`}
                                                    className="inline-flex items-center gap-1 font-bold text-zinc-700 hover:text-red-600"
                                                >
                                                    <Phone size={12} /> {f.no_telepon}
                                                </a>
                                            ) : (
                                                <span>Telp: -</span>
                                            )}
                                            <div className="flex items-center gap-2">
                                                {f.jarak_km !== null && f.jarak_km !== undefined && (
                                                    <span className="font-extrabold text-teal-700 tabular-nums">{f.jarak_km} km</span>
                                                )}
                                                {f.latitude && f.longitude && (
                                                    <a
                                                        href={`https://www.google.com/maps?q=${encodeURIComponent(`${f.latitude},${f.longitude}`)}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 font-bold text-red-600 hover:underline"
                                                    >
                                                        Peta <ExternalLink size={11} />
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="col-span-full">
                                    <EmptyState />
                                </div>
                            )}
                        </div>
                    </Panel>
                )}
            </div>
        </div>
    );
}
