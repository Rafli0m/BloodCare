import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Loader2, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { BloodCareLogo, HeartbeatPattern, KikoMascot } from '../components/ui/Visuals';
import { Field } from '../components/ui/Base';
import { apiRequest } from '../lib/api';

export function LoginPage({ auth, loading, loadError }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [remember, setRemember] = useState(false);
    const [message, setMessage] = useState('');
    const [infoMessage, setInfoMessage] = useState('');
    const [forgotMode, setForgotMode] = useState(false);
    const [forgotEmail, setForgotEmail] = useState('');
    const [submitting, setSubmitting] = useState(false);

    function submitLogin(event) {
        event.preventDefault();
        setSubmitting(true);
        setMessage('');
        setInfoMessage('');

        apiRequest('/login', {
            method: 'POST',
            body: JSON.stringify({
                email: email.trim(),
                password,
                remember,
            }),
        })
            .then((payload) => {
                setPassword('');
                window.location.href = payload.user?.role_url ?? '/';
            })
            .catch((error) => {
                setPassword('');
                setMessage(error.message);
            })
            .finally(() => setSubmitting(false));
    }

    function submitForgotPassword(event) {
        event.preventDefault();
        setSubmitting(true);
        setMessage('');
        setInfoMessage('');

        apiRequest('/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email: forgotEmail.trim() }),
        })
            .then((payload) => {
                setInfoMessage(payload.message ?? 'Jika email terdaftar, tautan reset kata sandi telah dikirim.');
            })
            .catch((error) => setMessage(error.message))
            .finally(() => setSubmitting(false));
    }

    function handleLogout() {
        apiRequest('/logout', { method: 'POST' }).finally(() => {
            window.location.href = '/login';
        });
    }

    return (
        <main className="min-h-screen bg-auth-mesh flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
            <div className="animate-fade-up mx-auto max-w-5xl w-full bg-white rounded-3xl shadow-2xl shadow-zinc-900/10 overflow-hidden ring-1 ring-zinc-200/80 grid lg:grid-cols-[0.95fr_1.05fr]">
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
                                <p className="text-[11px] text-rose-100/90 uppercase font-bold tracking-widest">DarahSiaga Control Panel</p>
                            </div>
                        </div>

                        <div className="pt-3 space-y-2.5">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white ring-1 ring-white/20">
                                <Lock size={12} />
                                Area Autentikasi Aman
                            </span>
                            <h2 className="text-3xl font-extrabold tracking-tight leading-tight">Akses Ruang Kerja Anda</h2>
                            <p className="text-sm text-rose-100/90 leading-relaxed font-medium">
                                Masuk ke jaringan koordinasi DarahSiaga untuk memantau persediaan stok darah, merespons permintaan darurat, dan mengelola pendonor sukarela.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2 pt-1">
                            {[
                                'Monitoring stok & kantong darah FEFO real-time',
                                'Enkripsi sesi penuh & proteksi CSRF otomatis',
                                'Akses berbasis role PMI, Faskes, dan Pendonor',
                            ].map((item) => (
                                <div key={item} className="flex items-center gap-2 text-xs font-semibold text-rose-50/95">
                                    <CheckCircle2 size={14} className="text-rose-200 shrink-0" />
                                    <span>{item}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="relative my-6 flex flex-col items-center justify-center">
                        <div className="relative grid place-items-center rounded-full bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur-xs">
                            <KikoMascot size={175} />
                        </div>
                    </div>

                    <div className="relative pt-4 border-t border-white/15 flex flex-col sm:flex-row gap-3 items-center justify-between text-sm">
                        <a href="/?portal=1" className="inline-flex items-center gap-1.5 font-semibold text-rose-100 hover:text-white transition-colors">
                            ← Halaman Utama
                        </a>
                        <a
                            href="/register"
                            className="inline-flex items-center gap-1.5 bg-white text-red-700 font-bold px-4 py-2 rounded-xl shadow-md hover:bg-rose-50 transition-all"
                        >
                            Daftar Pendonor <ArrowRight size={14} />
                        </a>
                    </div>
                </section>

                <section className="p-8 sm:p-10 lg:p-12 flex flex-col justify-between text-left bg-white">
                    <div>
                        <div className="border-b border-zinc-100 pb-5">
                            <span className="text-[11px] font-extrabold uppercase tracking-widest text-red-600">
                                {forgotMode ? 'Pemulihan Akun' : 'Selamat Datang Kembali'}
                            </span>
                            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-950 mt-1">
                                {forgotMode ? 'Reset Kata Sandi' : 'Masuk ke Sistem'}
                            </h2>
                            <p className="text-sm text-zinc-500 mt-1.5">
                                {forgotMode
                                    ? 'Masukkan alamat email terdaftar untuk menerima tautan pengaturan ulang kata sandi.'
                                    : 'Gunakan email dan kata sandi akun BloodCare Anda untuk melanjutkan.'}
                            </p>
                        </div>

                        {message && (
                            <div role="alert" className="mt-5 rounded-xl bg-red-50 p-3.5 text-xs font-bold text-red-700 border border-red-200/80">
                                ⚠ {message}
                            </div>
                        )}
                        {infoMessage && (
                            <div role="status" className="mt-5 rounded-xl bg-emerald-50 p-3.5 text-xs font-bold text-emerald-700 border border-emerald-200/80">
                                ✔ {infoMessage}
                            </div>
                        )}
                        {loading && (
                            <div className="mt-5 rounded-xl bg-zinc-50 p-3 text-xs font-semibold text-zinc-600 border border-zinc-200/80 flex items-center gap-2">
                                <Loader2 size={14} className="animate-spin text-red-600" />
                                Memeriksa status sesi...
                            </div>
                        )}
                        {loadError && (
                            <div role="alert" className="mt-5 rounded-xl bg-red-50 p-3.5 text-xs font-bold text-red-700 border border-red-200/80">
                                {loadError}
                            </div>
                        )}
                        {auth.authenticated && (
                            <div className="mt-5 rounded-2xl bg-amber-50/90 p-4 text-xs font-semibold text-amber-950 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
                                <span>
                                    Saat ini Anda sudah masuk sebagai <strong>{auth.user?.name}</strong>.
                                </span>
                                <div className="flex items-center gap-2 shrink-0">
                                    {auth.user?.role_url && (
                                        <a
                                            href={auth.user.role_url}
                                            className="rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white hover:bg-amber-700 transition-colors"
                                        >
                                            Buka Dashboard
                                        </a>
                                    )}
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 font-bold text-amber-900 hover:bg-amber-100 transition-colors"
                                    >
                                        <LogOut size={12} /> Keluar
                                    </button>
                                </div>
                            </div>
                        )}

                        {forgotMode ? (
                            <form onSubmit={submitForgotPassword} className="mt-6 space-y-4">
                                <Field
                                    label="Alamat Email Terdaftar"
                                    type="email"
                                    autoComplete="email"
                                    placeholder="nama@domain.com"
                                    value={forgotEmail}
                                    onChange={setForgotEmail}
                                    required
                                />
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-6 font-bold text-white shadow-md shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all disabled:cursor-not-allowed disabled:opacity-75"
                                >
                                    {submitting && <Loader2 size={16} className="animate-spin" />}
                                    {submitting ? 'Mengirim Tautan...' : 'Kirim Tautan Reset Kata Sandi'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setForgotMode(false);
                                        setMessage('');
                                        setInfoMessage('');
                                    }}
                                    className="w-full text-xs font-bold text-zinc-600 hover:text-zinc-950 py-1.5"
                                >
                                    ← Kembali ke Form Login
                                </button>
                            </form>
                        ) : (
                            <form onSubmit={submitLogin} className="mt-6 space-y-4" autoComplete="on">
                                <Field
                                    label="Alamat Email"
                                    type="email"
                                    autoComplete="email"
                                    placeholder="nama@domain.com"
                                    value={email}
                                    onChange={setEmail}
                                    required
                                />
                                <Field
                                    label="Kata Sandi"
                                    type="password"
                                    autoComplete="current-password"
                                    placeholder="Masukkan kata sandi Anda"
                                    value={password}
                                    onChange={setPassword}
                                    required
                                />

                                <div className="flex items-center justify-between gap-2 pt-1">
                                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-600 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={remember}
                                            onChange={(e) => setRemember(e.target.checked)}
                                            className="size-4 rounded border-zinc-300 text-red-600 focus:ring-red-500"
                                        />
                                        Ingat sesi saya
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setForgotEmail(email);
                                            setForgotMode(true);
                                            setMessage('');
                                            setInfoMessage('');
                                        }}
                                        className="text-xs font-bold text-red-600 hover:text-red-700 hover:underline"
                                    >
                                        Lupa Kata Sandi?
                                    </button>
                                </div>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-6 font-bold text-white shadow-md shadow-red-600/20 hover:from-red-700 hover:to-rose-700 active:scale-[0.99] transition-all disabled:cursor-not-allowed disabled:opacity-75"
                                >
                                    {submitting && <Loader2 size={16} className="animate-spin" />}
                                    {submitting ? 'Memverifikasi Akun...' : 'Masuk ke Dashboard'}
                                </button>
                            </form>
                        )}
                    </div>

                    <div className="mt-8 rounded-2xl bg-gradient-to-br from-emerald-50/70 to-zinc-50 p-4 border border-emerald-200/60 flex items-start gap-3">
                        <div className="grid size-9 place-items-center rounded-xl bg-emerald-100/80 text-emerald-700 shrink-0">
                            <ShieldCheck size={18} />
                        </div>
                        <div className="text-xs text-zinc-600 leading-relaxed">
                            <p className="font-extrabold text-zinc-900">Keamanan Akses Terjamin</p>
                            <p className="mt-0.5">
                                Kata sandi tersimpan terenkripsi dengan hashing modern, sesi dienkripsi penuh, serta dilengkapi proteksi CSRF dan pembatasan percobaan login otomatis.
                            </p>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}
