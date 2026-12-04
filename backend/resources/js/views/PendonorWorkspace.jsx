import React, { useEffect, useMemo, useState } from 'react';
import {
    Activity,
    BellRing,
    CheckCheck,
    ChevronRight,
    Droplets,
    History,
    MapPin,
    Search,
    UserCheck,
    Warehouse,
} from 'lucide-react';
import { Badge, EmptyState, Field, Panel, RoleStat, Select, TextArea } from '../components/ui/Base';
import { PaginationBar, SimpleTable } from '../components/tables/Tables';
import {
    apiRequest,
    donorStatusOptions,
    donorStatusStyle,
    facilityTypeOptions,
    formatDate,
    formatDateTime,
    formatDonorStatus,
    formatFacilityType,
    notifyError,
    notifySuccess,
} from '../lib/api';

export function PendonorWorkspace({ references, roleData, refreshRoleData, onQueryChange = null, setMessage }) {
    const [subTab, setSubTab] = useState('dashboard');
    const user = roleData.user ?? {};
    const donor = user.pendonor ?? null;
    const bloodTypes = references.golongan_darah ?? [];
    const donorHistory = roleData.donor_history ?? [];
    const notifications = roleData.notifications ?? [];
    const unreadCount = notifications.filter((n) => n.status_baca === 'belum').length;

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
        setSavingProfile(true);

        const payload = {
            name: profileForm.name,
            email: profileForm.email,
            no_hp: profileForm.no_hp,
            nik: profileForm.nik,
            alamat: profileForm.alamat,
            tanggal_lahir: profileForm.tanggal_lahir,
            jenis_kelamin: profileForm.jenis_kelamin,
            golongan_darah_id: Number(profileForm.golongan_darah_id),
            berat_badan: Number(profileForm.berat_badan),
            riwayat_penyakit: profileForm.riwayat_penyakit || null,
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
        { id: 'dashboard', label: 'Ringkasan & Notifikasi', icon: BellRing, color: 'text-red-500 bg-red-50 border-red-100' },
        { id: 'profil', label: 'Profil Pendonor', icon: UserCheck, color: 'text-sky-500 bg-sky-50 border-sky-100' },
        { id: 'riwayat', label: 'Riwayat Donor', icon: History, color: 'text-emerald-500 bg-emerald-50 border-emerald-100' },
        { id: 'lokasi', label: 'Lokasi Donor Terdekat', icon: MapPin, color: 'text-amber-500 bg-amber-50 border-amber-100' },
    ];

    return (
        <div className="grid gap-6 lg:grid-cols-[250px_1fr] text-left items-start">
            <aside className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm space-y-2 sticky top-24">
                <div className="px-3 py-2 border-b border-zinc-100 mb-3">
                    <span className="text-[10px] font-black uppercase tracking-widest text-red-600 block">Area Pendonor</span>
                    <h3 className="text-sm font-bold text-zinc-950 mt-0.5 truncate">{user.name ?? 'Pendonor'}</h3>
                </div>

                <nav className="space-y-1">
                    {menus.map((item) => {
                        const isActive = subTab === item.id;
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                    setSubTab(item.id);
                                    setMessage('');
                                }}
                                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 hover:scale-[1.01] active:scale-[0.99] ${
                                    isActive
                                        ? 'bg-red-600 text-white shadow-md'
                                        : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950 border border-transparent'
                                }`}
                            >
                                <div className="flex items-center gap-2.5">
                                    <div
                                        className={`size-7 rounded-lg grid place-items-center shrink-0 border ${
                                            isActive ? 'bg-red-700/50 border-red-500 text-white' : item.color
                                        }`}
                                    >
                                        <Icon size={14} />
                                    </div>
                                    <span>{item.label}</span>
                                </div>
                                <ChevronRight size={14} className={isActive ? 'text-white' : 'text-zinc-400'} />
                            </button>
                        );
                    })}
                </nav>
            </aside>

            <div className="min-w-0 space-y-6">
                {!donor && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900 flex flex-wrap items-center justify-between gap-3">
                        <span>Profil medis pendonor Anda belum dilengkapi. Lengkapi profil agar bisa menerima panggilan donor sesuai golongan darah.</span>
                        <button
                            type="button"
                            onClick={() => setSubTab('profil')}
                            className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
                        >
                            Lengkapi Profil
                        </button>
                    </div>
                )}

                {subTab === 'dashboard' && (
                    <div className="space-y-6">
                        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            <RoleStat
                                label="Status Donor"
                                value={donor ? formatDonorStatus(donor.status_donor) : 'Belum Lengkap'}
                                icon={Activity}
                                tone="emerald"
                            />
                            <RoleStat label="Golongan Darah" value={donor?.golongan ?? '-'} icon={Droplets} tone="red" />
                            <RoleStat label="Riwayat Donor" value={`${donorHistory.length} Kali`} icon={History} tone="sky" />
                            <RoleStat label="Notifikasi Baru" value={unreadCount} icon={BellRing} tone="amber" />
                        </section>

                        {donor && (
                            <form onSubmit={submitStatus} className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-end gap-4">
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
                                    className="h-10 rounded-lg bg-red-600 px-5 font-bold text-white shadow-sm hover:bg-red-700 transition-colors disabled:opacity-70"
                                >
                                    {updatingStatus ? 'Menyimpan...' : 'Perbarui Status'}
                                </button>
                            </form>
                        )}

                        <div className="grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
                            <Panel title="Pusat Notifikasi Kebutuhan Darah" icon={BellRing}>
                                {unreadCount > 0 && (
                                    <div className="mb-3 flex justify-end">
                                        <button
                                            type="button"
                                            onClick={markAllRead}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-100"
                                        >
                                            <CheckCheck size={14} /> Tandai Semua Dibaca
                                        </button>
                                    </div>
                                )}
                                {notifications.length ? (
                                    <div className="divide-y divide-zinc-100 text-left">
                                        {notifications.map((notif) => (
                                            <div key={notif.id} className="py-3 text-sm space-y-1.5">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-bold text-zinc-950">{notif.judul}</span>
                                                    <div className="flex items-center gap-2 shrink-0">
                                                        <Badge
                                                            className={
                                                                notif.status_baca === 'belum'
                                                                    ? 'bg-red-50 text-red-700 ring-red-200'
                                                                    : 'bg-zinc-100 text-zinc-600 ring-zinc-200'
                                                            }
                                                        >
                                                            {notif.status_baca}
                                                        </Badge>
                                                        {notif.status_baca === 'belum' && (
                                                            <button
                                                                type="button"
                                                                onClick={() => markRead(notif.id)}
                                                                className="rounded bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                                                            >
                                                                Dibaca
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                                <p className="text-zinc-600">{notif.pesan}</p>
                                                <span className="text-[11px] text-zinc-400 block">{formatDateTime(notif.created_at)}</span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <EmptyState />
                                )}
                                <PaginationBar
                                    meta={roleData.pagination?.notifications}
                                    onPageChange={onQueryChange ? (page) => onQueryChange({ notifications_page: page }) : null}
                                />
                            </Panel>

                            <Panel title="Riwayat Donor Terakhir" icon={History}>
                                <SimpleTable
                                    columns={['Tanggal', 'Lokasi Faskes', 'Kantong', 'Status']}
                                    rows={donorHistory.map((item) => [
                                        formatDate(item.tanggal_donor),
                                        item.faskes ?? '-',
                                        `${item.jumlah_kantong} Kantong`,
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
                    <form onSubmit={submitProfile} className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
                        <h3 className="text-lg font-bold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                            <UserCheck size={20} className="text-red-500" />
                            Profil Akun & Data Medis Pendonor
                        </h3>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Nama Lengkap" value={profileForm.name} onChange={(v) => setProfileForm({ ...profileForm, name: v })} required />
                            <Field label="Email" type="email" value={profileForm.email} onChange={(v) => setProfileForm({ ...profileForm, email: v })} required />
                            <Field
                                label="Password Baru (Kosongkan jika tidak diubah)"
                                type="password"
                                minLength={6}
                                value={profileForm.password}
                                onChange={(v) => setProfileForm({ ...profileForm, password: v })}
                            />
                            <Field label="Nomor Handphone" value={profileForm.no_hp} onChange={(v) => setProfileForm({ ...profileForm, no_hp: v })} required />
                            <Field label="NIK" value={profileForm.nik} onChange={(v) => setProfileForm({ ...profileForm, nik: v })} required />
                            <Field
                                label="Tanggal Lahir"
                                type="date"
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
                            className="w-full inline-flex h-11 items-center justify-center rounded-xl bg-red-600 px-6 font-bold text-white shadow-sm hover:bg-red-700 transition-colors disabled:opacity-70"
                        >
                            {savingProfile ? 'Menyimpan...' : 'Simpan Profil Pendonor'}
                        </button>
                    </form>
                )}

                {subTab === 'riwayat' && (
                    <div className="space-y-4">
                        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <div className="text-xs font-bold uppercase tracking-wider text-zinc-500">Donor Terakhir</div>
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
                    <Panel title="Cari Lokasi Donor & Fasilitas Kesehatan Terdekat" icon={Warehouse}>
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
                                className="h-10 self-end inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-xs font-bold text-zinc-700 hover:bg-zinc-100"
                            >
                                <MapPin size={15} className="text-red-500" /> Lokasi Saya
                            </button>
                            <button
                                type="submit"
                                disabled={searchingFacilities}
                                className="h-10 self-end inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 font-bold text-white shadow-sm hover:bg-red-700 disabled:opacity-70"
                            >
                                <Search size={16} /> {searchingFacilities ? 'Mencari...' : 'Cari'}
                            </button>
                        </form>

                        <div className="mt-5 grid gap-4 sm:grid-cols-2">
                            {facilities.length ? (
                                facilities.map((f) => (
                                    <div key={f.id} className="rounded-xl border border-zinc-200 p-4 bg-zinc-50/40 space-y-2">
                                        <div className="flex items-start justify-between gap-2">
                                            <h4 className="font-bold text-zinc-950">{f.nama_faskes}</h4>
                                            <Badge className="bg-zinc-100 text-zinc-800 ring-zinc-200 shrink-0">{formatFacilityType(f.jenis_faskes)}</Badge>
                                        </div>
                                        <p className="text-xs text-zinc-600 flex items-start gap-1.5">
                                            <MapPin size={14} className="text-red-500 shrink-0 mt-0.5" />
                                            <span>{f.alamat}</span>
                                        </p>
                                        <div className="flex items-center justify-between text-xs text-zinc-500 pt-1">
                                            <span>Telp: {f.no_telepon ?? '-'}</span>
                                            {f.jarak_km !== null && f.jarak_km !== undefined && (
                                                <span className="font-bold text-teal-700">{f.jarak_km} km</span>
                                            )}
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
