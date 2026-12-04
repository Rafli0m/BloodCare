import React, { useState } from 'react';
import { Activity, BarChart3, ChevronRight, ClipboardList, Droplets, HeartPulse, Search, Warehouse } from 'lucide-react';
import { KikoMascot } from '../components/ui/Visuals';
import { RoleStat } from '../components/ui/Base';
import { BloodRequestForm, StockForm } from '../components/forms/Forms';
import {
    DonorSearchPanel,
    FaskesReportsPanel,
    FaskesRequestHistoryPanel,
    StockManagementPanel,
    StockSearchPanel,
} from '../components/panels/Panels';

export function AdminFaskesWorkspace({ references, roleData, refreshRoleData, queryState = {}, onQueryChange = null, setMessage }) {
    const [subTab, setSubTab] = useState('dashboard');

    const menus = [
        { id: 'dashboard', label: 'Dashboard Ringkasan', icon: BarChart3, color: 'text-red-500 bg-red-50 border-red-100' },
        { id: 'stok', label: 'Stok Darah Lokal', icon: Droplets, color: 'text-red-500 bg-red-50 border-red-100' },
        { id: 'permintaan', label: 'Ajukan Permintaan', icon: ClipboardList, color: 'text-zinc-500 bg-zinc-50 border-zinc-100' },
        { id: 'pencarian', label: 'Cari Stok & Pendonor', icon: Search, color: 'text-sky-500 bg-sky-50 border-sky-100' },
        { id: 'laporan', label: 'Laporan Kinerja Faskes', icon: HeartPulse, color: 'text-emerald-500 bg-emerald-50 border-emerald-100' },
    ];

    return (
        <div className="grid gap-6 lg:grid-cols-[250px_1fr] text-left items-start">
            <aside className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm space-y-2 sticky top-24">
                <div className="px-3 py-2 border-b border-zinc-100 mb-3">
                    <span className="text-[10px] font-black uppercase tracking-widest text-red-600 block">Mitra Faskes</span>
                    <h3 className="text-sm font-bold text-zinc-950 mt-0.5 truncate">
                        {roleData.user?.fasilitas_kesehatan?.[0]?.nama_faskes ?? 'Admin Faskes'}
                    </h3>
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
                        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-red-600 to-red-800 p-6 text-white shadow-lg border border-red-500/20">
                            <div className="absolute -right-16 -top-16 size-60 rounded-full bg-white opacity-5" />
                            <div className="absolute -left-16 -bottom-16 size-60 rounded-full bg-black opacity-20" />

                            <div className="relative grid items-center gap-6 md:grid-cols-[1.5fr_1fr]">
                                <div className="space-y-3 text-left">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-red-100 ring-1 ring-white/10">
                                        <Warehouse size={12} className="text-white" />
                                        Fasilitas Kesehatan Mitra
                                    </span>
                                    <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                                        {roleData.user?.fasilitas_kesehatan?.[0]?.nama_faskes ?? 'Faskes Mitra BloodCare'}
                                    </h2>
                                    <p className="text-sm text-red-100/90 leading-relaxed font-medium">
                                        Selamat datang di halaman kerja faskes! Di sini Anda dapat memantau dan memperbarui stok darah lokal fasilitas Anda, mengajukan permintaan darah darurat untuk pasien, serta mencari stok atau pendonor terdekat secara real-time.
                                    </p>
                                </div>
                                <div className="flex justify-center md:justify-end">
                                    <div className="relative flex flex-col items-center">
                                        <KikoMascot size={130} className="drop-shadow-md" />
                                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-white text-zinc-950 px-3 py-1 rounded-full text-[10px] font-extrabold shadow-md border border-zinc-200 whitespace-nowrap animate-bounce">
                                            "Pasien Utama! ❤️"
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            <RoleStat label="Stok Lokal" value={roleData.summary?.total_stok ?? 0} icon={Warehouse} tone="zinc" />
                            <RoleStat label="Total Permintaan" value={(roleData.requests ?? []).length} icon={ClipboardList} tone="sky" />
                            <RoleStat label="Permintaan Aktif" value={roleData.summary?.permintaan_aktif ?? 0} icon={Activity} tone="red" />
                            <RoleStat label="Menunggu Respon" value={roleData.summary?.permintaan_menunggu ?? 0} icon={HeartPulse} tone="amber" />
                        </section>

                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <FaskesReportsPanel reports={roleData.reports ?? {}} />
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

                {subTab === 'permintaan' && (
                    <div className="space-y-6">
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <BloodRequestForm references={references} roleData={roleData} refreshRoleData={refreshRoleData} setMessage={setMessage} />
                        </div>
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <FaskesRequestHistoryPanel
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

                {subTab === 'pencarian' && (
                    <div className="grid gap-6 xl:grid-cols-2">
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <StockSearchPanel />
                        </div>
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <DonorSearchPanel />
                        </div>
                    </div>
                )}

                {subTab === 'laporan' && (
                    <div className="space-y-6">
                        <div className="hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden border border-zinc-200 bg-white">
                            <FaskesReportsPanel reports={roleData.reports ?? {}} />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
