import React, { useState } from 'react';
import { KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { BloodCareLogo, HeartbeatPattern, KikoMascot } from '../components/ui/Visuals';
import { Field } from '../components/ui/Base';
import { apiRequest, getPasswordStrength } from '../lib/api';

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

    const strength = getPasswordStrength(form.password);

    function submitReset(event) {
        event.preventDefault();
        setError('');
        setMessage('');

        if (form.password.length < 8) {
            setError('Kata sandi baru minimal harus terdiri dari 8 karakter.');
            return;
        }

        if (form.password !== form.password_confirmation) {
            setError('Konfirmasi kata sandi tidak cocok.');
            return;
        }

        setSubmitting(true);
        apiRequest('/reset-password', {
            method: 'POST',
            body: JSON.stringify({
                ...form,
                email: form.email.trim(),
            }),
        })
            .then((res) => {
                setMessage(res.message ?? 'Kata sandi berhasil diperbarui.');
                setForm((current) => ({ ...current, password: '', password_confirmation: '' }));
            })
            .catch((err) => setError(err.message))
            .finally(() => setSubmitting(false));
    }

    return (
        <main className="min-h-screen bg-auth-mesh flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
            <div className="animate-fade-up mx-auto max-w-4xl w-full bg-white rounded-3xl shadow-2xl shadow-zinc-900/10 overflow-hidden ring-1 ring-zinc-200/80 grid md:grid-cols-[0.9fr_1.1fr]">
                <section className="bg-gradient-to-br from-red-700 via-red-600 to-rose-700 p-8 text-white flex flex-col justify-between relative overflow-hidden">
                    <div className="absolute -left-20 -top-20 size-72 rounded-full bg-white/10 blur-2xl" />
                    <HeartbeatPattern className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 w-full text-white/10" />

                    <div className="relative space-y-4 text-left">
                        <div className="flex items-center gap-3">
                            <div className="bg-white/15 p-2 rounded-2xl ring-1 ring-white/25 shadow-lg">
                                <BloodCareLogo size={38} />
                            </div>
                            <div>
                                <h1 className="text-2xl font-black tracking-tight">BloodCare</h1>
                                <p className="text-[11px] text-rose-100/90 uppercase font-bold tracking-widest">Keamanan Akun</p>
                            </div>
                        </div>
                        <h2 className="text-2xl font-extrabold pt-4">Atur Ulang Kata Sandi</h2>
                        <p className="text-sm text-rose-100/90 leading-relaxed">
                            Gunakan kata sandi baru minimal 8 karakter dengan kombinasi huruf dan angka. Semua sesi perangkat lain akan otomatis dikeluarkan.
                        </p>
                    </div>
                    <div className="relative my-6 flex justify-center">
                        <div className="rounded-full bg-white/10 p-3 ring-1 ring-white/20">
                            <KikoMascot size={160} />
                        </div>
                    </div>
                    <a href="/login" className="relative text-sm font-semibold text-rose-100 hover:text-white text-left">
                        ← Kembali ke Halaman Login
                    </a>
                </section>

                <section className="p-8 sm:p-10 text-left flex flex-col justify-center bg-white">
                    <div className="flex items-center gap-3 border-b border-zinc-100 pb-4">
                        <div className="grid size-10 place-items-center rounded-xl bg-red-50 text-red-600 ring-1 ring-red-100">
                            <KeyRound size={20} />
                        </div>
                        <div>
                            <h2 className="text-2xl font-extrabold text-zinc-950">Kata Sandi Baru</h2>
                            <p className="text-xs text-zinc-500">Buat kata sandi yang kuat dan mudah Anda ingat</p>
                        </div>
                    </div>

                    {error && (
                        <div role="alert" className="mt-4 rounded-xl bg-red-50 p-3.5 text-xs font-bold text-red-700 border border-red-200">
                            ⚠ {error}
                        </div>
                    )}
                    {message && (
                        <div role="status" className="mt-4 rounded-xl bg-emerald-50 p-4 text-xs font-bold text-emerald-800 border border-emerald-200 space-y-2">
                            <div>✔ {message}</div>
                            <a href="/login" className="inline-block underline font-extrabold text-emerald-950">
                                Lanjut ke Halaman Login →
                            </a>
                        </div>
                    )}

                    <form onSubmit={submitReset} className="mt-6 space-y-4">
                        <Field
                            label="Alamat Email"
                            type="email"
                            autoComplete="email"
                            value={form.email}
                            onChange={(v) => setForm({ ...form, email: v })}
                            required
                        />
                        <div>
                            <Field
                                label="Kata Sandi Baru"
                                type="password"
                                autoComplete="new-password"
                                minLength={8}
                                maxLength={128}
                                placeholder="Minimal 8 karakter"
                                value={form.password}
                                onChange={(v) => setForm({ ...form, password: v })}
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
                            label="Konfirmasi Kata Sandi Baru"
                            type="password"
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={128}
                            placeholder="Ulangi kata sandi baru"
                            value={form.password_confirmation}
                            onChange={(v) => setForm({ ...form, password_confirmation: v })}
                            required
                        />

                        <div className="rounded-xl bg-zinc-50 border border-zinc-200/80 p-3 flex items-center gap-2 text-[11px] text-zinc-600">
                            <ShieldCheck size={15} className="text-emerald-600 shrink-0" />
                            <span>Demi keamanan, seluruh sesi aktif lama akan langsung dicabut.</span>
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-6 font-bold text-white shadow-md shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all disabled:opacity-70"
                        >
                            {submitting && <Loader2 size={16} className="animate-spin" />}
                            {submitting ? 'Menyimpan Kata Sandi...' : 'Simpan Kata Sandi Baru'}
                        </button>
                    </form>
                </section>
            </div>
        </main>
    );
}
