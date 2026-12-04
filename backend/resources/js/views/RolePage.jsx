import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Loader2, LogOut, MailCheck } from 'lucide-react';
import { BloodCareLogo } from '../components/ui/Visuals';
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

export function RolePage({ auth, references, rolePage }) {
    const [roleData, setRoleData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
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
            <main className="min-h-screen bg-stone-50 flex items-center justify-center">
                <div className="text-center space-y-3">
                    <Loader2 className="animate-spin text-red-600 mx-auto" size={40} />
                    <p className="text-sm font-semibold text-zinc-500">Memuat Halaman Kerja {rolePage.label}...</p>
                </div>
            </main>
        );
    }

    const emailVerified = roleData?.user?.email_verified ?? true;

    return (
        <main className="min-h-screen bg-stone-50">
            <header className="border-b border-zinc-200 bg-white sticky top-0 z-20 shadow-md">
                <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
                    <div className="flex items-center gap-3">
                        <BloodCareLogo size={42} />
                        <div className="text-left">
                            <h1 className="text-xl font-extrabold text-zinc-950">{rolePage.label}</h1>
                            <p className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Halaman Kerja Internal Mitra</p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-sm sm:self-end lg:self-auto">
                        <span className="text-zinc-600 font-semibold">
                            Halo, <strong>{roleData?.user?.name ?? auth.user?.name}</strong>
                        </span>
                        <a
                            href="/?portal=1"
                            className="inline-flex items-center gap-1 bg-white border border-zinc-200 text-zinc-700 px-3.5 py-2 rounded-lg font-bold hover:bg-zinc-50 transition-colors shadow-sm"
                        >
                            <ArrowLeft size={16} /> Portal Publik
                        </a>
                        <button
                            type="button"
                            onClick={logout}
                            className="inline-flex items-center gap-1 bg-red-600 text-white px-3.5 py-2 rounded-lg font-bold hover:bg-red-700 transition-colors shadow-sm"
                        >
                            <LogOut size={16} /> Keluar (Logout)
                        </button>
                    </div>
                </div>
            </header>

            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                {!emailVerified && (
                    <div className="mb-6 rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-900 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-left">
                        <div className="flex items-center gap-2">
                            <MailCheck size={18} className="text-amber-700 shrink-0" />
                            <span>Email akun Anda belum terverifikasi. Cek tautan verifikasi pada log email dummy atau kirim ulang tautan.</span>
                        </div>
                        <button
                            type="button"
                            disabled={resendingVerification}
                            onClick={resendVerification}
                            className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-70"
                        >
                            {resendingVerification ? 'Mengirim...' : 'Kirim Ulang Verifikasi'}
                        </button>
                    </div>
                )}

                {error && (
                    <div className="mb-6 rounded-xl bg-red-50 p-4 text-sm font-bold text-red-700 border border-red-200 text-left">
                        ⚠ Error Memuat Data: {error}
                    </div>
                )}
                {notice?.text && (
                    <div
                        className={`mb-6 rounded-xl p-4 text-sm font-bold border text-left ${
                            notice.type === 'error'
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                    >
                        {notice.type === 'error' ? '⚠ Gagal: ' : '✔ Berhasil: '}
                        {notice.text}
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
        </main>
    );
}
