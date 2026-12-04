import React, { useState } from 'react';
import { AlertTriangle, BarChart3, BellRing, ClipboardList, Droplets, Users, Warehouse } from 'lucide-react';
import { HeartbeatPattern, KikoMascot } from '../components/ui/Visuals';
import { RoleStat, WorkspaceNav } from '../components/ui/Base';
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
    const pendingCount = roleData.summary?.permintaan_menunggu ?? 0;

    const menus = [
        { id: 'dashboard', label: 'Dashboard Ringkasan', icon: BarChart3, color: 'text-red-600 bg-red-50 border-red-100' },
        { id: 'stok', label: 'Kelola Stok Darah', icon: Warehouse, color: 'text-zinc-600 bg-zinc-50 border-zinc-200/70' },
        { id: 'kantong', label: 'Kelola Kantong Darah', icon: Droplets, color: 'text-rose-600 bg-rose-50 border-rose-100' },
        { id: 'donor', label: 'Manajemen Pendonor', icon: Users, color: 'text-sky-600 bg-sky-50 border-sky-100' },
        { id: 'permintaan', label: 'Permintaan & Siaran', icon: BellRing, color: 'text-amber-600 bg-amber-50 border-amber-100', badge: pendingCount },
    ];

    const facilityName = roleData.user?.fasilitas_kesehatan?.[0]?.nama_faskes ?? 'Admin UDD PMI';

    return (
        <div className="grid gap-6 lg:grid-cols-[260px_1fr] text-left items-start">
            <WorkspaceNav
                eyebrow="Area PMI"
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
                        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-red-800 via-red-700 to-rose-800 p-6 sm:p-8 text-white shadow-xl border border-red-600/30">
                            <div className="absolute -right-16 -top-16 size-64 rounded-full bg-white/10 blur-3xl" />
                            <div className="absolute -left-16 -bottom-16 size-64 rounded-full bg-black/20 blur-2xl" />
                            <HeartbeatPattern className="pointer-events-none absolute inset-x-0 bottom-3 w-full text-white/10" />

                            <div className="relative grid items-center gap-6 md:grid-cols-[1.5fr_1fr]">
                                <div className="space-y-3 text-left">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-xs font-bold uppercase tracking-wider text-rose-100 ring-1 ring-white/20">
                                        <Droplets size={12} className="text-white" />
                                        Unit Donor Darah PMI
                                    </span>
                                    <h2 className="text-2xl font-black tracking-tight sm:text-3xl">{facilityName}</h2>
                                    <p className="text-sm text-rose-100/95 leading-relaxed font-medium">
                                        Kelola persediaan stok darah PMI, catat kantong darah FEFO, verifikasi pendonor sukarela, serta respons permintaan darah darurat dari rumah sakit mitra.
                                    </p>
                                </div>
                                <div className="flex justify-center md:justify-end">
                                    <div className="flex flex-col items-center">
                                        <div className="rounded-full bg-white/10 p-3 ring-1 ring-white/20">
                                            <KikoMascot size={115} />
                                        </div>
                                        <div className="mt-2 bg-white text-zinc-950 px-3.5 py-1 rounded-full text-[11px] font-extrabold shadow-md">
                                            "Siap Melayani Kemanusiaan"
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                            <RoleStat label="Stok PMI" value={roleData.summary?.total_stok ?? 0} icon={Warehouse} tone="red" />
                            <RoleStat label="Stok Menipis" value={roleData.summary?.stok_menipis ?? 0} icon={AlertTriangle} tone="amber" />
                            <RoleStat label="Request Menunggu" value={pendingCount} icon={ClipboardList} tone="sky" />
                            <RoleStat label="Kantong Tersedia" value={roleData.summary?.kantong_tersedia ?? 0} icon={Droplets} tone="emerald" />
                            <RoleStat
                                label="Donor Terdaftar"
                                value={roleData.summary?.total_donors ?? (roleData.donors ?? []).length}
                                icon={Users}
                                tone="zinc"
                            />
                        </section>

                        <PmiReportsPanel reports={roleData.reports ?? {}} />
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

                {subTab === 'kantong' && (
                    <div className="space-y-6">
                        <BloodBagForm references={references} roleData={roleData} refreshRoleData={refreshRoleData} setMessage={setMessage} />
                        <BloodBagManagementPanel
                            references={references}
                            roleData={roleData}
                            refreshRoleData={refreshRoleData}
                            queryState={queryState}
                            onQueryChange={onQueryChange}
                            setMessage={setMessage}
                        />
                    </div>
                )}

                {subTab === 'donor' && (
                    <div className="space-y-6">
                        <div className="grid gap-6 xl:grid-cols-2">
                            <DonorForm references={references} refreshRoleData={refreshRoleData} setMessage={setMessage} />
                            <DonationRecordForm roleData={roleData} refreshRoleData={refreshRoleData} setMessage={setMessage} />
                        </div>
                        <DonorManagementPanel
                            references={references}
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
                        <NotifyDonorForm references={references} roleData={roleData} setMessage={setMessage} />
                        <RequestManagementPanel
                            roleData={roleData}
                            refreshRoleData={refreshRoleData}
                            queryState={queryState}
                            onQueryChange={onQueryChange}
                            setMessage={setMessage}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
