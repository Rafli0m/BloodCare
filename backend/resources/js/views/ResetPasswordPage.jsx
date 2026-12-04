import React, { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { BloodCareLogo, KikoMascot } from '../components/ui/Visuals';
import { Field } from '../components/ui/Base';
import { apiRequest } from '../lib/api';

export function ResetPasswordPage({ token }) {
    const initialEmail = new URLSearchParams(window.location.search).get('email') ?? '';
    const [form, setForm] = useState({
        token: token ?? '',
        email: initialEmail,
        password: '',
        password_confirmation: '',
    });
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    function submitReset(event) {
        event.preventDefault();
        setError('');
        setMessage('');

        if (form.password !== form.password_confirmation) {
            setError('Konfirmasi password tidak cocok.');
            return;
        }

        setSubmitting(true);
        apiRequest('/reset-password', {
            method: 'POST',
            body: JSON.stringify(form),
        })
            .then((res) => {
                setMessage(res.message ?? 'Kata sandi berhasil diperbarui.');
                setForm((current) => ({ ...current, password: '', password_confirmation: '' }));
            })
            .catch((err) => setError(err.message))
            .finally(() => setSubmitting(false));
    }

    return (
        <main className="min-h-screen bg-stone-100 flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
            <div className="mx-auto max-w-4xl w-full bg-white rounded-3xl shadow-xl overflow-hidden border border-zinc-200/80 grid md:grid-cols-[0.9fr_1.1fr]">
                <section className="bg-gradient-to-br from-red-600 to-red-800 p-8 text-white flex flex-col justify-between">
                    <div className="space-y-4 text-left">
                        <div className="flex items-center gap-3">
                            <div className="bg-white/10 p-2 rounded-xl ring-1 ring-white/20">
                                <BloodCareLogo size={40} />
                            </div>
                            <div>
                                <h1 className="text-2xl font-black tracking-tight">BloodCare</h1>
                                <p className="text-xs text-red-100/80 uppercase font-bold tracking-widest">Keamanan Akun</p>
                            </div>
                        </div>
                        <h2 className="text-2xl font-extrabold pt-4">Atur Ulang Kata Sandi</h2>
                        <p className="text-sm text-red-100/90 leading-relaxed">
                            Masukkan kata sandi baru minimal 6 karakter untuk kembali mengakses akun BloodCare Anda.
                        </p>
                    </div>
                    <div className="my-6 flex justify-center">
                        <KikoMascot size={180} />
                    </div>
                    <a href="/login" className="text-sm font-semibold text-red-100 hover:text-white text-left">
                        ← Kembali ke Halaman Login
                    </a>
                </section>

                <section className="p-8 lg:p-10 text-left flex flex-col justify-center">
                    <div className="flex items-center gap-2 border-b border-zinc-200 pb-4">
                        <KeyRound className="text-red-600" size={22} />
                        <h2 className="text-2xl font-extrabold text-zinc-950">Password Baru</h2>
                    </div>

                    {error && (
                        <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700 border border-red-200">
                            ⚠ {error}
                        </div>
                    )}
                    {message && (
                        <div className="mt-4 rounded-xl bg-emerald-50 p-3.5 text-xs font-bold text-emerald-800 border border-emerald-200 space-y-2">
                            <div>✔ {message}</div>
                            <a href="/login" className="inline-block underline font-extrabold text-emerald-900">
                                Lanjut ke Login →
                            </a>
                        </div>
                    )}

                    <form onSubmit={submitReset} className="mt-6 space-y-4">
                        <Field
                            label="Alamat Email"
                            type="email"
                            value={form.email}
                            onChange={(v) => setForm({ ...form, email: v })}
                            required
                        />
                        <Field
                            label="Kata Sandi Baru"
                            type="password"
                            minLength={6}
                            placeholder="Minimal 6 karakter"
                            value={form.password}
                            onChange={(v) => setForm({ ...form, password: v })}
                            required
                        />
                        <Field
                            label="Konfirmasi Kata Sandi Baru"
                            type="password"
                            minLength={6}
                            placeholder="Ulangi kata sandi baru"
                            value={form.password_confirmation}
                            onChange={(v) => setForm({ ...form, password_confirmation: v })}
                            required
                        />

                        <button
                            disabled={submitting}
                            className="w-full inline-flex h-12 items-center justify-center rounded-xl bg-red-600 px-6 font-bold text-white shadow-md hover:bg-red-700 transition-all disabled:opacity-70"
                        >
                            {submitting ? 'Menyimpan Password...' : 'Simpan Password Baru'}
                        </button>
                    </form>
                </section>
            </div>
        </main>
    );
}
