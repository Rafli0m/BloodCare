import React, { useState } from 'react';
import {
    Activity,
    BarChart3,
    ClipboardList,
    Droplets,
    History,
    ShieldCheck,
    Users,
    Warehouse,
} from 'lucide-react';
import { HeartbeatPattern, KikoMascot } from '../components/ui/Visuals';
import { RoleStat, WorkspaceNav } from '../components/ui/Base';
import { CreateFacilityForm, CreateUserForm } from '../components/forms/Forms';
import { ActivityLogPanel, FacilityManagementPanel, MasterDataPanel, ReportsPanel, UserManagementPanel } from '../components/panels/Panels';
import { RequestTable, StockTable } from '../components/tables/Tables';

export function SuperAdminWorkspace({ auth, references, roleData, refreshRoleData, queryState = {}, onQueryChange = null, setMessage }) {
    const [subTab, setSubTab] = useState('dashboard');
    const facilities = roleData.facilities ?? references.fasilitas_kesehatan ?? [];
    const bloodTypes = roleData.blood_types ?? references.golongan_darah ?? [];

    const menus = [
        { id: 'dashboard', label: 'Dashboard Ringkasan', icon: BarChart3, color: 'text-red-500 bg-red-50 border-red-100' },
        { id: 'users', label: 'Manajemen Pengguna', icon: Users, color: 'text-zinc-600 bg-zinc-50 border-zinc-200/70' },
        { id: 'faskes', label: 'Faskes Mitra', icon: Warehouse, color: 'text-sky-600 bg-sky-50 border-sky-100' },
        { id: 'goldar', label: 'Golongan Darah', icon: Droplets, color: 'text-rose-600 bg-rose-50 border-rose-100' },
        { id: 'stok', label: 'Monitoring Stok', icon: Activity, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
        { id: 'permintaan', label: 'Monitoring Permintaan', icon: ClipboardList, color: 'text-amber-600 bg-amber-50 border-amber-100' },
        { id: 'logs', label: 'Log Aktivitas', icon: History, color: 'text-teal-600 bg-teal-50 border-teal-100' },
    ];

    return (
        <div className="grid gap-6 lg:grid-cols-[260px_1fr] text-left items-start">
            <WorkspaceNav
                eyebrow="Menu Pengawasan"
                title="Super Admin"
                menus={menus}
                activeId={subTab}
                onSelect={(id) => {
                    setSubTab(id);
                    setMessage('');
                }}
            />

            <div className="min-w-0 space-y-6 animate-fade-up">
                {subTab === 'dashboard' && (
                    <div className="space-y-6">
                        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-950 p-6 sm:p-8 text-white shadow-xl border border-zinc-700/40">
                            <div className="absolute -right-16 -top-16 size-64 rounded-full bg-red-500/15 blur-3xl" />
                            <div className="absolute -left-16 -bottom-16 size-64 rounded-full bg-white/5 blur-2xl" />
                            <HeartbeatPattern className="pointer-events-none absolute inset-x-0 bottom-3 w-full text-white/10" />

                            <div className="relative grid items-center gap-6 md:grid-cols-[1.5fr_1fr]">
                                <div className="space-y-3 text-left">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-red-200 ring-1 ring-red-400/30">
                                        <ShieldCheck size={13} className="text-red-300" />
                                        Workspace Pengawasan Global
                                    </span>
                                    <h2 className="text-2xl font-black tracking-tight sm:text-3xl">Selamat Datang, Super Admin!</h2>
                                    <p className="text-sm text-zinc-300 leading-relaxed font-medium">
                                        Kelola akun pengguna lintas role, atur master fasilitas kesehatan mitra, pantau pergerakan stok kantong darah, serta audit seluruh log aktivitas sistem BloodCare.
                                    </p>
                                </div>
                                <div className="flex justify-center md:justify-end">
                                    <div className="flex flex-col items-center">
                                        <div className="rounded-full bg-white/10 p-3 ring-1 ring-white/15">
                                            <KikoMascot size={115} />
                                        </div>
                                        <div className="mt-2 bg-white text-zinc-950 px-3.5 py-1 rounded-full text-[11px] font-extrabold shadow-md">
                                            "Sistem terpantau aman"
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            <RoleStat
                                label="User Terdaftar"
                                value={roleData.summary?.total_users ?? (roleData.users ?? []).length}
                                icon={Users}
                                tone="zinc"
                            />
                            <RoleStat
                                label="Faskes Terdaftar"
                                value={roleData.summary?.total_facilities ?? facilities.length}
                                icon={Warehouse}
                                tone="sky"
                            />
                            <RoleStat label="Total Stok Darah" value={roleData.summary?.total_stok ?? 0} icon={Droplets} tone="red" />
                            <RoleStat label="Permintaan Aktif" value={roleData.summary?.permintaan_aktif ?? 0} icon={ClipboardList} tone="amber" />
                        </section>

                        <ReportsPanel reports={roleData.reports ?? {}} />
                    </div>
                )}

                {subTab === 'users' && (
                    <div className="space-y-6">
                        <CreateUserForm
                            references={references}
                            facilities={facilities}
                            refreshRoleData={refreshRoleData}
                            setMessage={setMessage}
                        />
                        <UserManagementPanel
                            auth={auth}
                            references={references}
                            facilities={facilities}
                            roleData={roleData}
                            refreshRoleData={refreshRoleData}
                            queryState={queryState}
                            onQueryChange={onQueryChange}
                            setMessage={setMessage}
                        />
                    </div>
                )}

                {subTab === 'faskes' && (
                    <div className="space-y-6">
                        <CreateFacilityForm facilityTypes={roleData.facility_types} refreshRoleData={refreshRoleData} setMessage={setMessage} />
                        <FacilityManagementPanel
                            facilities={facilities}
                            facilityTypes={roleData.facility_types}
                            refreshRoleData={refreshRoleData}
                            setMessage={setMessage}
                        />
                    </div>
                )}

                {subTab === 'goldar' && (
                    <MasterDataPanel bloodTypes={bloodTypes} refreshRoleData={refreshRoleData} setMessage={setMessage} />
                )}

                {subTab === 'stok' && (
                    <StockTable
                        title="Monitoring Persediaan Stok Seluruh Lokasi"
                        stocks={roleData.stocks ?? []}
                        pagination={roleData.pagination?.stocks}
                        searchValue={queryState.stocks_search ?? ''}
                        onSearch={onQueryChange ? (term) => onQueryChange({ stocks_search: term, stocks_page: 1 }) : null}
                        onPageChange={onQueryChange ? (page) => onQueryChange({ stocks_page: page }) : null}
                    />
                )}

                {subTab === 'permintaan' && (
                    <RequestTable
                        title="Monitoring Permintaan Darah Faskes Mitra"
                        requests={roleData.requests ?? []}
                        pagination={roleData.pagination?.requests}
                        searchValue={queryState.requests_search ?? ''}
                        onSearch={onQueryChange ? (term) => onQueryChange({ requests_search: term, requests_page: 1 }) : null}
                        onPageChange={onQueryChange ? (page) => onQueryChange({ requests_page: page }) : null}
                    />
                )}

                {subTab === 'logs' && (
                    <ActivityLogPanel
                        logs={roleData.activity_logs ?? []}
                        pagination={roleData.pagination?.activity_logs}
                        queryState={queryState}
                        onQueryChange={onQueryChange}
                    />
                )}
            </div>
        </div>
    );
}
