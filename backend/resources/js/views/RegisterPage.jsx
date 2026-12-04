import React, { useEffect, useState } from 'react';
import { Field, Select, TextArea } from '../components/ui/Base';
import { BloodCareLogo, KikoMascot } from '../components/ui/Visuals';
import { apiRequest } from '../lib/api';

export function RegisterPage({ loading, loadError, references }) {
    const bloodTypes = references.golongan_darah ?? [];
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

    function submitRegister(event) {
        event.preventDefault();
        setMessage('');

        if (form.password !== form.password_confirmation) {
            setMessage('Konfirmasi password tidak cocok.');
            return;
        }

        setSubmitting(true);

        apiRequest('/register', {
            method: 'POST',
            body: JSON.stringify({
                name: form.name,
                email: form.email,
                password: form.password,
                no_hp: form.no_hp,
                nik: form.nik,
                alamat: form.alamat,
                tanggal_lahir: form.tanggal_lahir,
                jenis_kelamin: form.jenis_kelamin,
                golongan_darah_id: Number(form.golongan_darah_id),
                berat_badan: Number(form.berat_badan),
                riwayat_penyakit: form.riwayat_penyakit || null,
            }),
        })
            .then((payload) => {
                window.location.href = payload.user?.role_url ?? '/roles/pendonor';
            })
            .catch((error) => setMessage(error.message))
            .finally(() => setSubmitting(false));
    }

    return (
        <main className="min-h-screen bg-stone-100 flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
            <div className="mx-auto max-w-6xl w-full bg-white rounded-3xl shadow-xl overflow-hidden border border-zinc-200/80 grid lg:grid-cols-[0.9fr_1.1fr]">
                <section className="bg-gradient-to-br from-red-600 to-red-800 p-8 text-white flex flex-col justify-between relative overflow-hidden">
                    <div className="absolute -left-20 -top-20 size-80 rounded-full bg-white opacity-5" />
                    <div className="absolute -right-20 -bottom-20 size-80 rounded-full bg-black opacity-10" />

                    <div className="relative space-y-4 text-left">
                        <div className="flex items-center gap-3">
                            <div className="bg-white/10 backdrop-blur-md p-2 rounded-xl ring-1 ring-white/20">
                                <BloodCareLogo size={42} />
                            </div>
                            <div>
                                <h1 className="text-2xl font-black tracking-tight">BloodCare</h1>
                                <p className="text-xs text-red-100/80 uppercase font-bold tracking-widest">DarahSiaga Pendonor</p>
                            </div>
                        </div>
                        <div className="pt-6 space-y-2">
                            <span className="inline-flex rounded-full bg-red-500/40 px-3 py-1 text-xs font-bold uppercase tracking-wider text-red-50 ring-1 ring-white/10">
                                Registrasi Online
                            </span>
                            <h2 className="text-3xl font-extrabold tracking-tight leading-tight">Mulai Langkah Kebaikanmu Hari Ini</h2>
                            <p className="text-sm text-red-100/90 leading-relaxed font-medium">
                                Daftarkan dirimu sebagai pendonor aktif dan jadilah pahlawan bagi mereka yang membutuhkan. Kiko akan menemanimu di setiap langkah!
                            </p>
                        </div>
                    </div>

                    <div className="relative my-8 flex flex-col items-center justify-center">
                        <KikoMascot size={230} />
                        <div className="mt-4 bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20 text-center">
                            <p className="text-xs font-bold text-red-100">"Pendaftaranmu adalah berkah bagi kehidupan orang lain!"</p>
                        </div>
                    </div>

                    <div className="relative pt-4 border-t border-white/15 flex flex-col sm:flex-row gap-3 items-center justify-between text-sm">
                        <a href="/?portal=1" className="inline-flex items-center gap-1.5 font-semibold text-red-100 hover:text-white transition-colors">
                            ← Kembali ke Beranda
                        </a>
                        <a href="/login" className="inline-flex items-center gap-1.5 bg-white text-red-700 font-bold px-4 py-2 rounded-xl shadow-md hover:bg-red-50 transition-all">
                            Sudah Punya Akun? Login
                        </a>
                    </div>
                </section>

                <section className="p-8 lg:p-10 flex flex-col justify-between text-left">
                    <div>
                        <div className="border-b border-zinc-200 pb-4">
                            <h2 className="text-2xl font-extrabold text-zinc-950">Buat Akun Pendonor Baru</h2>
                            <p className="text-sm text-zinc-500 mt-1">Lengkapi informasi profil medis dan identitas Anda di bawah ini.</p>
                        </div>

                        {message && (
                            <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700 border border-red-200">
                                ⚠ {message}
                            </div>
                        )}
                        {loading && (
                            <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700 border border-emerald-100">
                                Menyiapkan formulir...
                            </div>
                        )}
                        {loadError && (
                            <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700 border border-red-100">
                                {loadError}
                            </div>
                        )}

                        <form onSubmit={submitRegister} className="mt-6 grid gap-4 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                                <span className="text-[11px] font-bold uppercase tracking-widest text-red-600 block mb-1">Informasi Akun</span>
                                <div className="h-px bg-zinc-100 w-full mb-3" />
                            </div>

                            <Field label="Nama Lengkap" placeholder="Masukkan nama lengkap Anda" value={form.name} onChange={(value) => setForm({ ...form, name: value })} required />
                            <Field label="Email Aktif" type="email" placeholder="contoh@domain.com" value={form.email} onChange={(value) => setForm({ ...form, email: value })} required />
                            <Field
                                label="Password"
                                type="password"
                                minLength={6}
                                placeholder="Minimal 6 karakter"
                                value={form.password}
                                onChange={(value) => setForm({ ...form, password: value })}
                                required
                            />
                            <Field
                                label="Konfirmasi Password"
                                type="password"
                                minLength={6}
                                placeholder="Ulangi password Anda"
                                value={form.password_confirmation}
                                onChange={(value) => setForm({ ...form, password_confirmation: value })}
                                required
                            />
                            <Field label="Nomor Handphone" placeholder="Contoh: 08123456789" value={form.no_hp} onChange={(value) => setForm({ ...form, no_hp: value })} required />

                            <div className="sm:col-span-2 mt-4">
                                <span className="text-[11px] font-bold uppercase tracking-widest text-red-600 block mb-1">Informasi Medis & Identitas</span>
                                <div className="h-px bg-zinc-100 w-full mb-3" />
                            </div>

                            <Field label="Nomor Induk Kependudukan (NIK)" placeholder="16 digit angka NIK KTP" value={form.nik} onChange={(value) => setForm({ ...form, nik: value })} required />
                            <Field label="Tanggal Lahir" type="date" value={form.tanggal_lahir} onChange={(value) => setForm({ ...form, tanggal_lahir: value })} required />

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
                            <Field
                                label="Berat Badan (kg)"
                                type="number"
                                min="30"
                                step="0.1"
                                placeholder="Min. 45 kg untuk donor"
                                value={form.berat_badan}
                                onChange={(value) => setForm({ ...form, berat_badan: value })}
                                required
                            />

                            <div className="sm:col-span-2 mt-2">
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
                                    placeholder="Tuliskan riwayat asma, diabetes, hipertensi, atau riwayat obat jika ada (kosongkan jika tidak ada)"
                                    value={form.riwayat_penyakit}
                                    onChange={(value) => setForm({ ...form, riwayat_penyakit: value })}
                                />
                            </div>

                            <div className="sm:col-span-2 mt-4">
                                <button
                                    disabled={submitting}
                                    className="w-full inline-flex h-12 items-center justify-center rounded-xl bg-red-600 px-6 font-bold text-white shadow-md hover:bg-red-700 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:cursor-not-allowed disabled:opacity-75"
                                >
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
