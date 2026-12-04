import React, { useEffect, useMemo, useState } from 'react';
import { BellRing, ClipboardList, Droplets, HeartHandshake, Users, Warehouse } from 'lucide-react';
import { Field, Select, TextArea } from '../ui/Base';
import {
    addDaysToDateString,
    apiRequest,
    donorStatusOptions,
    facilityTypeOptions,
    filterFacilitiesForRole,
    getPasswordStrength,
    notifyError,
    notifySuccess,
} from '../../lib/api';

export function CreateUserForm({ references, facilities = [], refreshRoleData, setMessage }) {
    const roles = references.roles ?? [];
    const [form, setForm] = useState({
        name: '',
        email: '',
        password: '',
        no_hp: '',
        role_id: roles[0]?.id ?? '',
        fasilitas_kesehatan_id: '',
        jabatan: '',
    });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!form.role_id && roles[0]?.id) {
            setForm((current) => ({ ...current, role_id: roles[0].id }));
        }
    }, [roles, form.role_id]);

    const selectedRole = useMemo(
        () => roles.find((role) => String(role.id) === String(form.role_id)),
        [roles, form.role_id],
    );
    const needsFacility = ['admin_pmi', 'admin_faskes'].includes(selectedRole?.name);
    const eligibleFacilities = useMemo(
        () => filterFacilitiesForRole(selectedRole?.name, facilities),
        [selectedRole?.name, facilities],
    );

    function handleRoleChange(nextRoleId) {
        const nextRole = roles.find((role) => String(role.id) === String(nextRoleId));
        const nextEligible = filterFacilitiesForRole(nextRole?.name, facilities);
        setForm((current) => ({
            ...current,
            role_id: nextRoleId,
            fasilitas_kesehatan_id: nextEligible[0]?.id ?? '',
            jabatan: nextEligible.length ? current.jabatan : '',
        }));
    }

    function submit(event) {
        event.preventDefault();
        if (!/^\d{16}$/.test(form.nik.trim())) {
            notifyError(setMessage, new Error('NIK harus terdiri dari tepat 16 digit angka.'));
            return;
        }
        if (form.password.length < 8) {
            notifyError(setMessage, new Error('Kata sandi akun pendonor minimal 8 karakter.'));
            return;
        }
        setSubmitting(true);

        const payload = {
            name: form.name,
            email: form.email,
            password: form.password,
            no_hp: form.no_hp || null,
            role_id: Number(form.role_id),
            fasilitas_kesehatan_id: needsFacility && form.fasilitas_kesehatan_id ? Number(form.fasilitas_kesehatan_id) : null,
            jabatan: needsFacility && form.jabatan ? form.jabatan : null,
        };

        apiRequest('/api/users', { method: 'POST', body: JSON.stringify(payload) })
            .then(() => {
                notifySuccess(setMessage, 'User baru berhasil dibuat.');
                setForm({
                    name: '',
                    email: '',
                    password: '',
                    no_hp: '',
                    role_id: roles[0]?.id ?? '',
                    fasilitas_kesehatan_id: '',
                    jabatan: '',
                });
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setSubmitting(false));
    }

    return (
        <form onSubmit={submit} className="p-5 sm:p-6 bg-white rounded-2xl border border-zinc-200/80 shadow-xs space-y-4 text-left">
            <div className="flex items-center gap-3 border-b border-zinc-100 pb-3.5">
                <div className="grid size-10 place-items-center rounded-xl bg-rose-50 text-red-600 ring-1 ring-red-100 shrink-0">
                    <Users size={19} />
                </div>
                <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-zinc-950">Tambah User Baru</h3>
                    <p className="text-xs text-zinc-500">Buat akun baru untuk Super Admin, Admin PMI, Admin Faskes, atau Pendonor.</p>
                </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nama Lengkap" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
                <Field label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} required />
                <div>
                    <Field
                        label="Kata Sandi"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={128}
                        placeholder="Minimal 8 karakter"
                        value={form.password}
                        onChange={(v) => setForm({ ...form, password: v })}
                        required
                    />
                    {form.password && (() => {
                        const s = getPasswordStrength(form.password);
                        return (
                            <p className={`mt-1 text-[11px] font-semibold ${s.textClass}`}>Kekuatan: {s.label}</p>
                        );
                    })()}
                </div>
                <Field label="No HP (Opsional)" placeholder="0812xxxxxxxx" value={form.no_hp} onChange={(v) => setForm({ ...form, no_hp: v })} />
                <Select
                    label="Role Akses"
                    value={form.role_id}
                    onChange={handleRoleChange}
                    options={roles.map((r) => ({ value: r.id, label: r.label }))}
                />
                {needsFacility && (
                    <>
                        <Select
                            label="Fasilitas Kesehatan Mitra"
                            value={form.fasilitas_kesehatan_id}
                            onChange={(v) => setForm({ ...form, fasilitas_kesehatan_id: v })}
                            options={[{ value: '', label: '-- Pilih Faskes --' }].concat(
                                eligibleFacilities.map((f) => ({ value: f.id, label: f.nama_faskes })),
                            )}
                        />
                        <Field
                            label="Jabatan di Fasilitas"
                            placeholder="Contoh: Admin stok PMI"
                            value={form.jabatan}
                            onChange={(v) => setForm({ ...form, jabatan: v })}
                        />
                    </>
                )}
            </div>
            <button
                disabled={submitting}
                className="w-full inline-flex h-11 items-center justify-center rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 text-sm font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all disabled:opacity-70"
            >
                {submitting ? 'Memproses...' : 'Simpan User'}
            </button>
        </form>
    );
}

export function CreateFacilityForm({ facilityTypes = [], refreshRoleData, setMessage }) {
    const types = facilityTypes.length ? facilityTypes : facilityTypeOptions;
    const [form, setForm] = useState({
        nama_faskes: '',
        jenis_faskes: types[0]?.value ?? 'rumah_sakit',
        alamat: '',
        no_telepon: '',
        latitude: '',
        longitude: '',
    });
    const [submitting, setSubmitting] = useState(false);

    function submit(event) {
        event.preventDefault();
        if (!/^\d{16}$/.test(form.nik.trim())) {
            notifyError(setMessage, new Error('NIK harus terdiri dari tepat 16 digit angka.'));
            return;
        }
        if (form.password.length < 8) {
            notifyError(setMessage, new Error('Kata sandi akun pendonor minimal 8 karakter.'));
            return;
        }
        setSubmitting(true);

        const payload = {
            nama_faskes: form.nama_faskes,
            jenis_faskes: form.jenis_faskes,
            alamat: form.alamat,
            no_telepon: form.no_telepon || null,
            latitude: form.latitude !== '' ? Number(form.latitude) : null,
            longitude: form.longitude !== '' ? Number(form.longitude) : null,
        };

        apiRequest('/api/fasilitas-kesehatan', { method: 'POST', body: JSON.stringify(payload) })
            .then(() => {
                notifySuccess(setMessage, 'Fasilitas kesehatan berhasil ditambahkan.');
                setForm({
                    nama_faskes: '',
                    jenis_faskes: types[0]?.value ?? 'rumah_sakit',
                    alamat: '',
                    no_telepon: '',
                    latitude: '',
                    longitude: '',
                });
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setSubmitting(false));
    }

    return (
        <form onSubmit={submit} className="p-5 sm:p-6 bg-white rounded-2xl border border-zinc-200/80 shadow-xs space-y-4 text-left">
            <div className="flex items-center gap-3 border-b border-zinc-100 pb-3.5">
                <div className="grid size-10 place-items-center rounded-xl bg-rose-50 text-red-600 ring-1 ring-red-100 shrink-0">
                    <Warehouse size={19} />
                </div>
                <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-zinc-950">Tambah Faskes Baru</h3>
                    <p className="text-xs text-zinc-500">Daftarkan PMI, rumah sakit, puskesmas, atau klinik mitra baru.</p>
                </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nama Fasilitas" value={form.nama_faskes} onChange={(v) => setForm({ ...form, nama_faskes: v })} required />
                <Select label="Jenis Fasilitas" value={form.jenis_faskes} onChange={(v) => setForm({ ...form, jenis_faskes: v })} options={types} />
                <Field label="No Telepon Kontak" placeholder="024-xxxxxxx" value={form.no_telepon} onChange={(v) => setForm({ ...form, no_telepon: v })} />
                <div className="grid grid-cols-2 gap-2">
                    <Field
                        label="Latitude (Opsional)"
                        type="number"
                        step="any"
                        placeholder="-6.99"
                        value={form.latitude}
                        onChange={(v) => setForm({ ...form, latitude: v })}
                    />
                    <Field
                        label="Longitude (Opsional)"
                        type="number"
                        step="any"
                        placeholder="110.42"
                        value={form.longitude}
                        onChange={(v) => setForm({ ...form, longitude: v })}
                    />
                </div>
            </div>
            <TextArea
                label="Alamat Lengkap (gunakan format Jalan, Kota agar pencocokan wilayah akurat)"
                placeholder="Contoh: Jl. Fatmawati No. 1, Semarang"
                value={form.alamat}
                onChange={(v) => setForm({ ...form, alamat: v })}
                required
            />
            <button
                disabled={submitting}
                className="w-full inline-flex h-11 items-center justify-center rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 text-sm font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all disabled:opacity-70"
            >
                {submitting ? 'Memproses...' : 'Simpan Faskes'}
            </button>
        </form>
    );
}

export function StockForm({ references, roleData, refreshRoleData, setMessage }) {
    const bloodTypes = references.golongan_darah ?? [];
    const userFacilities = roleData.user?.fasilitas_kesehatan ?? [];
    const availableFacilities = userFacilities.length ? userFacilities : roleData.facilities ?? references.fasilitas_kesehatan ?? [];

    const [form, setForm] = useState({
        fasilitas_kesehatan_id: availableFacilities[0]?.id ?? '',
        golongan_darah_id: bloodTypes[0]?.id ?? '',
        jumlah_kantong: '',
        lokasi_penyimpanan: '',
    });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        setForm((current) => ({
            ...current,
            fasilitas_kesehatan_id: current.fasilitas_kesehatan_id || availableFacilities[0]?.id || '',
            golongan_darah_id: current.golongan_darah_id || bloodTypes[0]?.id || '',
        }));
    }, [availableFacilities[0]?.id, bloodTypes[0]?.id]);

    function submit(event) {
        event.preventDefault();

        if (!form.fasilitas_kesehatan_id) {
            notifyError(setMessage, new Error('Akun Anda belum tertaut ke fasilitas kesehatan mana pun.'));
            return;
        }

        setSubmitting(true);
        apiRequest('/api/stok-darah', {
            method: 'POST',
            body: JSON.stringify({
                fasilitas_kesehatan_id: Number(form.fasilitas_kesehatan_id),
                golongan_darah_id: Number(form.golongan_darah_id),
                jumlah_kantong: Number(form.jumlah_kantong),
                lokasi_penyimpanan: form.lokasi_penyimpanan || null,
            }),
        })
            .then(() => {
                notifySuccess(setMessage, 'Stok darah berhasil disimpan.');
                setForm((current) => ({
                    ...current,
                    jumlah_kantong: '',
                    lokasi_penyimpanan: '',
                }));
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setSubmitting(false));
    }

    return (
        <form onSubmit={submit} className="p-5 sm:p-6 bg-white rounded-2xl border border-zinc-200/80 shadow-xs space-y-4 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3.5">
                <div className="flex items-center gap-3">
                    <div className="grid size-10 place-items-center rounded-xl bg-rose-50 text-red-600 ring-1 ring-red-100 shrink-0">
                        <Droplets size={19} />
                    </div>
                    <div>
                        <h3 className="text-base sm:text-lg font-extrabold text-zinc-950">Perbarui Stok Darah</h3>
                        <p className="text-xs text-zinc-500">Tambah atau perbarui jumlah kantong darah tersedia di fasilitas.</p>
                    </div>
                </div>
                {availableFacilities.length === 1 && (
                    <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-bold text-zinc-700 ring-1 ring-zinc-200/70">
                        {availableFacilities[0].nama_faskes}
                    </span>
                )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                {availableFacilities.length > 1 && (
                    <Select
                        label="Fasilitas Kesehatan"
                        value={form.fasilitas_kesehatan_id}
                        onChange={(v) => setForm({ ...form, fasilitas_kesehatan_id: v })}
                        options={availableFacilities.map((f) => ({ value: f.id, label: f.nama_faskes }))}
                    />
                )}
                <Select
                    label="Golongan Darah"
                    value={form.golongan_darah_id}
                    onChange={(v) => setForm({ ...form, golongan_darah_id: v })}
                    options={bloodTypes.map((g) => ({ value: g.id, label: `${g.golongan}${g.rhesus}` }))}
                />
                <Field
                    label="Jumlah Kantong"
                    type="number"
                    min="0"
                    value={form.jumlah_kantong}
                    onChange={(v) => setForm({ ...form, jumlah_kantong: v })}
                    required
                />
                <Field
                    label="Lokasi / Ruang Penyimpanan"
                    placeholder="Contoh: Cold room A1"
                    value={form.lokasi_penyimpanan}
                    onChange={(v) => setForm({ ...form, lokasi_penyimpanan: v })}
                />
            </div>
            <button
                disabled={submitting}
                className="w-full inline-flex h-11 items-center justify-center rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 text-sm font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all disabled:opacity-70"
            >
                {submitting ? 'Memproses...' : 'Simpan Stok'}
            </button>
        </form>
    );
}

export function DonorForm({ references, refreshRoleData, setMessage }) {
    const bloodTypes = references.golongan_darah ?? [];
    const today = new Date().toISOString().slice(0, 10);
    const [form, setForm] = useState({
        name: '',
        email: '',
        password: '',
        no_hp: '',
        nik: '',
        alamat: '',
        tanggal_lahir: '',
        jenis_kelamin: 'L',
        golongan_darah_id: bloodTypes[0]?.id ?? '',
        berat_badan: '',
        riwayat_penyakit: '',
        status_donor: 'tersedia',
    });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!form.golongan_darah_id && bloodTypes[0]?.id) {
            setForm((current) => ({ ...current, golongan_darah_id: bloodTypes[0].id }));
        }
    }, [bloodTypes, form.golongan_darah_id]);

    function submit(event) {
        event.preventDefault();
        if (!/^\d{16}$/.test(form.nik.trim())) {
            notifyError(setMessage, new Error('NIK harus terdiri dari tepat 16 digit angka.'));
            return;
        }
        if (form.password.length < 8) {
            notifyError(setMessage, new Error('Kata sandi akun pendonor minimal 8 karakter.'));
            return;
        }
        setSubmitting(true);
        apiRequest('/api/pendonor', {
            method: 'POST',
            body: JSON.stringify({
                ...form,
                golongan_darah_id: Number(form.golongan_darah_id),
                berat_badan: Number(form.berat_badan),
                riwayat_penyakit: form.riwayat_penyakit || null,
            }),
        })
            .then(() => {
                notifySuccess(setMessage, 'Pendonor berhasil didaftarkan.');
                setForm({
                    name: '',
                    email: '',
                    password: '',
                    no_hp: '',
                    nik: '',
                    alamat: '',
                    tanggal_lahir: '',
                    jenis_kelamin: 'L',
                    golongan_darah_id: bloodTypes[0]?.id ?? '',
                    berat_badan: '',
                    riwayat_penyakit: '',
                    status_donor: 'tersedia',
                });
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setSubmitting(false));
    }

    return (
        <form onSubmit={submit} className="p-5 sm:p-6 bg-white rounded-2xl border border-zinc-200/80 shadow-xs space-y-4 text-left">
            <div className="flex items-center gap-3 border-b border-zinc-100 pb-3.5">
                <div className="grid size-10 place-items-center rounded-xl bg-rose-50 text-red-600 ring-1 ring-red-100 shrink-0">
                    <Users size={19} />
                </div>
                <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-zinc-950">Daftarkan Pendonor Baru</h3>
                    <p className="text-xs text-zinc-500">Registrasi akun dan data medis pendonor langsung oleh petugas PMI.</p>
                </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nama Lengkap" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
                <Field label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} required />
                <div>
                    <Field
                        label="Kata Sandi Akun Pendonor"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={128}
                        placeholder="Minimal 8 karakter"
                        value={form.password}
                        onChange={(v) => setForm({ ...form, password: v })}
                        required
                    />
                    {form.password && (() => {
                        const s = getPasswordStrength(form.password);
                        return (
                            <p className={`mt-1 text-[11px] font-semibold ${s.textClass}`}>Kekuatan: {s.label}</p>
                        );
                    })()}
                </div>
                <Field label="No HP" type="tel" value={form.no_hp} onChange={(v) => setForm({ ...form, no_hp: v })} required />
                <Field
                    label="NIK (16 Digit)"
                    inputMode="numeric"
                    maxLength={16}
                    pattern="\d{16}"
                    placeholder="16 digit angka NIK"
                    value={form.nik}
                    onChange={(v) => setForm({ ...form, nik: v.replace(/\D/g, '').slice(0, 16) })}
                    required
                />
                <Field label="Tanggal Lahir" type="date" max={today} value={form.tanggal_lahir} onChange={(v) => setForm({ ...form, tanggal_lahir: v })} required />
                <Select
                    label="Jenis Kelamin"
                    value={form.jenis_kelamin}
                    onChange={(v) => setForm({ ...form, jenis_kelamin: v })}
                    options={[
                        { value: 'L', label: 'Laki-laki' },
                        { value: 'P', label: 'Perempuan' },
                    ]}
                />
                <Select
                    label="Golongan Darah"
                    value={form.golongan_darah_id}
                    onChange={(v) => setForm({ ...form, golongan_darah_id: v })}
                    options={bloodTypes.map((g) => ({ value: g.id, label: `${g.golongan}${g.rhesus}` }))}
                />
                <Field
                    label="Berat Badan (kg)"
                    type="number"
                    min="30"
                    max="300"
                    step="0.1"
                    value={form.berat_badan}
                    onChange={(v) => setForm({ ...form, berat_badan: v })}
                    required
                />
                <Select
                    label="Status Donor"
                    value={form.status_donor}
                    onChange={(v) => setForm({ ...form, status_donor: v })}
                    options={donorStatusOptions}
                />
            </div>
            <TextArea
                label="Alamat Lengkap"
                placeholder="Contoh: Tembalang, Semarang"
                value={form.alamat}
                onChange={(v) => setForm({ ...form, alamat: v })}
                required
            />
            <TextArea
                label="Riwayat Penyakit (Opsional)"
                value={form.riwayat_penyakit}
                onChange={(v) => setForm({ ...form, riwayat_penyakit: v })}
            />
            <button
                disabled={submitting}
                className="w-full inline-flex h-11 items-center justify-center rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 text-sm font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all disabled:opacity-70"
            >
                {submitting ? 'Memproses...' : 'Daftarkan Pendonor'}
            </button>
        </form>
    );
}

export function DonationRecordForm({ roleData, refreshRoleData, setMessage }) {
    const donors = roleData.donors ?? [];
    const userFacilities = roleData.user?.fasilitas_kesehatan ?? [];
    const availableFacilities = userFacilities.length ? userFacilities : roleData.facilities ?? [];

    const [form, setForm] = useState({
        pendonor_id: donors[0]?.id ?? '',
        fasilitas_kesehatan_id: availableFacilities[0]?.id ?? '',
        tanggal_donor: new Date().toISOString().slice(0, 10),
        jumlah_kantong: 1,
        status: 'berhasil',
        catatan: '',
    });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        setForm((current) => ({
            ...current,
            pendonor_id: current.pendonor_id || donors[0]?.id || '',
            fasilitas_kesehatan_id: current.fasilitas_kesehatan_id || availableFacilities[0]?.id || '',
        }));
    }, [donors[0]?.id, availableFacilities[0]?.id]);

    function submit(event) {
        event.preventDefault();

        if (!form.pendonor_id || !form.fasilitas_kesehatan_id) {
            notifyError(setMessage, new Error('Pendonor dan fasilitas kesehatan wajib dipilih.'));
            return;
        }

        setSubmitting(true);
        apiRequest('/api/donor-darah', {
            method: 'POST',
            body: JSON.stringify({
                ...form,
                pendonor_id: Number(form.pendonor_id),
                fasilitas_kesehatan_id: Number(form.fasilitas_kesehatan_id),
                jumlah_kantong: Number(form.jumlah_kantong),
                catatan: form.catatan || null,
            }),
        })
            .then(() => {
                notifySuccess(setMessage, 'Riwayat aktivitas donor berhasil dicatat.');
                setForm((current) => ({ ...current, jumlah_kantong: 1, status: 'berhasil', catatan: '' }));
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setSubmitting(false));
    }

    return (
        <form onSubmit={submit} className="p-5 sm:p-6 bg-white rounded-2xl border border-zinc-200/80 shadow-xs space-y-4 text-left">
            <div className="flex items-center gap-3 border-b border-zinc-100 pb-3.5">
                <div className="grid size-10 place-items-center rounded-xl bg-zinc-100 text-zinc-800 ring-1 ring-zinc-200 shrink-0">
                    <HeartHandshake size={19} />
                </div>
                <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-zinc-950">Catat Riwayat Donor Darah</h3>
                    <p className="text-xs text-zinc-500">Perbarui riwayat donasi dan tanggal donor terakhir pendonor.</p>
                </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                <Select
                    label="Pendonor"
                    value={form.pendonor_id}
                    onChange={(v) => setForm({ ...form, pendonor_id: v })}
                    options={
                        donors.length
                            ? donors.map((d) => ({ value: d.id, label: `${d.nama} (${d.golongan})` }))
                            : [{ value: '', label: 'Belum ada pendonor' }]
                    }
                />
                {availableFacilities.length > 1 ? (
                    <Select
                        label="Fasilitas Pelaksana"
                        value={form.fasilitas_kesehatan_id}
                        onChange={(v) => setForm({ ...form, fasilitas_kesehatan_id: v })}
                        options={availableFacilities.map((f) => ({ value: f.id, label: f.nama_faskes }))}
                    />
                ) : (
                    <Field
                        label="Tanggal Donor"
                        type="date"
                        max={new Date().toISOString().slice(0, 10)}
                        value={form.tanggal_donor}
                        onChange={(v) => setForm({ ...form, tanggal_donor: v })}
                        required
                    />
                )}
                {availableFacilities.length > 1 && (
                    <Field
                        label="Tanggal Donor"
                        type="date"
                        max={new Date().toISOString().slice(0, 10)}
                        value={form.tanggal_donor}
                        onChange={(v) => setForm({ ...form, tanggal_donor: v })}
                        required
                    />
                )}
                <Field
                    label="Jumlah Kantong"
                    type="number"
                    min="1"
                    max="10"
                    value={form.jumlah_kantong}
                    onChange={(v) => setForm({ ...form, jumlah_kantong: v })}
                    required
                />
                <Select
                    label="Status Donor"
                    value={form.status}
                    onChange={(v) => setForm({ ...form, status: v })}
                    options={[
                        { value: 'berhasil', label: 'Berhasil' },
                        { value: 'gagal', label: 'Gagal' },
                    ]}
                />
            </div>
            <Field label="Catatan (Opsional)" placeholder="Contoh: Donor rutin PMI" value={form.catatan} onChange={(v) => setForm({ ...form, catatan: v })} />
            <button
                disabled={submitting || !donors.length}
                className="w-full inline-flex h-11 items-center justify-center rounded-xl bg-zinc-900 px-5 text-sm font-bold text-white shadow-sm hover:bg-zinc-800 transition-all disabled:opacity-60"
            >
                {submitting ? 'Menyimpan...' : 'Catat Riwayat Donor'}
            </button>
        </form>
    );
}

export function BloodBagForm({ references, roleData, refreshRoleData, setMessage }) {
    const bloodTypes = references.golongan_darah ?? [];
    const userFacilities = roleData.user?.fasilitas_kesehatan ?? [];
    const availableFacilities = userFacilities.length ? userFacilities : roleData.facilities ?? references.fasilitas_kesehatan ?? [];
    const today = new Date().toISOString().slice(0, 10);

    const [form, setForm] = useState({
        kode_kantong: '',
        fasilitas_kesehatan_id: availableFacilities[0]?.id ?? '',
        golongan_darah_id: bloodTypes[0]?.id ?? '',
        tanggal_donor: today,
        tanggal_kedaluwarsa: addDaysToDateString(today, 35),
        lokasi_penyimpanan: '',
        status: 'tersedia',
    });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        setForm((current) => ({
            ...current,
            fasilitas_kesehatan_id: current.fasilitas_kesehatan_id || availableFacilities[0]?.id || '',
            golongan_darah_id: current.golongan_darah_id || bloodTypes[0]?.id || '',
        }));
    }, [availableFacilities[0]?.id, bloodTypes[0]?.id]);

    function handleDonorDateChange(nextDate) {
        setForm((current) => ({
            ...current,
            tanggal_donor: nextDate,
            tanggal_kedaluwarsa: addDaysToDateString(nextDate, 35) || current.tanggal_kedaluwarsa,
        }));
    }

    function submit(event) {
        event.preventDefault();

        if (!form.fasilitas_kesehatan_id) {
            notifyError(setMessage, new Error('Fasilitas kesehatan tidak ditemukan pada akun Anda.'));
            return;
        }

        setSubmitting(true);
        apiRequest('/api/kantong-darah', {
            method: 'POST',
            body: JSON.stringify({
                ...form,
                fasilitas_kesehatan_id: Number(form.fasilitas_kesehatan_id),
                golongan_darah_id: Number(form.golongan_darah_id),
                lokasi_penyimpanan: form.lokasi_penyimpanan || null,
            }),
        })
            .then(() => {
                notifySuccess(setMessage, 'Kantong darah berhasil dicatat dan stok otomatis disesuaikan.');
                setForm((current) => ({
                    ...current,
                    kode_kantong: '',
                    lokasi_penyimpanan: '',
                    status: 'tersedia',
                }));
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setSubmitting(false));
    }

    return (
        <form onSubmit={submit} className="p-5 sm:p-6 bg-white rounded-2xl border border-zinc-200/80 shadow-xs space-y-4 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3.5">
                <div className="flex items-center gap-3">
                    <div className="grid size-10 place-items-center rounded-xl bg-rose-50 text-red-600 ring-1 ring-red-100 shrink-0">
                        <Droplets size={19} />
                    </div>
                    <div>
                        <h3 className="text-base sm:text-lg font-extrabold text-zinc-950">Catat Kantong Darah Baru</h3>
                        <p className="text-xs text-zinc-500">Pelacakan kode kantong & kedaluwarsa otomatis (FEFO 35 hari).</p>
                    </div>
                </div>
                {availableFacilities.length === 1 && (
                    <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-bold text-zinc-700 ring-1 ring-zinc-200/70">
                        {availableFacilities[0].nama_faskes}
                    </span>
                )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                <Field
                    label="Kode Kantong"
                    placeholder="Contoh: BC-PMI-OPO-0002"
                    value={form.kode_kantong}
                    onChange={(v) => setForm({ ...form, kode_kantong: v })}
                    required
                />
                <Select
                    label="Golongan Darah"
                    value={form.golongan_darah_id}
                    onChange={(v) => setForm({ ...form, golongan_darah_id: v })}
                    options={bloodTypes.map((g) => ({ value: g.id, label: `${g.golongan}${g.rhesus}` }))}
                />
                {availableFacilities.length > 1 && (
                    <Select
                        label="Fasilitas Kesehatan"
                        value={form.fasilitas_kesehatan_id}
                        onChange={(v) => setForm({ ...form, fasilitas_kesehatan_id: v })}
                        options={availableFacilities.map((f) => ({ value: f.id, label: f.nama_faskes }))}
                    />
                )}
                <Field label="Tanggal Donor" type="date" max={today} value={form.tanggal_donor} onChange={handleDonorDateChange} required />
                <Field
                    label="Tanggal Kedaluwarsa"
                    type="date"
                    min={form.tanggal_donor}
                    value={form.tanggal_kedaluwarsa}
                    onChange={(v) => setForm({ ...form, tanggal_kedaluwarsa: v })}
                    required
                />
                <Select
                    label="Status Kantong"
                    value={form.status}
                    onChange={(v) => setForm({ ...form, status: v })}
                    options={[
                        { value: 'tersedia', label: 'Tersedia' },
                        { value: 'digunakan', label: 'Digunakan' },
                        { value: 'expired', label: 'Expired' },
                    ]}
                />
                <Field
                    label="Lokasi Penyimpanan"
                    placeholder="Contoh: Cold room O1"
                    value={form.lokasi_penyimpanan}
                    onChange={(v) => setForm({ ...form, lokasi_penyimpanan: v })}
                />
            </div>
            <button
                disabled={submitting}
                className="w-full inline-flex h-11 items-center justify-center rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 text-sm font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all disabled:opacity-70"
            >
                {submitting ? 'Memproses...' : 'Simpan Kantong'}
            </button>
        </form>
    );
}

export function BloodRequestForm({ references, roleData, refreshRoleData, setMessage }) {
    const bloodTypes = references.golongan_darah ?? [];
    const userFacilities = roleData.user?.fasilitas_kesehatan ?? [];
    const [form, setForm] = useState({
        fasilitas_kesehatan_id: userFacilities[0]?.id ?? '',
        nama_pasien: '',
        nomor_rekam_medis: '',
        ruang_perawatan: '',
        diagnosa: '',
        golongan_darah_id: bloodTypes[0]?.id ?? '',
        jumlah_kantong: '',
        tingkat_urgensi: 'sedang',
        catatan: '',
    });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        setForm((current) => ({
            ...current,
            fasilitas_kesehatan_id: current.fasilitas_kesehatan_id || userFacilities[0]?.id || '',
            golongan_darah_id: current.golongan_darah_id || bloodTypes[0]?.id || '',
        }));
    }, [userFacilities[0]?.id, bloodTypes[0]?.id]);

    function submit(event) {
        event.preventDefault();
        const facilityId = form.fasilitas_kesehatan_id || userFacilities[0]?.id || '';

        if (!facilityId) {
            notifyError(setMessage, new Error('Akun Anda tidak terhubung dengan fasilitas kesehatan mana pun.'));
            return;
        }

        setSubmitting(true);
        apiRequest('/api/permintaan-darah/darurat', {
            method: 'POST',
            body: JSON.stringify({
                ...form,
                fasilitas_kesehatan_id: Number(facilityId),
                golongan_darah_id: Number(form.golongan_darah_id),
                jumlah_kantong: Number(form.jumlah_kantong),
                nomor_rekam_medis: form.nomor_rekam_medis || null,
                ruang_perawatan: form.ruang_perawatan || null,
                diagnosa: form.diagnosa || null,
                catatan: form.catatan || null,
            }),
        })
            .then(() => {
                notifySuccess(setMessage, 'Permintaan darah berhasil diajukan.');
                setForm((current) => ({
                    ...current,
                    nama_pasien: '',
                    nomor_rekam_medis: '',
                    ruang_perawatan: '',
                    diagnosa: '',
                    jumlah_kantong: '',
                    tingkat_urgensi: 'sedang',
                    catatan: '',
                }));
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setSubmitting(false));
    }

    return (
        <form onSubmit={submit} className="p-5 sm:p-6 bg-white rounded-2xl border border-zinc-200/80 shadow-xs space-y-4 text-left">
            <div className="flex items-center gap-3 border-b border-zinc-100 pb-3.5">
                <div className="grid size-10 place-items-center rounded-xl bg-rose-50 text-red-600 ring-1 ring-red-100 shrink-0">
                    <ClipboardList size={19} />
                </div>
                <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-zinc-950">Buat Permintaan Darah</h3>
                    <p className="text-xs text-zinc-500">Permintaan berstatus Gawat Darurat otomatis menyiarkan notifikasi ke pendonor cocok.</p>
                </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                {userFacilities.length > 1 && (
                    <Select
                        label="Fasilitas Peminta"
                        value={form.fasilitas_kesehatan_id}
                        onChange={(v) => setForm({ ...form, fasilitas_kesehatan_id: v })}
                        options={userFacilities.map((f) => ({ value: f.id, label: f.nama_faskes }))}
                    />
                )}
                <Field label="Nama Pasien" placeholder="Nama lengkap pasien" value={form.nama_pasien} onChange={(v) => setForm({ ...form, nama_pasien: v })} required />
                <Field
                    label="No Rekam Medis"
                    placeholder="Nomor rekam medis pasien"
                    value={form.nomor_rekam_medis}
                    onChange={(v) => setForm({ ...form, nomor_rekam_medis: v })}
                    required
                />
                <Field label="Ruang Perawatan" placeholder="Contoh: ICU Bed 3" value={form.ruang_perawatan} onChange={(v) => setForm({ ...form, ruang_perawatan: v })} />
                <Field label="Diagnosa Klinis" placeholder="Contoh: Anemia Akut" value={form.diagnosa} onChange={(v) => setForm({ ...form, diagnosa: v })} />
                <Select
                    label="Golongan Darah"
                    value={form.golongan_darah_id}
                    onChange={(v) => setForm({ ...form, golongan_darah_id: v })}
                    options={bloodTypes.map((g) => ({ value: g.id, label: `${g.golongan}${g.rhesus}` }))}
                />
                <Field
                    label="Jumlah Kantong (ktg)"
                    type="number"
                    min="1"
                    max="100"
                    value={form.jumlah_kantong}
                    onChange={(v) => setForm({ ...form, jumlah_kantong: v })}
                    required
                />
                <Select
                    label="Tingkat Urgensi"
                    value={form.tingkat_urgensi}
                    onChange={(v) => setForm({ ...form, tingkat_urgensi: v })}
                    options={[
                        { value: 'rendah', label: 'Rendah' },
                        { value: 'sedang', label: 'Sedang' },
                        { value: 'darurat', label: 'Gawat Darurat' },
                    ]}
                />
            </div>
            <TextArea label="Catatan Tambahan" value={form.catatan} onChange={(v) => setForm({ ...form, catatan: v })} />
            <button
                disabled={submitting}
                className="w-full inline-flex h-11 items-center justify-center rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 text-sm font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all disabled:opacity-70"
            >
                {submitting ? 'Memproses...' : 'Kirim Permintaan'}
            </button>
        </form>
    );
}

export function NotifyDonorForm({ references, roleData, setMessage }) {
    const bloodTypes = references.golongan_darah ?? [];
    const [form, setForm] = useState({
        golongan_darah_id: bloodTypes[0]?.id ?? '',
        fasilitas_kesehatan_id: roleData.user?.fasilitas_kesehatan?.[0]?.id ?? '',
        lokasi: '',
        pesan: 'Dibutuhkan pendonor aktif segera untuk membantu pasien darurat.',
    });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        setForm((current) => ({
            ...current,
            golongan_darah_id: current.golongan_darah_id || bloodTypes[0]?.id || '',
            fasilitas_kesehatan_id: current.fasilitas_kesehatan_id || roleData.user?.fasilitas_kesehatan?.[0]?.id || '',
        }));
    }, [bloodTypes[0]?.id, roleData.user?.fasilitas_kesehatan?.[0]?.id]);

    function submit(event) {
        event.preventDefault();
        if (!/^\d{16}$/.test(form.nik.trim())) {
            notifyError(setMessage, new Error('NIK harus terdiri dari tepat 16 digit angka.'));
            return;
        }
        if (form.password.length < 8) {
            notifyError(setMessage, new Error('Kata sandi akun pendonor minimal 8 karakter.'));
            return;
        }
        setSubmitting(true);
        apiRequest('/api/notifikasi/matching-donors', {
            method: 'POST',
            body: JSON.stringify({
                golongan_darah_id: Number(form.golongan_darah_id),
                fasilitas_kesehatan_id: form.fasilitas_kesehatan_id ? Number(form.fasilitas_kesehatan_id) : null,
                lokasi: form.lokasi || null,
                pesan: form.pesan || null,
            }),
        })
            .then((res) => {
                notifySuccess(setMessage, `${res.message ?? 'Notifikasi diproses.'} (${res.total_notifikasi ?? 0} pendonor menerima notifikasi)`);
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setSubmitting(false));
    }

    return (
        <form onSubmit={submit} className="p-5 sm:p-6 bg-white rounded-2xl border border-zinc-200/80 shadow-xs space-y-4 text-left">
            <div className="flex items-center gap-3 border-b border-zinc-100 pb-3.5">
                <div className="grid size-10 place-items-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/70 shrink-0">
                    <BellRing size={19} />
                </div>
                <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-zinc-950">Siarkan Notifikasi Pendonor Cocok</h3>
                    <p className="text-xs text-zinc-500">Kirim panggilan donor in-app dan email ke pendonor tersedia sesuai golongan darah.</p>
                </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                <Select
                    label="Golongan Darah Pasien"
                    value={form.golongan_darah_id}
                    onChange={(v) => setForm({ ...form, golongan_darah_id: v })}
                    options={bloodTypes.map((g) => ({ value: g.id, label: `${g.golongan}${g.rhesus}` }))}
                />
                <Field
                    label="Wilayah / Kota Target (Opsional)"
                    placeholder="Contoh: Semarang (kosongkan untuk semua wilayah)"
                    value={form.lokasi}
                    onChange={(v) => setForm({ ...form, lokasi: v })}
                />
            </div>
            <TextArea label="Pesan Siaran" value={form.pesan} onChange={(v) => setForm({ ...form, pesan: v })} required />
            <button
                disabled={submitting}
                className="w-full inline-flex h-11 items-center justify-center rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 text-sm font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all disabled:opacity-70"
            >
                {submitting ? 'Memproses...' : 'Kirim Siaran Notifikasi'}
            </button>
        </form>
    );
}
