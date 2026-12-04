import React, { useEffect, useState } from 'react';
import { CheckCircle2, HeartHandshake, Loader2, ShieldCheck } from 'lucide-react';
import { Field, Select, TextArea } from '../components/ui/Base';
import { BloodCareLogo, HeartbeatPattern, KikoMascot } from '../components/ui/Visuals';
import { apiRequest, getPasswordStrength } from '../lib/api';

export function RegisterPage({ auth, loading, loadError, references }) {
    const bloodTypes = references.golongan_darah ?? [];
    const today = new Date().toISOString().slice(0, 10);
    const [form, setForm] = useState({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        no_hp: '',
        nik: '',
        alamat: '',
        tanggal_lahir: '',
        jenis_kelamin: 'L',
        golongan_darah_id: bloodTypes[0]?.id ?? '',
        berat_badan: '',
        riwayat_penyakit: '',
    });
    const [message, setMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!form.golongan_darah_id && bloodTypes[0]?.id) {
            setForm((current) => ({ ...current, golongan_darah_id: bloodTypes[0].id }));
        }
    }, [bloodTypes, form.golongan_darah_id]);

    const strength = getPasswordStrength(form.password);

    function submitRegister(event) {
        event.preventDefault();
        setMessage('');

        if (!/^\d{16}$/.test(form.nik.trim())) {
            setMessage('NIK harus terdiri dari tepat 16 digit angka.');
            return;
        }

        if (form.password.length < 8) {
            setMessage('Kata sandi minimal harus terdiri dari 8 karakter.');
            return;
        }

        if (form.password !== form.password_confirmation) {
            setMessage('Konfirmasi kata sandi tidak cocok.');
            return;
        }

        setSubmitting(true);

        apiRequest('/register', {
            method: 'POST',
            body: JSON.stringify({
                name: form.name.trim(),
                email: form.email.trim(),
                password: form.password,
                password_confirmation: form.password_confirmation,
                no_hp: form.no_hp.trim(),
                nik: form.nik.trim(),
                alamat: form.alamat.trim(),
                tanggal_lahir: form.tanggal_lahir,
                jenis_kelamin: form.jenis_kelamin,
                golongan_darah_id: Number(form.golongan_darah_id),
                berat_badan: Number(form.berat_badan),
                riwayat_penyakit: form.riwayat_penyakit.trim() || null,
            }),
        })
            .then((payload) => {
                window.location.href = payload.user?.role_url ?? '/roles/pendonor';
            })
            .catch((error) => setMessage(error.message))
            .finally(() => setSubmitting(false));
    }

    return (
        <main className="min-h-screen bg-auth-mesh flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
            <div className="animate-fade-up mx-auto max-w-6xl w-full bg-white rounded-3xl shadow-2xl shadow-zinc-900/10 overflow-hidden ring-1 ring-zinc-200/80 grid lg:grid-cols-[0.86fr_1.14fr]">
                <section className="bg-gradient-to-br from-red-700 via-red-600 to-rose-700 p-8 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden">
                    <div className="absolute -left-24 -top-24 size-80 rounded-full bg-white/10 blur-2xl" />
                    <div className="absolute -right-24 -bottom-24 size-80 rounded-full bg-black/20 blur-2xl" />
                    <HeartbeatPattern className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 w-full text-white/10" />

                    <div className="relative space-y-5 text-left">
                        <div className="flex items-center gap-3">
                            <div className="bg-white/15 backdrop-blur-md p-2 rounded-2xl ring-1 ring-white/25 shadow-lg">
                                <BloodCareLogo size={40} />
                            </div>
                            <div>
                                <h1 className="text-2xl font-black tracking-tight">BloodCare</h1>
                                <p className="text-[11px] text-rose-100/90 uppercase font-bold tracking-widest">DarahSiaga Pendonor</p>
                            </div>
                        </div>

                        <div className="pt-3 space-y-2.5">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white ring-1 ring-white/20">
                                <HeartHandshake size={12} />
                                Registrasi Pendonor Sukarela
                            </span>
                            <h2 className="text-3xl font-extrabold tracking-tight leading-tight">Mulai Langkah Kebaikanmu Hari Ini</h2>
                            <p className="text-sm text-rose-100/90 leading-relaxed font-medium">
                                Daftarkan dirimu sebagai pendonor sukarela dan bantu pasien yang membutuhkan transfusi darah darurat.
                            </p>
                        </div>

                        <div className="space-y-2.5 pt-1">
                            {[
                                'Panggilan darurat otomatis sesuai golongan darah & kota',
                                'Catatan riwayat donor & jeda kelayakan 56 hari digital',
                                'Privasi NIK, nomor HP, & data medis dijaga ketat',
                            ].map((item) => (
                                <div key={item} className="flex items-center gap-2 text-xs font-semibold text-rose-50/95">
                                    <CheckCircle2 size={14} className="text-rose-200 shrink-0" />
                                    <span>{item}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="relative my-8 flex flex-col items-center justify-center">
                        <div className="relative grid place-items-center rounded-full bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur-xs">
                            <KikoMascot size={185} />
                        </div>
                        <div className="mt-4 bg-white/15 backdrop-blur-md px-4 py-2 rounded-full border border-white/20 text-center">
                            <p className="text-xs font-bold text-rose-50">"Satu donor dapat menyelamatkan hingga tiga nyawa."</p>
                        </div>
                    </div>

                    <div className="relative pt-4 border-t border-white/15 flex flex-col sm:flex-row gap-3 items-center justify-between text-sm">
                        <a href="/?portal=1" className="inline-flex items-center gap-1.5 font-semibold text-rose-100 hover:text-white transition-colors">
                            ← Kembali ke Beranda
                        </a>
                        <a
                            href="/login"
                            className="inline-flex items-center gap-1.5 bg-white text-red-700 font-bold px-4 py-2 rounded-xl shadow-md hover:bg-rose-50 transition-all"
                        >
                            Sudah Punya Akun? Login
                        </a>
                    </div>
                </section>

                <section className="p-8 sm:p-10 flex flex-col justify-between text-left bg-white">
                    <div>
                        <div className="border-b border-zinc-100 pb-5">
                            <span className="text-[11px] font-extrabold uppercase tracking-widest text-red-600">Formulir Pendaftaran</span>
                            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950 mt-1">Buat Akun Pendonor Baru</h2>
                            <p className="text-sm text-zinc-500 mt-1">Lengkapi informasi akun dan profil medis Anda di bawah ini.</p>
                        </div>

                        {auth?.authenticated && (
                            <div className="mt-4 rounded-xl bg-amber-50 p-3.5 text-xs font-semibold text-amber-900 border border-amber-200 flex items-center justify-between gap-2">
                                <span>
                                    Anda sudah masuk sebagai <strong>{auth.user?.name}</strong>.
                                </span>
                                {auth.user?.role_url && (
                                    <a href={auth.user.role_url} className="underline font-bold shrink-0">
                                        Buka Dashboard
                                    </a>
                                )}
                            </div>
                        )}
                        {message && (
                            <div role="alert" className="mt-4 rounded-xl bg-red-50 p-3.5 text-xs font-bold text-red-700 border border-red-200">
                                ⚠ {message}
                            </div>
                        )}
                        {loading && (
                            <div className="mt-4 rounded-xl bg-zinc-50 p-3 text-xs font-semibold text-zinc-600 border border-zinc-200 flex items-center gap-2">
                                <Loader2 size={14} className="animate-spin text-red-600" />
                                Menyiapkan formulir...
                            </div>
                        )}
                        {loadError && (
                            <div role="alert" className="mt-4 rounded-xl bg-red-50 p-3.5 text-xs font-bold text-red-700 border border-red-200">
                                {loadError}
                            </div>
                        )}

                        <form onSubmit={submitRegister} className="mt-6 grid gap-4 sm:grid-cols-2">
                            <div className="sm:col-span-2 flex items-center gap-2.5 pb-1">
                                <span className="grid size-6 place-items-center rounded-full bg-red-600 text-[11px] font-extrabold text-white">1</span>
                                <span className="text-xs font-extrabold uppercase tracking-wider text-zinc-900">Informasi Akun</span>
                                <div className="h-px bg-zinc-100 flex-1" />
                            </div>

                            <Field
                                label="Nama Lengkap"
                                autoComplete="name"
                                placeholder="Masukkan nama lengkap Anda"
                                value={form.name}
                                onChange={(value) => setForm({ ...form, name: value })}
                                required
                            />
                            <Field
                                label="Email Aktif"
                                type="email"
                                autoComplete="email"
                                placeholder="nama@domain.com"
                                value={form.email}
                                onChange={(value) => setForm({ ...form, email: value })}
                                required
                            />
                            <div>
                                <Field
                                    label="Kata Sandi"
                                    type="password"
                                    autoComplete="new-password"
                                    minLength={8}
                                    maxLength={128}
                                    placeholder="Minimal 8 karakter"
                                    value={form.password}
                                    onChange={(value) => setForm({ ...form, password: value })}
                                    required
                                />
                                {form.password && (
                                    <div className="mt-1.5 space-y-1">
                                        <div className="grid grid-cols-3 gap-1">
                                            {[1, 2, 3].map((step) => (
                                                <div
                                                    key={step}
                                                    className={`h-1.5 rounded-full transition-colors ${
                                                        strength.score >= step ? strength.barClass : 'bg-zinc-200'
                                                    }`}
                                                />
                                            ))}
                                        </div>
                                        <p className={`text-[11px] font-semibold ${strength.textClass}`}>Kekuatan: {strength.label}</p>
                                    </div>
                                )}
                            </div>
                            <Field
                                label="Konfirmasi Kata Sandi"
                                type="password"
                                autoComplete="new-password"
                                minLength={8}
                                maxLength={128}
                                placeholder="Ulangi kata sandi Anda"
                                value={form.password_confirmation}
                                onChange={(value) => setForm({ ...form, password_confirmation: value })}
                                required
                            />
                            <div className="sm:col-span-2">
                                <Field
                                    label="Nomor Handphone"
                                    type="tel"
                                    autoComplete="tel"
                                    placeholder="Contoh: 081234567890"
                                    value={form.no_hp}
                                    onChange={(value) => setForm({ ...form, no_hp: value })}
                                    required
                                />
                            </div>

                            <div className="sm:col-span-2 flex items-center gap-2.5 pt-3 pb-1">
                                <span className="grid size-6 place-items-center rounded-full bg-red-600 text-[11px] font-extrabold text-white">2</span>
                                <span className="text-xs font-extrabold uppercase tracking-wider text-zinc-900">Identitas & Profil Medis</span>
                                <div className="h-px bg-zinc-100 flex-1" />
                            </div>

                            <Field
                                label="Nomor Induk Kependudukan (NIK)"
                                inputMode="numeric"
                                maxLength={16}
                                pattern="\d{16}"
                                placeholder="16 digit angka NIK KTP"
                                value={form.nik}
                                onChange={(value) => setForm({ ...form, nik: value.replace(/\D/g, '').slice(0, 16) })}
                                required
                            />
                            <Field
                                label="Tanggal Lahir"
                                type="date"
                                max={today}
                                value={form.tanggal_lahir}
                                onChange={(value) => setForm({ ...form, tanggal_lahir: value })}
                                required
                            />

                            <Select
                                label="Jenis Kelamin"
                                value={form.jenis_kelamin}
                                onChange={(value) => setForm({ ...form, jenis_kelamin: value })}
                                options={[
                                    { value: 'L', label: 'Laki-laki' },
                                    { value: 'P', label: 'Perempuan' },
                                ]}
                            />
                            <Select
                                label="Golongan Darah & Rhesus"
                                value={form.golongan_darah_id}
                                onChange={(value) => setForm({ ...form, golongan_darah_id: value })}
                                options={bloodTypes.map((type) => ({ value: type.id, label: `${type.golongan}${type.rhesus}` }))}
                            />
                            <div className="sm:col-span-2">
                                <Field
                                    label="Berat Badan (kg)"
                                    type="number"
                                    min="30"
                                    max="300"
                                    step="0.1"
                                    placeholder="Minimal 45 kg direkomendasikan untuk donor"
                                    value={form.berat_badan}
                                    onChange={(value) => setForm({ ...form, berat_badan: value })}
                                    required
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <TextArea
                                    label="Alamat Lengkap (gunakan format Jalan/Kecamatan, Kota)"
                                    placeholder="Contoh: Tembalang, Semarang"
                                    value={form.alamat}
                                    onChange={(value) => setForm({ ...form, alamat: value })}
                                    required
                                />
                            </div>
                            <div className="sm:col-span-2">
                                <TextArea
                                    label="Riwayat Penyakit (Opsional)"
                                    placeholder="Tuliskan riwayat asma, diabetes, hipertensi, atau obat rutin jika ada (kosongkan jika tidak ada)"
                                    value={form.riwayat_penyakit}
                                    onChange={(value) => setForm({ ...form, riwayat_penyakit: value })}
                                />
                            </div>

                            <div className="sm:col-span-2 rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-3.5 flex items-center gap-3 text-xs text-emerald-950">
                                <ShieldCheck className="text-emerald-600 shrink-0" size={18} />
                                <span>NIK, nomor HP, email, dan riwayat kesehatan Anda dijaga kerahasiaannya dan hanya diakses petugas PMI berwenang.</span>
                            </div>

                            <div className="sm:col-span-2 mt-1">
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-6 font-bold text-white shadow-md shadow-red-600/20 hover:from-red-700 hover:to-rose-700 active:scale-[0.99] transition-all disabled:cursor-not-allowed disabled:opacity-75"
                                >
                                    {submitting && <Loader2 size={16} className="animate-spin" />}
                                    {submitting ? 'Memproses Registrasi...' : 'Daftar Sebagai Pendonor'}
                                </button>
                            </div>
                        </form>
                    </div>
                </section>
            </div>
        </main>
    );
}
