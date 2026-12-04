import React, { useState } from 'react';
import { Droplets, ShieldCheck, Users, Warehouse } from 'lucide-react';
import { BloodCareLogo, KikoMascot } from '../components/ui/Visuals';
import { Field } from '../components/ui/Base';
import { apiRequest, isLocalDemoEnv } from '../lib/api';

export function LoginPage({ auth, loading, loadError }) {
    const [email, setEmail] = useState(isLocalDemoEnv ? 'superadmin@bloodcare.test' : '');
    const [password, setPassword] = useState(isLocalDemoEnv ? 'password' : '');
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
            body: JSON.stringify({ email, password }),
        })
            .then((payload) => {
                window.location.href = payload.user?.role_url ?? '/';
            })
            .catch((error) => setMessage(error.message))
            .finally(() => setSubmitting(false));
    }

    function submitForgotPassword(event) {
        event.preventDefault();
        setSubmitting(true);
        setMessage('');
        setInfoMessage('');

        apiRequest('/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email: forgotEmail }),
        })
            .then((payload) => {
                setInfoMessage(payload.message ?? 'Tautan reset password telah dikirim.');
            })
            .catch((error) => setMessage(error.message))
            .finally(() => setSubmitting(false));
    }

    const demoAccounts = [
        { name: 'super_admin', label: 'Super Admin', account: 'superadmin@bloodcare.test', icon: ShieldCheck },
        { name: 'admin_pmi', label: 'Admin PMI', account: 'admin.pmi@bloodcare.test', icon: Droplets },
        { name: 'admin_faskes', label: 'Admin RSUD', account: 'admin.rs@bloodcare.test', icon: Warehouse },
        { name: 'pendonor', label: 'Pendonor', account: 'andi@bloodcare.test', icon: Users },
    ];

    return (
        <main className="min-h-screen bg-stone-100 flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
            <div className="mx-auto max-w-5xl w-full bg-white rounded-3xl shadow-xl overflow-hidden border border-zinc-200/80 grid lg:grid-cols-[0.95fr_1.05fr]">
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
                                <p className="text-xs text-red-100/80 uppercase font-bold tracking-widest">DarahSiaga Control Panel</p>
                            </div>
                        </div>
                        <div className="pt-6 space-y-2">
                            <span className="inline-flex rounded-full bg-red-500/40 px-3 py-1 text-xs font-bold uppercase tracking-wider text-red-50 ring-1 ring-white/10">
                                Area Otentikasi
                            </span>
                            <h2 className="text-3xl font-extrabold tracking-tight leading-tight">Akses Halaman Kerja Anda</h2>
                            <p className="text-sm text-red-100/90 leading-relaxed font-medium">
                                Masuk ke sistem koordinasi DarahSiaga untuk mengelola persediaan stok darah, permintaan darurat, notifikasi donor, dan log aktivitas penting.
                            </p>
                        </div>
                    </div>

                    <div className="relative my-6 flex flex-col items-center justify-center">
                        <KikoMascot size={220} />
                        <div className="mt-4 bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/20 text-center">
                            <p className="text-xs font-bold text-red-100">"Aku siap menemanimu bekerja hari ini!"</p>
                        </div>
                    </div>

                    <div className="relative pt-4 border-t border-white/15 flex flex-col sm:flex-row gap-3 items-center justify-between text-sm">
                        <a href="/?portal=1" className="inline-flex items-center gap-1.5 font-semibold text-red-100 hover:text-white transition-colors">
                            ← Halaman Utama
                        </a>
                        <a href="/register" className="inline-flex items-center gap-1.5 bg-white text-red-700 font-bold px-4 py-2 rounded-xl shadow-md hover:bg-red-50 transition-all">
                            Daftar Pendonor Baru
                        </a>
                    </div>
                </section>

                <section className="p-8 lg:p-10 flex flex-col justify-between text-left">
                    <div>
                        <div className="border-b border-zinc-200 pb-4">
                            <h2 className="text-2xl font-extrabold text-zinc-950">Masuk ke Sistem</h2>
                            <p className="text-sm text-zinc-500 mt-1">Masukkan email dan kata sandi akun BloodCare Anda.</p>
                        </div>

                        {message && (
                            <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700 border border-red-200">
                                ⚠ {message}
                            </div>
                        )}
                        {infoMessage && (
                            <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-700 border border-emerald-200">
                                ✔ {infoMessage}
                            </div>
                        )}
                        {loading && (
                            <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700 border border-emerald-100">
                                Menyiapkan sistem...
                            </div>
                        )}
                        {loadError && (
                            <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700 border border-red-100">
                                {loadError}
                            </div>
                        )}
                        {auth.authenticated && (
                            <div className="mt-4 rounded-xl bg-amber-50 p-3.5 text-xs font-bold text-amber-800 border border-amber-200 flex items-center justify-between gap-2">
                                <span>
                                    Saat ini Anda login sebagai <strong>{auth.user?.name}</strong>.
                                </span>
                                {auth.user?.role_url && (
                                    <a href={auth.user.role_url} className="shrink-0 underline">
                                        Buka Dashboard
                                    </a>
                                )}
                            </div>
                        )}

                        {forgotMode ? (
                            <form onSubmit={submitForgotPassword} className="mt-6 space-y-4">
                                <Field
                                    label="Email Akun untuk Reset Password"
                                    type="email"
                                    placeholder="contoh@bloodcare.test"
                                    value={forgotEmail}
                                    onChange={setForgotEmail}
                                    required
                                />
                                <button
                                    disabled={submitting}
                                    className="w-full inline-flex h-12 items-center justify-center rounded-xl bg-red-600 px-6 font-bold text-white shadow-md hover:bg-red-700 transition-all disabled:opacity-75"
                                >
                                    {submitting ? 'Mengirim Tautan...' : 'Kirim Tautan Reset Password'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setForgotMode(false);
                                        setMessage('');
                                        setInfoMessage('');
                                    }}
                                    className="w-full text-xs font-bold text-zinc-600 hover:text-zinc-900"
                                >
                                    ← Kembali ke Form Login
                                </button>
                            </form>
                        ) : (
                            <form onSubmit={submitLogin} className="mt-6 space-y-4">
                                <Field label="Alamat Email" type="email" placeholder="contoh@bloodcare.test" value={email} onChange={setEmail} required />
                                <Field label="Kata Sandi (Password)" type="password" placeholder="Masukkan password Anda" value={password} onChange={setPassword} required />

                                <div className="flex justify-end">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setForgotEmail(email);
                                            setForgotMode(true);
                                            setMessage('');
                                            setInfoMessage('');
                                        }}
                                        className="text-xs font-bold text-red-600 hover:text-red-700"
                                    >
                                        Lupa Password?
                                    </button>
                                </div>

                                <button
                                    disabled={submitting}
                                    className="w-full inline-flex h-12 items-center justify-center rounded-xl bg-red-600 px-6 font-bold text-white shadow-md hover:bg-red-700 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:cursor-not-allowed disabled:opacity-75"
                                >
                                    {submitting ? 'Memverifikasi Akun...' : 'Login ke Dashboard'}
                                </button>
                            </form>
                        )}

                        {isLocalDemoEnv && (
                            <div className="mt-8 pt-6 border-t border-zinc-200">
                                <div className="flex items-center justify-between gap-3 mb-4">
                                    <div>
                                        <h3 className="text-sm font-extrabold text-zinc-950">Akses Cepat Pengujian Lokal</h3>
                                        <p className="text-xs text-zinc-500 mt-0.5">Hanya tampil di mode pengembangan lokal. Password default: password.</p>
                                    </div>
                                    <ShieldCheck className="text-teal-600 shrink-0" size={24} />
                                </div>

                                <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
                                    {demoAccounts.map((role) => {
                                        const IconComponent = role.icon;
                                        const isSelected = email === role.account;

                                        return (
                                            <button
                                                key={role.name}
                                                type="button"
                                                onClick={() => {
                                                    setEmail(role.account);
                                                    setPassword('password');
                                                }}
                                                className={`rounded-xl border p-3 text-center flex flex-col items-center gap-1.5 transition-all duration-300 hover:scale-105 active:scale-95 ${
                                                    isSelected
                                                        ? 'border-red-500 bg-red-50/50 shadow-md ring-2 ring-red-200'
                                                        : 'border-zinc-200 bg-white hover:bg-zinc-50 hover:border-zinc-300'
                                                }`}
                                            >
                                                <div
                                                    className={`size-8 rounded-lg grid place-items-center ${
                                                        isSelected ? 'bg-red-600 text-white' : 'bg-red-50 text-red-600 border border-red-100'
                                                    }`}
                                                >
                                                    <IconComponent size={18} />
                                                </div>
                                                <div>
                                                    <div className="font-extrabold text-zinc-900 text-[11px] truncate leading-tight">{role.label}</div>
                                                    <div className="text-[9px] text-zinc-500 mt-0.5 truncate max-w-[80px]" title={role.account}>
                                                        {role.account.split('@')[0]}
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </main>
    );
}
