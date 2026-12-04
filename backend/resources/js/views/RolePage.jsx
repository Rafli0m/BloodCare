import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, KeyRound, Loader2, LogOut, MailCheck, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { BloodCareLogo } from '../components/ui/Visuals';
import { ChangePasswordModal } from '../components/ui/Base';
import { apiRequest } from '../lib/api';
import { SuperAdminWorkspace } from './SuperAdminWorkspace';
import { AdminPmiWorkspace } from './AdminPmiWorkspace';
import { AdminFaskesWorkspace } from './AdminFaskesWorkspace';
import { PendonorWorkspace } from './PendonorWorkspace';

function RoleWorkspace({ roleName, ...props }) {
    if (roleName === 'super_admin') return <SuperAdminWorkspace {...props} />;
    if (roleName === 'admin_pmi') return <AdminPmiWorkspace {...props} />;
    if (roleName === 'admin_faskes') return <AdminFaskesWorkspace {...props} />;
    if (roleName === 'pendonor') return <PendonorWorkspace {...props} />;
    return null;
}

function getInitials(name = '') {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'BC';
    return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('');
}

export function RolePage({ auth, references, rolePage }) {
    const [roleData, setRoleData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [passwordModalOpen, setPasswordModalOpen] = useState(false);
    const [notice, setNotice] = useState(() =>
        new URLSearchParams(window.location.search).get('verified') === '1'
            ? { type: 'success', text: 'Email akun Anda berhasil diverifikasi.' }
            : null,
    );
    const [resendingVerification, setResendingVerification] = useState(false);
    const queryRef = useRef({});
    const [queryState, setQueryState] = useState({});

    function setMessage(value) {
        if (!value) {
            setNotice(null);
            return;
        }
        if (typeof value === 'string') {
            setNotice({ type: 'success', text: value });
            return;
        }
        setNotice(value);
    }

    function refreshRoleData(overrides = null) {
        let nextQuery = queryRef.current;
        if (overrides) {
            nextQuery = { ...queryRef.current, ...overrides };
            queryRef.current = nextQuery;
            setQueryState(nextQuery);
        }

        const params = new URLSearchParams();
        Object.entries(nextQuery).forEach(([key, val]) => {
            if (val !== '' && val !== null && val !== undefined) {
                params.set(key, String(val));
            }
        });
        const qs = params.toString();

        setError('');
        apiRequest(`/api/role-dashboard${qs ? `?${qs}` : ''}`)
            .then((payload) => {
                setRoleData(payload);
                setError('');
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }

    useEffect(() => {
        setLoading(true);
        queryRef.current = {};
        setQueryState({});
        refreshRoleData({});
    }, [rolePage.name]);

    function resendVerification() {
        setResendingVerification(true);
        apiRequest('/email/verification-notification', { method: 'POST' })
            .then((res) => setMessage({ type: 'success', text: res.message ?? 'Tautan verifikasi email telah dikirim.' }))
            .catch((err) => setMessage({ type: 'error', text: err.message }))
            .finally(() => setResendingVerification(false));
    }

    function logout() {
        apiRequest('/logout', { method: 'POST' }).finally(() => {
            window.location.href = '/';
        });
    }

    if (loading) {
        return (
            <main className="min-h-screen bg-auth-mesh flex items-center justify-center p-6">
                <div className="rounded-3xl bg-white p-8 shadow-xl ring-1 ring-zinc-200/80 text-center space-y-4 max-w-xs w-full">
                    <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-rose-50 ring-1 ring-red-100">
                        <BloodCareLogo size={36} />
                    </div>
                    <Loader2 className="animate-spin text-red-600 mx-auto" size={28} />
                    <div>
                        <p className="text-sm font-extrabold text-zinc-900">Menyiapkan Ruang Kerja</p>
                        <p className="text-xs text-zinc-500 mt-0.5">{rolePage.label} BloodCare...</p>
                    </div>
                </div>
            </main>
        );
    }

    const emailVerified = roleData?.user?.email_verified ?? true;
    const displayName = roleData?.user?.name ?? auth.user?.name ?? 'Pengguna';

    return (
        <main className="min-h-screen flex flex-col">
            <header className="border-b border-zinc-200/70 bg-white/85 backdrop-blur-xl sticky top-0 z-30 shadow-xs">
                <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
                    <div className="flex items-center gap-3">
                        <div className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-rose-50 to-red-100/70 ring-1 ring-red-200/60 shadow-xs shrink-0">
                            <BloodCareLogo size={32} />
                        </div>
                        <div className="text-left">
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-lg sm:text-xl font-black tracking-tight text-zinc-950">{rolePage.label}</h1>
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700 ring-1 ring-emerald-200/80">
                                    <ShieldCheck size={11} /> Sesi Aman
                                </span>
                            </div>
                            <p className="text-[11px] text-zinc-500 font-bold uppercase tracking-widest">Workspace BloodCare</p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm sm:self-end lg:self-auto">
                        <div className="flex items-center gap-2 rounded-xl bg-zinc-50 border border-zinc-200/80 pl-1.5 pr-3 py-1 mr-1">
                            <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-red-600 to-rose-600 text-[11px] font-black text-white shadow-xs">
                                {getInitials(displayName)}
                            </span>
                            <span className="font-bold text-zinc-900 max-w-36 truncate" title={displayName}>
                                {displayName}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setPasswordModalOpen(true)}
                            className="inline-flex items-center gap-1.5 bg-white border border-zinc-200 text-zinc-700 px-3 py-2 rounded-xl font-bold hover:border-red-200 hover:bg-rose-50/40 hover:text-red-700 transition-all"
                        >
                            <KeyRound size={14} className="text-red-600" /> Ubah Sandi
                        </button>
                        <a
                            href="/?portal=1"
                            className="inline-flex items-center gap-1.5 bg-white border border-zinc-200 text-zinc-700 px-3 py-2 rounded-xl font-bold hover:bg-zinc-50 transition-colors"
                        >
                            <ArrowLeft size={14} /> Portal Publik
                        </a>
                        <button
                            type="button"
                            onClick={logout}
                            className="inline-flex items-center gap-1.5 bg-gradient-to-r from-red-600 to-rose-600 text-white px-3.5 py-2 rounded-xl font-bold shadow-xs shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all"
                        >
                            <LogOut size={14} /> Keluar
                        </button>
                    </div>
                </div>
            </header>

            <div className="mx-auto max-w-7xl w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
                {!emailVerified && (
                    <div className="animate-fade-up mb-6 rounded-2xl bg-amber-50 p-4 text-sm font-semibold text-amber-950 border border-amber-200/90 flex flex-wrap items-center justify-between gap-3 text-left shadow-xs">
                        <div className="flex items-center gap-2.5">
                            <MailCheck size={18} className="text-amber-700 shrink-0" />
                            <span>Email akun Anda belum terverifikasi. Silakan periksa kotak masuk email Anda atau kirim ulang tautan verifikasi.</span>
                        </div>
                        <button
                            type="button"
                            disabled={resendingVerification}
                            onClick={resendVerification}
                            className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-70 shadow-xs"
                        >
                            {resendingVerification ? 'Mengirim...' : 'Kirim Ulang Verifikasi'}
                        </button>
                    </div>
                )}

                {error && (
                    <div
                        role="alert"
                        className="animate-fade-up mb-6 rounded-2xl bg-red-50 p-4 text-sm font-bold text-red-700 border border-red-200 flex flex-wrap items-center justify-between gap-3 text-left shadow-xs"
                    >
                        <span>⚠ Error Memuat Data: {error}</span>
                        <button
                            type="button"
                            onClick={() => refreshRoleData()}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                        >
                            <RefreshCw size={13} /> Muat Ulang
                        </button>
                    </div>
                )}

                {notice?.text && (
                    <div
                        role={notice.type === 'error' ? 'alert' : 'status'}
                        className={`animate-fade-up mb-6 rounded-2xl p-4 text-sm font-bold border flex items-center justify-between gap-3 text-left shadow-xs ${
                            notice.type === 'error'
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        }`}
                    >
                        <span>
                            {notice.type === 'error' ? '⚠ Gagal: ' : '✔ Berhasil: '}
                            {notice.text}
                        </span>
                        <button
                            type="button"
                            aria-label="Tutup pemberitahuan"
                            onClick={() => setNotice(null)}
                            className="rounded-lg p-1 opacity-70 hover:opacity-100 hover:bg-black/5 transition-colors"
                        >
                            <X size={16} />
                        </button>
                    </div>
                )}

                {roleData && (
                    <RoleWorkspace
                        roleName={rolePage.name}
                        references={references}
                        roleData={roleData}
                        refreshRoleData={refreshRoleData}
                        queryState={queryState}
                        onQueryChange={refreshRoleData}
                        setMessage={setMessage}
                        auth={auth}
                    />
                )}
            </div>

            <ChangePasswordModal
                open={passwordModalOpen}
                onClose={() => setPasswordModalOpen(false)}
                onSuccess={(msg) => setMessage({ type: 'success', text: msg })}
            />
        </main>
    );
}
