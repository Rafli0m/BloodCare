import React, { useEffect, useState } from 'react';
import { AlertTriangle, ChevronRight, Inbox, KeyRound, ShieldCheck, X } from 'lucide-react';
import { apiRequest, getPasswordStrength } from '../../lib/api';

export function Badge({ className = '', children }) {
    return (
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize tracking-wide ring-1 ${className}`}>
            {children}
        </span>
    );
}

export function Metric({ icon: Icon, label, value, suffix, tone = 'red' }) {
    const styles = {
        red: {
            accent: 'from-rose-500 to-red-600',
            icon: 'bg-red-50 text-red-600 ring-red-200/70',
        },
        amber: {
            accent: 'from-amber-400 to-orange-500',
            icon: 'bg-amber-50 text-amber-600 ring-amber-200/70',
        },
        sky: {
            accent: 'from-sky-400 to-blue-600',
            icon: 'bg-sky-50 text-sky-600 ring-sky-200/70',
        },
        emerald: {
            accent: 'from-emerald-400 to-teal-600',
            icon: 'bg-emerald-50 text-emerald-600 ring-emerald-200/70',
        },
    };

    const current = styles[tone] ?? styles.red;

    return (
        <div className="group relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs hover:-translate-y-0.5 hover:shadow-md hover:border-zinc-300/80 transition-all duration-300">
            <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${current.accent}`} />
            <div className="flex items-start justify-between gap-3">
                <div className="text-left min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">{label}</div>
                    <div className="mt-2.5 flex items-baseline gap-1.5">
                        <span className="text-3xl font-extrabold text-zinc-950 tracking-tight tabular-nums">{value}</span>
                        {suffix && <span className="text-xs font-semibold text-zinc-500">{suffix}</span>}
                    </div>
                </div>
                <div className={`grid size-11 place-items-center rounded-xl ring-1 shrink-0 transition-transform duration-300 group-hover:scale-105 ${current.icon}`}>
                    <Icon size={20} />
                </div>
            </div>
        </div>
    );
}

export function Panel({ title, subtitle = '', icon: Icon, action = null, className = '', children }) {
    return (
        <section className={`rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 shadow-xs transition-shadow duration-300 hover:shadow-sm ${className}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4">
                <div className="flex items-center gap-3 min-w-0 text-left">
                    {Icon && (
                        <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-rose-50 to-red-50 text-red-600 ring-1 ring-red-100 shrink-0">
                            <Icon size={19} />
                        </div>
                    )}
                    <div className="min-w-0">
                        <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-zinc-950 truncate">{title}</h2>
                        {subtitle && <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">{subtitle}</p>}
                    </div>
                </div>
                {action && <div className="shrink-0">{action}</div>}
            </div>
            <div className="mt-5">{children}</div>
        </section>
    );
}

export function RoleStat({ label, value, icon: Icon, tone = 'zinc' }) {
    const styles = {
        zinc: {
            accent: 'from-zinc-500 to-zinc-700',
            icon: 'bg-zinc-100 text-zinc-700 ring-zinc-200/80',
        },
        red: {
            accent: 'from-rose-500 to-red-600',
            icon: 'bg-red-50 text-red-600 ring-red-200/70',
        },
        amber: {
            accent: 'from-amber-400 to-orange-500',
            icon: 'bg-amber-50 text-amber-600 ring-amber-200/70',
        },
        sky: {
            accent: 'from-sky-400 to-blue-600',
            icon: 'bg-sky-50 text-sky-600 ring-sky-200/70',
        },
        emerald: {
            accent: 'from-emerald-400 to-teal-600',
            icon: 'bg-emerald-50 text-emerald-600 ring-emerald-200/70',
        },
    };

    const current = styles[tone] ?? styles.zinc;

    return (
        <div className="group relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs hover:-translate-y-0.5 hover:shadow-md transition-all duration-300 flex items-center justify-between gap-4">
            <div className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${current.accent}`} />
            <div className="space-y-1 text-left min-w-0">
                <div className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider truncate">{label}</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-zinc-950 tracking-tight tabular-nums truncate">{value}</div>
            </div>
            {Icon && (
                <div className={`grid size-11 place-items-center rounded-xl ring-1 shrink-0 transition-transform duration-300 group-hover:scale-105 ${current.icon}`}>
                    <Icon size={20} />
                </div>
            )}
        </div>
    );
}

export function WorkspaceNav({ eyebrow, title, menus = [], activeId, onSelect }) {
    return (
        <>
            {/* Mobile & Tablet horizontal pill bar */}
            <div className="lg:hidden -mx-1 px-1 overflow-x-auto no-scrollbar">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-zinc-200/80 bg-white/95 p-2 shadow-xs">
                    {menus.map((item) => {
                        const isActive = activeId === item.id;
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => onSelect(item.id)}
                                className={`whitespace-nowrap inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                                    isActive
                                        ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-sm shadow-red-600/25'
                                        : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
                                }`}
                            >
                                <Icon size={14} />
                                <span>{item.label}</span>
                                {item.badge > 0 && (
                                    <span
                                        className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                                            isActive ? 'bg-white/25 text-white' : 'bg-red-100 text-red-700'
                                        }`}
                                    >
                                        {item.badge}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Desktop sticky sidebar */}
            <aside className="hidden lg:block bg-white rounded-2xl border border-zinc-200/80 p-4 shadow-xs space-y-2 lg:sticky lg:top-24">
                <div className="px-3 py-2.5 rounded-xl bg-gradient-to-br from-zinc-50 to-rose-50/40 border border-zinc-100 mb-3">
                    <span className="text-[10px] font-black uppercase tracking-widest text-red-600 block">{eyebrow}</span>
                    <h3 className="text-sm font-extrabold text-zinc-950 mt-0.5 truncate" title={title}>
                        {title}
                    </h3>
                </div>

                <nav className="space-y-1" aria-label="Menu Workspace">
                    {menus.map((item) => {
                        const isActive = activeId === item.id;
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                aria-current={isActive ? 'page' : undefined}
                                onClick={() => onSelect(item.id)}
                                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 ${
                                    isActive
                                        ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/20'
                                        : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950 border border-transparent'
                                }`}
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div
                                        className={`size-7 rounded-lg grid place-items-center shrink-0 border transition-colors ${
                                            isActive ? 'bg-white/15 border-white/25 text-white' : item.color
                                        }`}
                                    >
                                        <Icon size={14} />
                                    </div>
                                    <span className="truncate">{item.label}</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    {item.badge > 0 && (
                                        <span
                                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                                                isActive ? 'bg-white/25 text-white' : 'bg-red-100 text-red-700'
                                            }`}
                                        >
                                            {item.badge}
                                        </span>
                                    )}
                                    <ChevronRight size={14} className={isActive ? 'text-white/90' : 'text-zinc-400'} />
                                </div>
                            </button>
                        );
                    })}
                </nav>
            </aside>
        </>
    );
}

export function InfoRow({ label, value }) {
    return (
        <div className="flex justify-between gap-4 border-b border-zinc-100 pb-2 text-sm">
            <span className="text-zinc-500">{label}</span>
            <span className="font-semibold text-zinc-950">{value}</span>
        </div>
    );
}

export function SubmitButton({ label }) {
    return (
        <button
            type="submit"
            className="h-10 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all"
        >
            {label}
        </button>
    );
}

export function EmptyState({ message = 'Belum ada data tersedia.' }) {
    return (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-200 bg-zinc-50/70 px-4 py-7 text-center">
            <div className="grid size-10 place-items-center rounded-full bg-white text-zinc-400 ring-1 ring-zinc-200/80 shadow-xs">
                <Inbox size={18} />
            </div>
            <p className="text-sm font-medium text-zinc-500">{message}</p>
        </div>
    );
}

export function ListItems({ items }) {
    if (!items.length) {
        return <EmptyState />;
    }

    return (
        <div className="divide-y divide-zinc-100 text-left">
            {items.map((item, index) => (
                <div key={index} className="flex items-start justify-between gap-4 py-3">
                    <div className="min-w-0">
                        <div className="font-semibold text-zinc-950">{item.title}</div>
                        <div className="mt-0.5 text-sm text-zinc-500">{item.subtitle}</div>
                    </div>
                    <div className="shrink-0 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold text-zinc-600">{item.meta}</div>
                </div>
            ))}
        </div>
    );
}

export function Field({ label, value, onChange, type = 'text', ...props }) {
    return (
        <label className="block text-xs font-bold text-zinc-700 text-left tracking-wide">
            <span>{label}</span>
            <input
                type={type}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200/90 bg-zinc-50/50 px-3.5 text-sm font-medium text-zinc-950 placeholder:text-zinc-400 outline-none focus:bg-white focus:border-red-500 focus:ring-4 focus:ring-red-500/10 transition-all"
                {...props}
            />
        </label>
    );
}

export function Select({ label, value, onChange, options = [] }) {
    return (
        <label className="block text-xs font-bold text-zinc-700 text-left tracking-wide">
            <span>{label}</span>
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200/90 bg-zinc-50/50 px-3.5 text-sm font-medium text-zinc-950 outline-none focus:bg-white focus:border-red-500 focus:ring-4 focus:ring-red-500/10 transition-all"
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </label>
    );
}

export function TextArea({ label, value, onChange, ...props }) {
    return (
        <label className="block text-xs font-bold text-zinc-700 text-left tracking-wide">
            <span>{label}</span>
            <textarea
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="mt-1.5 min-h-20 w-full rounded-xl border border-zinc-200/90 bg-zinc-50/50 px-3.5 py-2.5 text-sm font-medium text-zinc-950 placeholder:text-zinc-400 outline-none focus:bg-white focus:border-red-500 focus:ring-4 focus:ring-red-500/10 transition-all"
                {...props}
            />
        </label>
    );
}

export function InlineInput({ label, value, onChange, type = 'text', placeholder = '', ...props }) {
    return (
        <input
            aria-label={label}
            type={type}
            value={value}
            placeholder={placeholder}
            onChange={(event) => onChange(event.target.value)}
            className="h-9 w-full min-w-0 rounded-lg border border-zinc-300 bg-white px-2.5 text-sm text-zinc-950 outline-none focus:border-red-500 focus:ring-3 focus:ring-red-500/15 transition-all"
            {...props}
        />
    );
}

export function InlineSelect({ label, value, onChange, options = [] }) {
    return (
        <select
            aria-label={label}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="h-9 w-full min-w-0 rounded-lg border border-zinc-300 bg-white px-2.5 text-sm text-zinc-950 outline-none focus:border-red-500 focus:ring-3 focus:ring-red-500/15 transition-all"
        >
            {options.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </select>
    );
}

export function InlineTextArea({ label, value, onChange }) {
    return (
        <textarea
            aria-label={label}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="min-h-20 w-full min-w-0 rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-sm text-zinc-950 outline-none focus:border-red-500 focus:ring-3 focus:ring-red-500/15 transition-all"
        />
    );
}

export function IconActionButton({ title, tone = 'zinc', onClick, disabled = false, children }) {
    const tones = {
        zinc: 'bg-zinc-100 text-zinc-700 ring-zinc-200/80 hover:bg-zinc-200',
        sky: 'bg-sky-50 text-sky-700 ring-sky-200/80 hover:bg-sky-100',
        emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80 hover:bg-emerald-100',
        red: 'bg-red-50 text-red-700 ring-red-200/80 hover:bg-red-100',
    };

    return (
        <button
            type="button"
            title={title}
            aria-label={title}
            disabled={disabled}
            onClick={onClick}
            className={`inline-grid size-8 place-items-center rounded-lg ring-1 ${tones[tone] ?? tones.zinc} transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed`}
        >
            {children}
        </button>
    );
}

export function ConfirmModal({ open, title = 'Konfirmasi Tindakan', message, confirmLabel = 'Ya, Lanjutkan', cancelLabel = 'Batal', tone = 'red', busy = false, onConfirm, onCancel }) {
    useEffect(() => {
        if (!open) return;
        function handleKeyDown(e) {
            if (e.key === 'Escape' && !busy) onCancel?.();
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [open, busy, onCancel]);

    if (!open) return null;

    const confirmTone =
        tone === 'amber'
            ? 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 shadow-amber-500/20'
            : 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 shadow-red-600/20';

    return (
        <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/55 backdrop-blur-sm p-4"
            onClick={() => !busy && onCancel?.()}
        >
            <div
                className="animate-modal-in w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-zinc-200/90 text-left space-y-5"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start gap-3.5">
                    <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600 ring-1 ring-red-100">
                        <AlertTriangle size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                        <h3 className="text-base font-extrabold text-zinc-950">{title}</h3>
                        <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">{message}</p>
                    </div>
                </div>
                <div className="flex items-center justify-end gap-2.5 border-t border-zinc-100 pt-4">
                    <button
                        type="button"
                        disabled={busy}
                        onClick={onCancel}
                        className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        disabled={busy}
                        onClick={onConfirm}
                        className={`rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm transition-all disabled:opacity-60 ${confirmTone}`}
                    >
                        {busy ? 'Memproses...' : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

export function ChangePasswordModal({ open, onClose, onSuccess }) {
    const [form, setForm] = useState({
        current_password: '',
        password: '',
        password_confirmation: '',
    });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!open) {
            setForm({ current_password: '', password: '', password_confirmation: '' });
            setError('');
            return;
        }
        function handleKeyDown(e) {
            if (e.key === 'Escape' && !submitting) onClose?.();
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [open, submitting, onClose]);

    if (!open) return null;

    const strength = getPasswordStrength(form.password);

    function handleSubmit(event) {
        event.preventDefault();
        setError('');

        if (form.password.length < 8) {
            setError('Kata sandi baru minimal harus terdiri dari 8 karakter.');
            return;
        }
        if (form.password !== form.password_confirmation) {
            setError('Konfirmasi kata sandi baru tidak cocok.');
            return;
        }

        setSubmitting(true);
        apiRequest('/api/account/password', {
            method: 'PATCH',
            body: JSON.stringify(form),
        })
            .then((res) => {
                setForm({ current_password: '', password: '', password_confirmation: '' });
                onSuccess?.(res.message ?? 'Kata sandi berhasil diperbarui.');
                onClose?.();
            })
            .catch((err) => setError(err.message))
            .finally(() => setSubmitting(false));
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/55 backdrop-blur-sm p-4"
            onClick={() => !submitting && onClose?.()}
        >
            <div
                className="animate-modal-in w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-zinc-200/90 text-left space-y-4"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between gap-3 border-b border-zinc-100 pb-3.5">
                    <div className="flex items-center gap-2.5">
                        <div className="grid size-9 place-items-center rounded-xl bg-red-50 text-red-600 ring-1 ring-red-100">
                            <KeyRound size={18} />
                        </div>
                        <div>
                            <h3 className="text-base font-extrabold text-zinc-950">Ubah Kata Sandi</h3>
                            <p className="text-[11px] text-zinc-500">Perbarui kata sandi akun Anda secara aman</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        aria-label="Tutup"
                        disabled={submitting}
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition-colors"
                    >
                        <X size={18} />
                    </button>
                </div>

                {error && (
                    <div role="alert" className="rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700 border border-red-200">
                        ⚠ {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <Field
                        label="Kata Sandi Saat Ini"
                        type="password"
                        autoComplete="current-password"
                        placeholder="Masukkan kata sandi saat ini"
                        value={form.current_password}
                        onChange={(v) => setForm({ ...form, current_password: v })}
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

                    <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/70 p-3 flex items-start gap-2 text-[11px] text-emerald-900">
                        <ShieldCheck size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                        <span>Mengubah kata sandi akan otomatis mengeluarkan sesi login di perangkat lain.</span>
                    </div>

                    <div className="flex items-center justify-end gap-2.5 border-t border-zinc-100 pt-4">
                        <button
                            type="button"
                            disabled={submitting}
                            onClick={onClose}
                            className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700 disabled:opacity-60"
                        >
                            {submitting ? 'Menyimpan...' : 'Simpan Kata Sandi'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
