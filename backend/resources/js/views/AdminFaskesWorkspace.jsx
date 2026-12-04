import React, { useState } from 'react';
import { Activity, BarChart3, ClipboardList, Droplets, HeartPulse, Search, Warehouse } from 'lucide-react';
import { HeartbeatPattern, KikoMascot } from '../components/ui/Visuals';
import { RoleStat, WorkspaceNav } from '../components/ui/Base';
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
    const facilityName = roleData.user?.fasilitas_kesehatan?.[0]?.nama_faskes ?? 'Faskes Mitra BloodCare';

    const menus = [
        { id: 'dashboard', label: 'Dashboard Ringkasan', icon: BarChart3, color: 'text-red-600 bg-red-50 border-red-100' },
        { id: 'stok', label: 'Stok Darah Lokal', icon: Droplets, color: 'text-rose-600 bg-rose-50 border-rose-100' },
        { id: 'permintaan', label: 'Ajukan Permintaan', icon: ClipboardList, color: 'text-zinc-600 bg-zinc-50 border-zinc-200/70', badge: roleData.summary?.permintaan_menunggu ?? 0 },
        { id: 'pencarian', label: 'Cari Stok & Pendonor', icon: Search, color: 'text-sky-600 bg-sky-50 border-sky-100' },
        { id: 'laporan', label: 'Laporan Kinerja', icon: HeartPulse, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
    ];

    return (
        <div className="grid gap-6 lg:grid-cols-[260px_1fr] text-left items-start">
            <WorkspaceNav
                eyebrow="Mitra Faskes"
                title={facilityName}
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
                        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-red-700 via-red-600 to-rose-700 p-6 sm:p-8 text-white shadow-xl border border-red-500/20">
                            <div className="absolute -right-16 -top-16 size-64 rounded-full bg-white/10 blur-3xl" />
                            <div className="absolute -left-16 -bottom-16 size-64 rounded-full bg-black/20 blur-2xl" />
                            <HeartbeatPattern className="pointer-events-none absolute inset-x-0 bottom-3 w-full text-white/10" />

                            <div className="relative grid items-center gap-6 md:grid-cols-[1.5fr_1fr]">
                                <div className="space-y-3 text-left">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-xs font-bold uppercase tracking-wider text-rose-100 ring-1 ring-white/20">
                                        <Warehouse size={12} className="text-white" />
                                        Fasilitas Kesehatan Mitra
                                    </span>
                                    <h2 className="text-2xl font-black tracking-tight sm:text-3xl">{facilityName}</h2>
                                    <p className="text-sm text-rose-100/95 leading-relaxed font-medium">
                                        Pantau dan perbarui stok darah lokal fasilitas Anda, ajukan permintaan darah darurat untuk pasien, serta cari stok terdekat secara real-time.
                                    </p>
                                </div>
                                <div className="flex justify-center md:justify-end">
                                    <div className="flex flex-col items-center">
                                        <div className="rounded-full bg-white/10 p-3 ring-1 ring-white/20">
                                            <KikoMascot size={115} />
                                        </div>
                                        <div className="mt-2 bg-white text-zinc-950 px-3.5 py-1 rounded-full text-[11px] font-extrabold shadow-md">
                                            "Keselamatan Pasien Utama"
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            <RoleStat label="Stok Lokal" value={roleData.summary?.total_stok ?? 0} icon={Warehouse} tone="zinc" />
                            <RoleStat
                                label="Total Permintaan"
                                value={roleData.pagination?.requests?.total ?? (roleData.requests ?? []).length}
                                icon={ClipboardList}
                                tone="sky"
                            />
                            <RoleStat label="Permintaan Aktif" value={roleData.summary?.permintaan_aktif ?? 0} icon={Activity} tone="red" />
                            <RoleStat label="Menunggu Respon" value={roleData.summary?.permintaan_menunggu ?? 0} icon={HeartPulse} tone="amber" />
                        </section>

                        <FaskesReportsPanel reports={roleData.reports ?? {}} />
                    </div>
                )}

                {subTab === 'stok' && (
                    <div className="space-y-6">
                        <StockForm references={references} roleData={roleData} refreshRoleData={refreshRoleData} setMessage={setMessage} />
                        <StockManagementPanel
                            roleData={roleData}
                            refreshRoleData={refreshRoleData}
                            queryState={queryState}
                            onQueryChange={onQueryChange}
                            setMessage={setMessage}
                        />
                    </div>
                )}

                {subTab === 'permintaan' && (
                    <div className="space-y-6">
                        <BloodRequestForm references={references} roleData={roleData} refreshRoleData={refreshRoleData} setMessage={setMessage} />
                        <FaskesRequestHistoryPanel
                            references={references}
                            roleData={roleData}
                            refreshRoleData={refreshRoleData}
                            queryState={queryState}
                            onQueryChange={onQueryChange}
                            setMessage={setMessage}
                        />
                    </div>
                )}

                {subTab === 'pencarian' && (
                    <div className="grid gap-6 xl:grid-cols-2">
                        <StockSearchPanel />
                        <DonorSearchPanel />
                    </div>
                )}

                {subTab === 'laporan' && <FaskesReportsPanel reports={roleData.reports ?? {}} />}
            </div>
        </div>
    );
}
