import React, { useState } from 'react';
import {
    Activity,
    BarChart3,
    ChevronRight,
    ClipboardList,
    Droplets,
    History,
    ShieldCheck,
    Users,
    Warehouse,
} from 'lucide-react';
import { KikoMascot } from '../components/ui/Visuals';
import { RoleStat } from '../components/ui/Base';
import { CreateFacilityForm, CreateUserForm } from '../components/forms/Forms';
import { ActivityLogPanel, FacilityManagementPanel, MasterDataPanel, ReportsPanel, UserManagementPanel } from '../components/panels/Panels';
import { RequestTable, StockTable } from '../components/tables/Tables';

export function SuperAdminWorkspace({ references, roleData, refreshRoleData, queryState = {}, onQueryChange = null, setMessage }) {
    const [subTab, setSubTab] = useState('dashboard');
    const facilities = roleData.facilities ?? references.fasilitas_kesehatan ?? [];
    const bloodTypes = roleData.blood_types ?? references.golongan_darah ?? [];

    const menus = [
        { id: 'dashboard', label: 'Dashboard Ringkasan', icon: BarChart3, color: 'text-red-500 bg-red-50 border-red-100' },
        { id: 'users', label: 'Manajemen Pengguna', icon: Users, color: 'text-zinc-500 bg-zinc-50 border-zinc-100' },
        { id: 'faskes', label: 'Faskes Mitra', icon: Warehouse, color: 'text-sky-500 bg-sky-50 border-sky-100' },
        { id: 'goldar', label: 'Golongan Darah Sistem', icon: Droplets, color: 'text-red-500 bg-red-50 border-red-100' },
        { id: 'stok', label: 'Monitoring Stok Faskes', icon: Activity, color: 'text-emerald-500 bg-emerald-50 border-emerald-100' },
        { id: 'permintaan', label: 'Monitoring Permintaan', icon: ClipboardList, color: 'text-amber-500 bg-amber-50 border-amber-100' },
        { id: 'logs', label: 'Log Aktivitas Sistem', icon: History, color: 'text-teal-500 bg-teal-50 border-teal-100' },
    ];

    return (
        <div className="grid gap-6 lg:grid-cols-[250px_1fr] text-left items-start">
            <aside className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm space-y-2 sticky top-24">
                <div className="px-3 py-2 border-b border-zinc-100 mb-3">
                    <span className="text-[10px] font-black uppercase tracking-widest text-red-600 block">Menu Pengawasan</span>
                    <h3 className="text-sm font-bold text-zinc-950 mt-0.5">Super Admin</h3>
                </div>

                <nav className="space-y-1">
                    {menus.map((item) => {
                        const isActive = subTab === item.id;
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                    setSubTab(item.id);
                                    setMessage('');
                                }}
                                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 hover:scale-[1.01] active:scale-[0.99] ${
                                    isActive
                                        ? 'bg-red-600 text-white shadow-md'
                                        : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950 border border-transparent'
                                }`}
                            >
                                <div className="flex items-center gap-2.5">
                                    <div
                                        className={`size-7 rounded-lg grid place-items-center shrink-0 border ${
                                            isActive ? 'bg-red-700/50 border-red-500 text-white' : item.color
                                        }`}
                                    >
                                        <Icon size={14} />
                                    </div>
                                    <span>{item.label}</span>
                                </div>
                                <ChevronRight size={14} className={isActive ? 'text-white' : 'text-zinc-400'} />
                            </button>
                        );
                    })}
                </nav>
            </aside>

            <div className="min-w-0 space-y-6">
                {subTab === 'dashboard' && (
                    <div className="space-y-6">
                        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-zinc-800 to-zinc-950 p-6 text-white shadow-lg border border-zinc-700/30">
                            <div className="absolute -right-16 -top-16 size-60 rounded-full bg-white opacity-5" />
                            <div className="absolute -left-16 -bottom-16 size-60 rounded-full bg-black opacity-20" />

                            <div className="relative grid items-center gap-6 md:grid-cols-[1.5fr_1fr]">
                                <div className="space-y-3 text-left">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/25 px-3 py-1 text-xs font-bold uppercase tracking-wider text-red-300 ring-1 ring-red-400/20">
                                        <ShieldCheck size={12} className="text-red-400" />
                                        Workspace Pengawasan Global
                                    </span>
                                    <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Selamat Datang, Super Admin!</h2>
                                    <p className="text-sm text-zinc-300 leading-relaxed font-medium">
                                        Anda memiliki akses penuh untuk mengelola pengguna sistem, mengatur master fasilitas kesehatan mitra, memantau pergerakan stok kantong darah nasional, serta mengawasi seluruh aktivitas pengoperasian BloodCare.
                                    </p>
                                </div>
                                <div className="flex justify-center md:justify-end">
                                    <div className="relative flex flex-col items-center">
                                        <KikoMascot size={130} className="drop-shadow-md" />
                                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-white text-zinc-950 px-3 py-1 rounded-full text-[10px] font-extrabold shadow-md border border-zinc-200 whitespace-nowrap animate-bounce">
                                            "Sistem terpantau aman! ❤️"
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

                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <ReportsPanel reports={roleData.reports ?? {}} />
                        </div>
                    </div>
                )}

                {subTab === 'users' && (
                    <div className="space-y-6">
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <CreateUserForm
                                references={references}
                                facilities={facilities}
                                refreshRoleData={refreshRoleData}
                                setMessage={setMessage}
                            />
                        </div>
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <UserManagementPanel
                                references={references}
                                facilities={facilities}
                                roleData={roleData}
                                refreshRoleData={refreshRoleData}
                                queryState={queryState}
                                onQueryChange={onQueryChange}
                                setMessage={setMessage}
                            />
                        </div>
                    </div>
                )}

                {subTab === 'faskes' && (
                    <div className="space-y-6">
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <CreateFacilityForm facilityTypes={roleData.facility_types} refreshRoleData={refreshRoleData} setMessage={setMessage} />
                        </div>
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <FacilityManagementPanel
                                facilities={facilities}
                                facilityTypes={roleData.facility_types}
                                refreshRoleData={refreshRoleData}
                                setMessage={setMessage}
                            />
                        </div>
                    </div>
                )}

                {subTab === 'goldar' && (
                    <div className="space-y-6">
                        <MasterDataPanel bloodTypes={bloodTypes} refreshRoleData={refreshRoleData} setMessage={setMessage} />
                    </div>
                )}

                {subTab === 'stok' && (
                    <div className="space-y-6">
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <StockTable
                                title="Monitoring persediaan stok seluruh lokasi"
                                stocks={roleData.stocks ?? []}
                                pagination={roleData.pagination?.stocks}
                                searchValue={queryState.stocks_search ?? ''}
                                onSearch={onQueryChange ? (term) => onQueryChange({ stocks_search: term, stocks_page: 1 }) : null}
                                onPageChange={onQueryChange ? (page) => onQueryChange({ stocks_page: page }) : null}
                            />
                        </div>
                    </div>
                )}

                {subTab === 'permintaan' && (
                    <div className="space-y-6">
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <RequestTable
                                title="Monitoring permintaan darah faskes mitra"
                                requests={roleData.requests ?? []}
                                pagination={roleData.pagination?.requests}
                                searchValue={queryState.requests_search ?? ''}
                                onSearch={onQueryChange ? (term) => onQueryChange({ requests_search: term, requests_page: 1 }) : null}
                                onPageChange={onQueryChange ? (page) => onQueryChange({ requests_page: page }) : null}
                            />
                        </div>
                    </div>
                )}

                {subTab === 'logs' && (
                    <div className="space-y-6">
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <ActivityLogPanel
                                logs={roleData.activity_logs ?? []}
                                pagination={roleData.pagination?.activity_logs}
                                queryState={queryState}
                                onQueryChange={onQueryChange}
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
