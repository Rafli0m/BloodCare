import React, { useState } from 'react';
import { AlertTriangle, BarChart3, BellRing, ChevronRight, ClipboardList, Droplets, Users, Warehouse } from 'lucide-react';
import { KikoMascot } from '../components/ui/Visuals';
import { RoleStat } from '../components/ui/Base';
import { BloodBagForm, DonationRecordForm, DonorForm, NotifyDonorForm, StockForm } from '../components/forms/Forms';
import {
    BloodBagManagementPanel,
    DonorManagementPanel,
    PmiReportsPanel,
    RequestManagementPanel,
    StockManagementPanel,
} from '../components/panels/Panels';

export function AdminPmiWorkspace({ references, roleData, refreshRoleData, queryState = {}, onQueryChange = null, setMessage }) {
    const [subTab, setSubTab] = useState('dashboard');

    const menus = [
        { id: 'dashboard', label: 'Dashboard Ringkasan', icon: BarChart3, color: 'text-red-500 bg-red-50 border-red-100' },
        { id: 'stok', label: 'Kelola Stok Darah', icon: Warehouse, color: 'text-zinc-500 bg-zinc-50 border-zinc-100' },
        { id: 'kantong', label: 'Kelola Kantong Darah', icon: Droplets, color: 'text-red-500 bg-red-50 border-red-100' },
        { id: 'donor', label: 'Manajemen Pendonor', icon: Users, color: 'text-sky-500 bg-sky-50 border-sky-100' },
        { id: 'permintaan', label: 'Permintaan & Siaran', icon: BellRing, color: 'text-amber-500 bg-amber-50 border-amber-100' },
    ];

    return (
        <div className="grid gap-6 lg:grid-cols-[250px_1fr] text-left items-start">
            <aside className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm space-y-2 sticky top-24">
                <div className="px-3 py-2 border-b border-zinc-100 mb-3">
                    <span className="text-[10px] font-black uppercase tracking-widest text-red-600 block">Area PMI</span>
                    <h3 className="text-sm font-bold text-zinc-950 mt-0.5">{roleData.user?.fasilitas_kesehatan?.[0]?.nama_faskes ?? 'Admin UDD PMI'}</h3>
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
                        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-red-700 to-red-900 p-6 text-white shadow-lg border border-red-600/30">
                            <div className="absolute -right-16 -top-16 size-60 rounded-full bg-white opacity-5" />
                            <div className="absolute -left-16 -bottom-16 size-60 rounded-full bg-black opacity-20" />

                            <div className="relative grid items-center gap-6 md:grid-cols-[1.5fr_1fr]">
                                <div className="space-y-3 text-left">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-red-100 ring-1 ring-white/10">
                                        <Droplets size={12} className="text-white" />
                                        Unit Donor Darah PMI
                                    </span>
                                    <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">UDD Palang Merah Indonesia</h2>
                                    <p className="text-sm text-red-100/90 leading-relaxed font-medium">
                                        Selamat datang di pusat kendali PMI! Di sini Anda dapat mengelola persediaan stok darah PMI, mencatat kantong darah masuk, memverifikasi pendonor sukarela, serta merespon permintaan darah darurat dari rumah sakit mitra.
                                    </p>
                                </div>
                                <div className="flex justify-center md:justify-end">
                                    <div className="relative flex flex-col items-center">
                                        <KikoMascot size={130} className="drop-shadow-md" />
                                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-white text-zinc-950 px-3 py-1 rounded-full text-[10px] font-extrabold shadow-md border border-zinc-200 whitespace-nowrap animate-bounce">
                                            "Semangat Kemanusiaan! ❤️"
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                            <RoleStat label="Stok PMI" value={roleData.summary?.total_stok ?? 0} icon={Warehouse} tone="red" />
                            <RoleStat label="Stok Menipis" value={roleData.summary?.stok_menipis ?? 0} icon={AlertTriangle} tone="amber" />
                            <RoleStat label="Request Menunggu" value={roleData.summary?.permintaan_menunggu ?? 0} icon={ClipboardList} tone="sky" />
                            <RoleStat label="Kantong Tersedia" value={roleData.summary?.kantong_tersedia ?? 0} icon={Droplets} tone="emerald" />
                            <RoleStat
                                label="Donor Terdaftar"
                                value={roleData.summary?.total_donors ?? (roleData.donors ?? []).length}
                                icon={Users}
                                tone="zinc"
                            />
                        </section>

                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <PmiReportsPanel reports={roleData.reports ?? {}} />
                        </div>
                    </div>
                )}

                {subTab === 'stok' && (
                    <div className="space-y-6">
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <StockForm references={references} roleData={roleData} refreshRoleData={refreshRoleData} setMessage={setMessage} />
                        </div>
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <StockManagementPanel
                                roleData={roleData}
                                refreshRoleData={refreshRoleData}
                                queryState={queryState}
                                onQueryChange={onQueryChange}
                                setMessage={setMessage}
                            />
                        </div>
                    </div>
                )}

                {subTab === 'kantong' && (
                    <div className="space-y-6">
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <BloodBagForm references={references} roleData={roleData} refreshRoleData={refreshRoleData} setMessage={setMessage} />
                        </div>
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <BloodBagManagementPanel
                                references={references}
                                roleData={roleData}
                                refreshRoleData={refreshRoleData}
                                queryState={queryState}
                                onQueryChange={onQueryChange}
                                setMessage={setMessage}
                            />
                        </div>
                    </div>
                )}

                {subTab === 'donor' && (
                    <div className="space-y-6">
                        <div className="grid gap-6 xl:grid-cols-2">
                            <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                                <DonorForm references={references} refreshRoleData={refreshRoleData} setMessage={setMessage} />
                            </div>
                            <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                                <DonationRecordForm roleData={roleData} refreshRoleData={refreshRoleData} setMessage={setMessage} />
                            </div>
                        </div>
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <DonorManagementPanel
                                references={references}
                                roleData={roleData}
                                refreshRoleData={refreshRoleData}
                                queryState={queryState}
                                onQueryChange={onQueryChange}
                                setMessage={setMessage}
                            />
                        </div>
                    </div>
                )}

                {subTab === 'permintaan' && (
                    <div className="space-y-6">
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <NotifyDonorForm references={references} roleData={roleData} setMessage={setMessage} />
                        </div>
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <RequestManagementPanel
                                roleData={roleData}
                                refreshRoleData={refreshRoleData}
                                queryState={queryState}
                                onQueryChange={onQueryChange}
                                setMessage={setMessage}
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
