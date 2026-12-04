import React, { useState } from 'react';
import {
    Activity,
    BarChart3,
    ClipboardList,
    Droplets,
    MapPin,
    Pencil,
    Phone,
    Plus,
    Save,
    Search,
    Trash2,
    Users,
    Warehouse,
    X,
} from 'lucide-react';
import { Badge, ConfirmModal, EmptyState, Field, IconActionButton, InlineInput, InlineSelect, Panel, Select } from '../ui/Base';
import { PaginationBar, SearchToolbar, SimpleTable } from '../tables/Tables';
import {
    apiRequest,
    bagStatusStyle,
    donorStatusOptions,
    donorStatusStyle,
    facilityTypeOptions,
    filterFacilitiesForRole,
    formatDate,
    formatDateTime,
    formatDonorStatus,
    formatFacilityType,
    notifyError,
    notifySuccess,
    statusStyle,
    urgencyStyle,
} from '../../lib/api';

function ReportGroupCard({ title, items = [], labelKey = 'label', valueKey = 'total', suffix = '', toneClass = 'from-red-500 to-red-600' }) {
    const maxVal = Math.max(...items.map((item) => Number(item[valueKey] ?? 0)), 1);

    return (
        <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/40 p-4 sm:p-5 space-y-3.5 text-left">
            <h4 className="text-sm font-extrabold text-zinc-900 border-b border-zinc-200/70 pb-2.5">{title}</h4>
            {items.length ? (
                <div className="space-y-3">
                    {items.map((item, idx) => {
                        const rawLabel = item[labelKey] ?? '-';
                        const value = Number(item[valueKey] ?? 0);
                        const pct = Math.max((value / maxVal) * 100, value > 0 ? 8 : 0);

                        return (
                            <div key={`${rawLabel}-${idx}`} className="space-y-1.5">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-semibold text-zinc-700 capitalize truncate pr-2">
                                        {String(rawLabel).replaceAll('_', ' ')}
                                    </span>
                                    <span className="font-extrabold text-zinc-950 shrink-0 tabular-nums">
                                        {value}
                                        {suffix ? ` ${suffix}` : ''}
                                    </span>
                                </div>
                                <div className="h-2.5 rounded-full bg-zinc-200/70 overflow-hidden">
                                    <div className={`h-full rounded-full bg-gradient-to-r ${toneClass} transition-all duration-500`} style={{ width: `${pct}%` }} />
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <EmptyState />
            )}
        </div>
    );
}

export function UserManagementPanel({ auth, references, facilities = [], roleData, refreshRoleData, setMessage, queryState = {}, onQueryChange = null }) {
    const roles = references.roles ?? [];
    const currentUserId = auth?.user?.id ?? roleData?.user?.id ?? null;
    const [editingId, setEditingId] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [editForm, setEditForm] = useState({
        name: '',
        email: '',
        password: '',
        no_hp: '',
        role_id: '',
        fasilitas_kesehatan_id: '',
        jabatan: '',
    });

    function startEdit(user) {
        setEditingId(user.id);
        const roleId = user.role_ids?.[0] ?? roles.find((r) => r.name === user.primary_role)?.id ?? '';
        const faskesId = user.fasilitas_ids?.[0] ?? '';
        setEditForm({
            name: user.name ?? '',
            email: user.email ?? '',
            password: '',
            no_hp: user.no_hp ?? '',
            role_id: roleId,
            fasilitas_kesehatan_id: faskesId,
            jabatan: user.jabatan ?? '',
        });
    }

    function handleEditRoleChange(nextRoleId) {
        const nextRole = roles.find((r) => String(r.id) === String(nextRoleId));
        const eligible = filterFacilitiesForRole(nextRole?.name, facilities);
        setEditForm((current) => ({
            ...current,
            role_id: nextRoleId,
            fasilitas_kesehatan_id: eligible.some((f) => String(f.id) === String(current.fasilitas_kesehatan_id))
                ? current.fasilitas_kesehatan_id
                : eligible[0]?.id ?? '',
            jabatan: eligible.length ? current.jabatan : '',
        }));
    }

    function saveEdit(id) {
        if (editForm.password && editForm.password.length < 8) {
            notifyError(setMessage, new Error('Kata sandi baru minimal harus terdiri dari 8 karakter.'));
            return;
        }

        const selectedRole = roles.find((r) => String(r.id) === String(editForm.role_id));
        const needsFacility = ['admin_pmi', 'admin_faskes'].includes(selectedRole?.name);

        const payload = {
            name: editForm.name,
            email: editForm.email,
            no_hp: editForm.no_hp || null,
            role_id: Number(editForm.role_id),
            fasilitas_kesehatan_id: needsFacility && editForm.fasilitas_kesehatan_id ? Number(editForm.fasilitas_kesehatan_id) : null,
            jabatan: needsFacility && editForm.jabatan ? editForm.jabatan : null,
        };
        if (editForm.password) {
            payload.password = editForm.password;
        }

        apiRequest(`/api/users/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        })
            .then(() => {
                notifySuccess(setMessage, 'User berhasil diperbarui.');
                setEditingId(null);
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err));
    }

    function confirmDestroy() {
        if (!deleteTarget) return;
        setDeleting(true);
        apiRequest(`/api/users/${deleteTarget.id}`, { method: 'DELETE' })
            .then(() => {
                notifySuccess(setMessage, 'User berhasil dihapus.');
                setDeleteTarget(null);
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setDeleting(false));
    }

    return (
        <Panel title="Manajemen Pengguna" icon={Users}>
            <SearchToolbar
                value={queryState.users_search ?? ''}
                placeholder="Cari nama atau email pengguna..."
                onSearch={onQueryChange ? (term) => onQueryChange({ users_search: term, users_page: 1 }) : null}
            />
            <SimpleTable
                columns={['Nama & HP', 'Email', 'Role', 'Mitra Faskes', 'Aksi']}
                rows={(roleData.users ?? []).map((u) => {
                    const isSelf = currentUserId !== null && u.id === currentUserId;
                    const isEditing = editingId === u.id;
                    if (isEditing) {
                        const selectedRole = roles.find((r) => String(r.id) === String(editForm.role_id));
                        const needsFacility = ['admin_pmi', 'admin_faskes'].includes(selectedRole?.name);
                        const eligibleFacilities = filterFacilitiesForRole(selectedRole?.name, facilities);

                        return [
                            <div className="space-y-1.5 min-w-40">
                                <InlineInput label="Nama" value={editForm.name} onChange={(v) => setEditForm({ ...editForm, name: v })} />
                                <InlineInput label="No HP" placeholder="No HP" value={editForm.no_hp} onChange={(v) => setEditForm({ ...editForm, no_hp: v })} />
                            </div>,
                            <div className="space-y-1.5 min-w-44">
                                <InlineInput label="Email" type="email" value={editForm.email} onChange={(v) => setEditForm({ ...editForm, email: v })} />
                                <InlineInput
                                    label="Kata sandi baru (opsional)"
                                    type="password"
                                    autoComplete="new-password"
                                    minLength={8}
                                    placeholder="Sandi baru (kosongkan jika tetap)"
                                    value={editForm.password}
                                    onChange={(v) => setEditForm({ ...editForm, password: v })}
                                />
                            </div>,
                            <InlineSelect
                                label="Role"
                                value={editForm.role_id}
                                onChange={handleEditRoleChange}
                                options={roles.map((r) => ({ value: r.id, label: r.label }))}
                            />,
                            needsFacility ? (
                                <div className="space-y-1.5 min-w-44">
                                    <InlineSelect
                                        label="Fasilitas"
                                        value={editForm.fasilitas_kesehatan_id}
                                        onChange={(v) => setEditForm({ ...editForm, fasilitas_kesehatan_id: v })}
                                        options={[{ value: '', label: '-- Pilih Faskes --' }].concat(
                                            eligibleFacilities.map((f) => ({ value: f.id, label: f.nama_faskes })),
                                        )}
                                    />
                                    <InlineInput
                                        label="Jabatan"
                                        placeholder="Jabatan"
                                        value={editForm.jabatan}
                                        onChange={(v) => setEditForm({ ...editForm, jabatan: v })}
                                    />
                                </div>
                            ) : (
                                <span className="text-xs text-zinc-400 italic">Tidak butuh faskes</span>
                            ),
                            <div className="flex gap-2">
                                <IconActionButton title="Simpan" tone="emerald" onClick={() => saveEdit(u.id)}>
                                    <Save size={16} />
                                </IconActionButton>
                                <IconActionButton title="Batal" tone="zinc" onClick={() => setEditingId(null)}>
                                    <X size={16} />
                                </IconActionButton>
                            </div>,
                        ];
                    }
                    return [
                        <div>
                            <div className="font-semibold text-zinc-900 flex items-center gap-1.5">
                                <span>{u.name}</span>
                                {isSelf && <Badge className="bg-emerald-50 text-emerald-700 ring-emerald-200 text-[10px]">Anda</Badge>}
                            </div>
                            {u.no_hp && <div className="text-xs text-zinc-500">{u.no_hp}</div>}
                        </div>,
                        u.email,
                        <Badge className="bg-zinc-100 text-zinc-800 ring-zinc-200">{u.roles?.join(', ') || u.primary_role}</Badge>,
                        <div>
                            <div>{u.fasilitas?.join(', ') || '-'}</div>
                            {u.jabatan && <div className="text-xs text-zinc-500">{u.jabatan}</div>}
                        </div>,
                        <div className="flex gap-2">
                            <IconActionButton title="Edit" tone="sky" onClick={() => startEdit(u)}>
                                <Pencil size={16} />
                            </IconActionButton>
                            <IconActionButton
                                title={isSelf ? 'Akun yang sedang dipakai tidak dapat dihapus' : 'Hapus'}
                                tone="red"
                                disabled={isSelf}
                                onClick={() => setDeleteTarget(u)}
                            >
                                <Trash2 size={16} />
                            </IconActionButton>
                        </div>,
                    ];
                })}
            />
            <PaginationBar
                meta={roleData.pagination?.users}
                onPageChange={onQueryChange ? (page) => onQueryChange({ users_page: page }) : null}
            />
            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Hapus Pengguna"
                message={`Apakah Anda yakin ingin menghapus akun "${deleteTarget?.name}" (${deleteTarget?.email})? Sesi aktif pengguna ini akan langsung dicabut.`}
                confirmLabel="Ya, Hapus Akun"
                busy={deleting}
                onConfirm={confirmDestroy}
                onCancel={() => setDeleteTarget(null)}
            />
        </Panel>
    );
}

export function FacilityManagementPanel({ facilities = [], facilityTypes = [], refreshRoleData, setMessage }) {
    const types = facilityTypes.length ? facilityTypes : facilityTypeOptions;
    const [editingId, setEditingId] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [editForm, setEditForm] = useState({
        nama_faskes: '',
        jenis_faskes: '',
        no_telepon: '',
        alamat: '',
        latitude: '',
        longitude: '',
    });

    function startEdit(faskes) {
        setEditingId(faskes.id);
        setEditForm({
            nama_faskes: faskes.nama_faskes ?? '',
            jenis_faskes: faskes.jenis_faskes ?? 'rumah_sakit',
            no_telepon: faskes.no_telepon ?? '',
            alamat: faskes.alamat ?? '',
            latitude: faskes.latitude ?? '',
            longitude: faskes.longitude ?? '',
        });
    }

    function saveEdit(id) {
        apiRequest(`/api/fasilitas-kesehatan/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({
                nama_faskes: editForm.nama_faskes,
                jenis_faskes: editForm.jenis_faskes,
                no_telepon: editForm.no_telepon || null,
                alamat: editForm.alamat,
                latitude: editForm.latitude !== '' && editForm.latitude !== null ? Number(editForm.latitude) : null,
                longitude: editForm.longitude !== '' && editForm.longitude !== null ? Number(editForm.longitude) : null,
            }),
        })
            .then(() => {
                notifySuccess(setMessage, 'Mitra fasilitas berhasil diperbarui.');
                setEditingId(null);
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err));
    }

    function confirmDestroy() {
        if (!deleteTarget) return;
        setDeleting(true);
        apiRequest(`/api/fasilitas-kesehatan/${deleteTarget.id}`, { method: 'DELETE' })
            .then(() => {
                notifySuccess(setMessage, 'Mitra fasilitas berhasil dihapus.');
                setDeleteTarget(null);
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setDeleting(false));
    }

    return (
        <Panel title="Manajemen Fasilitas Kesehatan Mitra" icon={Warehouse}>
            <SimpleTable
                columns={['Nama', 'Jenis', 'No Telepon', 'Alamat & Koordinat', 'Aksi']}
                rows={facilities.map((f) => {
                    const isEditing = editingId === f.id;
                    if (isEditing) {
                        return [
                            <InlineInput label="Nama Faskes" value={editForm.nama_faskes} onChange={(v) => setEditForm({ ...editForm, nama_faskes: v })} />,
                            <InlineSelect label="Jenis Faskes" value={editForm.jenis_faskes} onChange={(v) => setEditForm({ ...editForm, jenis_faskes: v })} options={types} />,
                            <InlineInput label="No Telepon" value={editForm.no_telepon} onChange={(v) => setEditForm({ ...editForm, no_telepon: v })} />,
                            <div className="space-y-1.5 min-w-52">
                                <InlineInput label="Alamat" value={editForm.alamat} onChange={(v) => setEditForm({ ...editForm, alamat: v })} />
                                <div className="grid grid-cols-2 gap-1.5">
                                    <InlineInput
                                        label="Latitude"
                                        type="number"
                                        step="any"
                                        placeholder="Lat"
                                        value={editForm.latitude ?? ''}
                                        onChange={(v) => setEditForm({ ...editForm, latitude: v })}
                                    />
                                    <InlineInput
                                        label="Longitude"
                                        type="number"
                                        step="any"
                                        placeholder="Lng"
                                        value={editForm.longitude ?? ''}
                                        onChange={(v) => setEditForm({ ...editForm, longitude: v })}
                                    />
                                </div>
                            </div>,
                            <div className="flex gap-2">
                                <IconActionButton title="Simpan" tone="emerald" onClick={() => saveEdit(f.id)}>
                                    <Save size={16} />
                                </IconActionButton>
                                <IconActionButton title="Batal" tone="zinc" onClick={() => setEditingId(null)}>
                                    <X size={16} />
                                </IconActionButton>
                            </div>,
                        ];
                    }
                    return [
                        <span className="font-semibold text-zinc-900">{f.nama_faskes}</span>,
                        <Badge className="bg-zinc-100 text-zinc-800 ring-zinc-200">{formatFacilityType(f.jenis_faskes)}</Badge>,
                        f.no_telepon ?? '-',
                        <div>
                            <div>{f.alamat}</div>
                            {(f.latitude || f.longitude) && (
                                <div className="text-[11px] text-zinc-400">
                                    {f.latitude}, {f.longitude}
                                </div>
                            )}
                        </div>,
                        <div className="flex gap-2">
                            <IconActionButton title="Edit" tone="sky" onClick={() => startEdit(f)}>
                                <Pencil size={16} />
                            </IconActionButton>
                            <IconActionButton title="Hapus" tone="red" onClick={() => setDeleteTarget(f)}>
                                <Trash2 size={16} />
                            </IconActionButton>
                        </div>,
                    ];
                })}
            />
            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Hapus Fasilitas Kesehatan"
                message={`Hapus fasilitas kesehatan "${deleteTarget?.nama_faskes}"? Fasilitas yang memiliki data operasional tidak dapat dihapus.`}
                confirmLabel="Ya, Hapus Faskes"
                busy={deleting}
                onConfirm={confirmDestroy}
                onCancel={() => setDeleteTarget(null)}
            />
        </Panel>
    );
}

export function MasterDataPanel({ bloodTypes = [], refreshRoleData, setMessage }) {
    const [newType, setNewType] = useState({ golongan: 'A', rhesus: '+' });
    const [editingId, setEditingId] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [editForm, setEditForm] = useState({ golongan: 'A', rhesus: '+' });
    const [submitting, setSubmitting] = useState(false);

    function createBloodType(event) {
        event.preventDefault();
        setSubmitting(true);
        apiRequest('/api/golongan-darah', {
            method: 'POST',
            body: JSON.stringify(newType),
        })
            .then(() => {
                notifySuccess(setMessage, 'Golongan darah berhasil ditambahkan.');
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setSubmitting(false));
    }

    function startEdit(type) {
        setEditingId(type.id);
        setEditForm({ golongan: type.golongan, rhesus: type.rhesus });
    }

    function saveEdit(id) {
        apiRequest(`/api/golongan-darah/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(editForm),
        })
            .then(() => {
                notifySuccess(setMessage, 'Golongan darah berhasil diperbarui.');
                setEditingId(null);
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err));
    }

    function confirmDestroy() {
        if (!deleteTarget) return;
        setDeleting(true);
        apiRequest(`/api/golongan-darah/${deleteTarget.id}`, { method: 'DELETE' })
            .then(() => {
                notifySuccess(setMessage, 'Golongan darah berhasil dihapus.');
                setDeleteTarget(null);
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setDeleting(false));
    }

    return (
        <div className="space-y-6">
            <form onSubmit={createBloodType} className="p-5 sm:p-6 bg-white rounded-2xl border border-zinc-200/80 shadow-xs space-y-4 text-left">
                <div className="flex items-center gap-3 border-b border-zinc-100 pb-3.5">
                    <div className="grid size-10 place-items-center rounded-xl bg-rose-50 text-red-600 ring-1 ring-red-100 shrink-0">
                        <Plus size={19} />
                    </div>
                    <div>
                        <h3 className="text-base sm:text-lg font-extrabold text-zinc-950">Tambah Master Golongan Darah</h3>
                        <p className="text-xs text-zinc-500">Tambahkan kombinasi golongan dan rhesus jika belum tersedia.</p>
                    </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                    <Select
                        label="Golongan"
                        value={newType.golongan}
                        onChange={(v) => setNewType({ ...newType, golongan: v })}
                        options={['A', 'B', 'AB', 'O'].map((v) => ({ value: v, label: v }))}
                    />
                    <Select
                        label="Rhesus"
                        value={newType.rhesus}
                        onChange={(v) => setNewType({ ...newType, rhesus: v })}
                        options={[
                            { value: '+', label: 'Positif (+)' },
                            { value: '-', label: 'Negatif (-)' },
                        ]}
                    />
                    <button
                        disabled={submitting}
                        className="h-10 self-end rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 text-sm font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all disabled:opacity-70"
                    >
                        {submitting ? 'Menyimpan...' : 'Tambah'}
                    </button>
                </div>
            </form>

            <Panel title="Master Golongan Darah Sistem" icon={Droplets}>
                <SimpleTable
                    columns={['ID', 'Golongan', 'Rhesus', 'Label', 'Aksi']}
                    rows={bloodTypes.map((type) => {
                        if (editingId === type.id) {
                            return [
                                `#${type.id}`,
                                <InlineSelect
                                    label="Golongan"
                                    value={editForm.golongan}
                                    onChange={(v) => setEditForm({ ...editForm, golongan: v })}
                                    options={['A', 'B', 'AB', 'O'].map((v) => ({ value: v, label: v }))}
                                />,
                                <InlineSelect
                                    label="Rhesus"
                                    value={editForm.rhesus}
                                    onChange={(v) => setEditForm({ ...editForm, rhesus: v })}
                                    options={[
                                        { value: '+', label: 'Positif (+)' },
                                        { value: '-', label: 'Negatif (-)' },
                                    ]}
                                />,
                                `${editForm.golongan}${editForm.rhesus}`,
                                <div className="flex gap-2">
                                    <IconActionButton title="Simpan" tone="emerald" onClick={() => saveEdit(type.id)}>
                                        <Save size={16} />
                                    </IconActionButton>
                                    <IconActionButton title="Batal" tone="zinc" onClick={() => setEditingId(null)}>
                                        <X size={16} />
                                    </IconActionButton>
                                </div>,
                            ];
                        }

                        return [
                            `#${type.id}`,
                            type.golongan,
                            type.rhesus,
                            <Badge className="bg-red-50 text-red-700 ring-red-100">{type.label ?? `${type.golongan}${type.rhesus}`}</Badge>,
                            <div className="flex gap-2">
                                <IconActionButton title="Edit" tone="sky" onClick={() => startEdit(type)}>
                                    <Pencil size={16} />
                                </IconActionButton>
                                <IconActionButton title="Hapus" tone="red" onClick={() => setDeleteTarget(type)}>
                                    <Trash2 size={16} />
                                </IconActionButton>
                            </div>,
                        ];
                    })}
                />
            </Panel>
            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Hapus Golongan Darah"
                message={`Hapus master golongan darah "${deleteTarget?.label ?? `${deleteTarget?.golongan ?? ''}${deleteTarget?.rhesus ?? ''}`}"?`}
                confirmLabel="Ya, Hapus"
                busy={deleting}
                onConfirm={confirmDestroy}
                onCancel={() => setDeleteTarget(null)}
            />
        </div>
    );
}

export function ReportsPanel({ reports = {} }) {
    return (
        <Panel title="Statistik Operasional Sistem (Real-Time)" icon={BarChart3}>
            <div className="grid gap-4 md:grid-cols-2">
                <ReportGroupCard
                    title="Pengguna per Role"
                    items={reports.users_by_role ?? []}
                    labelKey="label"
                    valueKey="total"
                    suffix="akun"
                    toneClass="from-zinc-600 to-zinc-800"
                />
                <ReportGroupCard
                    title="Stok Darah per Fasilitas"
                    items={reports.stock_by_facility ?? []}
                    labelKey="nama_faskes"
                    valueKey="total_stok"
                    suffix="ktg"
                    toneClass="from-red-500 to-red-700"
                />
                <ReportGroupCard
                    title="Permintaan Darah per Status"
                    items={reports.requests_by_status ?? []}
                    labelKey="status"
                    valueKey="total"
                    suffix="request"
                    toneClass="from-sky-500 to-sky-700"
                />
                <ReportGroupCard
                    title="Pendonor per Status"
                    items={reports.donors_by_status ?? []}
                    labelKey="status"
                    valueKey="total"
                    suffix="orang"
                    toneClass="from-emerald-500 to-emerald-700"
                />
            </div>
        </Panel>
    );
}

export function ActivityLogPanel({ logs = [], pagination = null, queryState = {}, onQueryChange = null }) {
    return (
        <Panel title="Log Aktivitas Sistem" icon={Activity}>
            <SearchToolbar
                value={queryState.logs_search ?? ''}
                placeholder="Cari aktivitas atau nama user..."
                onSearch={onQueryChange ? (term) => onQueryChange({ logs_search: term, logs_page: 1 }) : null}
            />
            {logs.length ? (
                <div className="divide-y divide-zinc-100 text-left">
                    {logs.map((log) => (
                        <div key={log.id} className="py-3 text-sm flex flex-col sm:flex-row sm:justify-between gap-2">
                            <div>
                                <span className="font-semibold text-zinc-950">{typeof log.user === 'string' ? log.user : log.user?.name ?? 'Sistem'}</span>
                                <span className="text-zinc-600 ml-1.5">{log.aktivitas}</span>
                            </div>
                            <span className="text-xs text-zinc-400 shrink-0">{formatDateTime(log.waktu)}</span>
                        </div>
                    ))}
                </div>
            ) : (
                <EmptyState />
            )}
            <PaginationBar
                meta={pagination}
                onPageChange={onQueryChange ? (page) => onQueryChange({ logs_page: page }) : null}
            />
        </Panel>
    );
}

export function StockManagementPanel({ roleData, refreshRoleData, setMessage, queryState = {}, onQueryChange = null }) {
    const [editingId, setEditingId] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [editForm, setEditForm] = useState({ jumlah_kantong: '', lokasi_penyimpanan: '' });

    function startEdit(stok) {
        setEditingId(stok.id);
        setEditForm({ jumlah_kantong: stok.jumlah_kantong, lokasi_penyimpanan: stok.lokasi_penyimpanan ?? '' });
    }

    function saveEdit(stok) {
        apiRequest(`/api/stok-darah/${stok.id}`, {
            method: 'PATCH',
            body: JSON.stringify({
                fasilitas_kesehatan_id: stok.faskes?.id,
                golongan_darah_id: stok.golongan_darah_id,
                jumlah_kantong: Number(editForm.jumlah_kantong),
                lokasi_penyimpanan: editForm.lokasi_penyimpanan || null,
            }),
        })
            .then(() => {
                notifySuccess(setMessage, 'Stok faskes berhasil diperbarui.');
                setEditingId(null);
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err));
    }

    function confirmDestroy() {
        if (!deleteTarget) return;
        setDeleting(true);
        apiRequest(`/api/stok-darah/${deleteTarget.id}`, { method: 'DELETE' })
            .then(() => {
                notifySuccess(setMessage, 'Stok darah berhasil dihapus.');
                setDeleteTarget(null);
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setDeleting(false));
    }

    return (
        <Panel title="Kelola Persediaan Stok Darah Faskes" icon={Warehouse}>
            <SearchToolbar
                value={queryState.stocks_search ?? ''}
                placeholder="Cari faskes, golongan, atau lokasi penyimpanan..."
                onSearch={onQueryChange ? (term) => onQueryChange({ stocks_search: term, stocks_page: 1 }) : null}
            />
            <SimpleTable
                columns={['Faskes', 'Golongan', 'Jumlah Kantong', 'Lokasi Penyimpanan', 'Diperbarui', 'Aksi']}
                rows={(roleData.stocks ?? []).map((s) => {
                    const isEditing = editingId === s.id;
                    if (isEditing) {
                        return [
                            s.faskes?.nama_faskes ?? s.faskes,
                            <Badge className="bg-red-50 text-red-700 ring-red-100">{s.golongan}</Badge>,
                            <InlineInput
                                label="Jumlah Kantong"
                                type="number"
                                min="0"
                                value={editForm.jumlah_kantong}
                                onChange={(v) => setEditForm({ ...editForm, jumlah_kantong: v })}
                            />,
                            <InlineInput
                                label="Lokasi Penyimpanan"
                                value={editForm.lokasi_penyimpanan}
                                onChange={(v) => setEditForm({ ...editForm, lokasi_penyimpanan: v })}
                            />,
                            formatDateTime(s.tanggal_update),
                            <div className="flex gap-2">
                                <IconActionButton title="Simpan" tone="emerald" onClick={() => saveEdit(s)}>
                                    <Save size={16} />
                                </IconActionButton>
                                <IconActionButton title="Batal" tone="zinc" onClick={() => setEditingId(null)}>
                                    <X size={16} />
                                </IconActionButton>
                            </div>,
                        ];
                    }
                    return [
                        s.faskes?.nama_faskes ?? s.faskes,
                        <Badge className="bg-red-50 text-red-700 ring-red-100">{s.golongan}</Badge>,
                        `${s.jumlah_kantong} kantong`,
                        s.lokasi_penyimpanan ?? '-',
                        <span className="text-xs text-zinc-500">{formatDateTime(s.tanggal_update)}</span>,
                        <div className="flex gap-2">
                            <IconActionButton title="Edit" tone="sky" onClick={() => startEdit(s)}>
                                <Pencil size={16} />
                            </IconActionButton>
                            <IconActionButton title="Hapus" tone="red" onClick={() => setDeleteTarget(s)}>
                                <Trash2 size={16} />
                            </IconActionButton>
                        </div>,
                    ];
                })}
            />
            <PaginationBar
                meta={roleData.pagination?.stocks}
                onPageChange={onQueryChange ? (page) => onQueryChange({ stocks_page: page }) : null}
            />
            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Hapus Data Stok Darah"
                message={`Hapus catatan stok golongan ${deleteTarget?.golongan ?? ''} di ${deleteTarget?.faskes?.nama_faskes ?? 'fasilitas ini'}?`}
                confirmLabel="Ya, Hapus Stok"
                busy={deleting}
                onConfirm={confirmDestroy}
                onCancel={() => setDeleteTarget(null)}
            />
        </Panel>
    );
}

export function BloodBagManagementPanel({ references, roleData, refreshRoleData, setMessage, queryState = {}, onQueryChange = null }) {
    const bloodTypes = references.golongan_darah ?? [];
    const [editingId, setEditingId] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [editForm, setEditForm] = useState({
        kode_kantong: '',
        fasilitas_kesehatan_id: '',
        golongan_darah_id: '',
        tanggal_donor: '',
        tanggal_kedaluwarsa: '',
        lokasi_penyimpanan: '',
        status: 'tersedia',
    });

    function startEdit(bag) {
        setEditingId(bag.id);
        setEditForm({
            kode_kantong: bag.kode_kantong ?? '',
            fasilitas_kesehatan_id: bag.faskes?.id ?? '',
            golongan_darah_id: bag.golongan_darah_id ?? '',
            tanggal_donor: bag.tanggal_donor ?? '',
            tanggal_kedaluwarsa: bag.tanggal_kedaluwarsa ?? '',
            lokasi_penyimpanan: bag.lokasi_penyimpanan ?? '',
            status: bag.status ?? 'tersedia',
        });
    }

    function saveEdit(id) {
        apiRequest(`/api/kantong-darah/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({
                ...editForm,
                fasilitas_kesehatan_id: Number(editForm.fasilitas_kesehatan_id),
                golongan_darah_id: Number(editForm.golongan_darah_id),
                lokasi_penyimpanan: editForm.lokasi_penyimpanan || null,
            }),
        })
            .then(() => {
                notifySuccess(setMessage, 'Detail kantong darah berhasil diperbarui.');
                setEditingId(null);
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err));
    }

    function confirmDestroy() {
        if (!deleteTarget) return;
        setDeleting(true);
        apiRequest(`/api/kantong-darah/${deleteTarget.id}`, { method: 'DELETE' })
            .then(() => {
                notifySuccess(setMessage, 'Catatan kantong berhasil dihapus.');
                setDeleteTarget(null);
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setDeleting(false));
    }

    return (
        <Panel title="Manajemen Detail Kantong Darah" icon={Droplets}>
            <SearchToolbar
                value={queryState.blood_bags_search ?? ''}
                placeholder="Cari kode kantong atau lokasi..."
                onSearch={onQueryChange ? (term) => onQueryChange({ blood_bags_search: term, blood_bags_page: 1 }) : null}
            />
            <SimpleTable
                columns={['Kode Kantong', 'Golongan', 'Tanggal Donor', 'Kedaluwarsa', 'Lokasi', 'Status', 'Aksi']}
                rows={(roleData.blood_bags ?? []).map((bag) => {
                    if (editingId === bag.id) {
                        return [
                            <InlineInput label="Kode Kantong" value={editForm.kode_kantong} onChange={(v) => setEditForm({ ...editForm, kode_kantong: v })} />,
                            <InlineSelect
                                label="Golongan Darah"
                                value={editForm.golongan_darah_id}
                                onChange={(v) => setEditForm({ ...editForm, golongan_darah_id: v })}
                                options={bloodTypes.map((g) => ({ value: g.id, label: `${g.golongan}${g.rhesus}` }))}
                            />,
                            <InlineInput label="Tanggal Donor" type="date" value={editForm.tanggal_donor} onChange={(v) => setEditForm({ ...editForm, tanggal_donor: v })} />,
                            <InlineInput
                                label="Tanggal Kedaluwarsa"
                                type="date"
                                value={editForm.tanggal_kedaluwarsa}
                                onChange={(v) => setEditForm({ ...editForm, tanggal_kedaluwarsa: v })}
                            />,
                            <InlineInput
                                label="Lokasi Penyimpanan"
                                value={editForm.lokasi_penyimpanan}
                                onChange={(v) => setEditForm({ ...editForm, lokasi_penyimpanan: v })}
                            />,
                            <InlineSelect
                                label="Status"
                                value={editForm.status}
                                onChange={(v) => setEditForm({ ...editForm, status: v })}
                                options={[
                                    { value: 'tersedia', label: 'Tersedia' },
                                    { value: 'digunakan', label: 'Digunakan' },
                                    { value: 'expired', label: 'Expired' },
                                ]}
                            />,
                            <div className="flex gap-2">
                                <IconActionButton title="Simpan" tone="emerald" onClick={() => saveEdit(bag.id)}>
                                    <Save size={16} />
                                </IconActionButton>
                                <IconActionButton title="Batal" tone="zinc" onClick={() => setEditingId(null)}>
                                    <X size={16} />
                                </IconActionButton>
                            </div>,
                        ];
                    }

                    return [
                        <span className="font-mono text-xs font-bold text-zinc-900">{bag.kode_kantong}</span>,
                        <Badge className="bg-red-50 text-red-700 ring-red-100">{bag.golongan}</Badge>,
                        formatDate(bag.tanggal_donor),
                        formatDate(bag.tanggal_kedaluwarsa),
                        bag.lokasi_penyimpanan ?? '-',
                        <Badge className={bagStatusStyle[bag.status] ?? 'bg-zinc-100 text-zinc-700 ring-zinc-200'}>{bag.status}</Badge>,
                        <div className="flex gap-2">
                            <IconActionButton title="Edit" tone="sky" onClick={() => startEdit(bag)}>
                                <Pencil size={16} />
                            </IconActionButton>
                            <IconActionButton title="Hapus" tone="red" onClick={() => setDeleteTarget(bag)}>
                                <Trash2 size={16} />
                            </IconActionButton>
                        </div>,
                    ];
                })}
            />
            <PaginationBar
                meta={roleData.pagination?.blood_bags}
                onPageChange={onQueryChange ? (page) => onQueryChange({ blood_bags_page: page }) : null}
            />
            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Hapus Catatan Kantong Darah"
                message={`Hapus kantong darah "${deleteTarget?.kode_kantong}"? Jumlah stok akan otomatis disesuaikan jika statusnya masih tersedia.`}
                confirmLabel="Ya, Hapus Kantong"
                busy={deleting}
                onConfirm={confirmDestroy}
                onCancel={() => setDeleteTarget(null)}
            />
        </Panel>
    );
}

export function DonorManagementPanel({ references, roleData, refreshRoleData, setMessage, queryState = {}, onQueryChange = null }) {
    const bloodTypes = references.golongan_darah ?? [];
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({
        name: '',
        email: '',
        no_hp: '',
        nik: '',
        alamat: '',
        tanggal_lahir: '',
        jenis_kelamin: 'L',
        golongan_darah_id: '',
        berat_badan: '',
        riwayat_penyakit: '',
        status_donor: 'tersedia',
    });

    function startEdit(donor) {
        setEditingId(donor.id);
        setEditForm({
            name: donor.nama ?? '',
            email: donor.email ?? '',
            no_hp: donor.no_hp ?? '',
            nik: donor.nik ?? '',
            alamat: donor.alamat ?? '',
            tanggal_lahir: donor.tanggal_lahir ?? '',
            jenis_kelamin: donor.jenis_kelamin ?? 'L',
            golongan_darah_id: donor.golongan_darah_id ?? bloodTypes[0]?.id ?? '',
            berat_badan: donor.berat_badan ?? '',
            riwayat_penyakit: donor.riwayat_penyakit ?? '',
            status_donor: donor.status_donor ?? 'tersedia',
        });
    }

    function saveEdit(id) {
        apiRequest(`/api/pendonor/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({
                ...editForm,
                golongan_darah_id: Number(editForm.golongan_darah_id),
                berat_badan: Number(editForm.berat_badan),
                riwayat_penyakit: editForm.riwayat_penyakit || null,
            }),
        })
            .then(() => {
                notifySuccess(setMessage, 'Data pendonor berhasil diperbarui.');
                setEditingId(null);
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err));
    }

    return (
        <Panel title="Database & Verifikasi Pendonor Terdaftar" icon={Users}>
            <SearchToolbar
                value={queryState.donors_search ?? ''}
                placeholder="Cari nama, email, NIK, atau alamat pendonor..."
                onSearch={onQueryChange ? (term) => onQueryChange({ donors_search: term, donors_page: 1 }) : null}
            />
            <SimpleTable
                columns={['Nama & Email', 'Golongan & Fisik', 'NIK & Alamat', 'Donor Terakhir', 'Status', 'Kontak HP', 'Aksi']}
                rows={(roleData.donors ?? []).map((donor) => {
                    if (editingId === donor.id) {
                        return [
                            <div className="space-y-1.5 min-w-44">
                                <InlineInput label="Nama" value={editForm.name} onChange={(v) => setEditForm({ ...editForm, name: v })} />
                                <InlineInput label="Email" type="email" value={editForm.email} onChange={(v) => setEditForm({ ...editForm, email: v })} />
                            </div>,
                            <div className="space-y-1.5 min-w-32">
                                <InlineSelect
                                    label="Golongan"
                                    value={editForm.golongan_darah_id}
                                    onChange={(v) => setEditForm({ ...editForm, golongan_darah_id: v })}
                                    options={bloodTypes.map((g) => ({ value: g.id, label: `${g.golongan}${g.rhesus}` }))}
                                />
                                <div className="grid grid-cols-2 gap-1">
                                    <InlineSelect
                                        label="JK"
                                        value={editForm.jenis_kelamin}
                                        onChange={(v) => setEditForm({ ...editForm, jenis_kelamin: v })}
                                        options={[
                                            { value: 'L', label: 'L' },
                                            { value: 'P', label: 'P' },
                                        ]}
                                    />
                                    <InlineInput
                                        label="BB"
                                        type="number"
                                        min="30"
                                        step="0.1"
                                        value={editForm.berat_badan}
                                        onChange={(v) => setEditForm({ ...editForm, berat_badan: v })}
                                    />
                                </div>
                            </div>,
                            <div className="space-y-1.5 min-w-44">
                                <InlineInput
                                    label="NIK"
                                    inputMode="numeric"
                                    maxLength={16}
                                    value={editForm.nik}
                                    onChange={(v) => setEditForm({ ...editForm, nik: v.replace(/\D/g, '').slice(0, 16) })}
                                />
                                <InlineInput label="Alamat" value={editForm.alamat} onChange={(v) => setEditForm({ ...editForm, alamat: v })} />
                                <InlineInput
                                    label="Riwayat Penyakit"
                                    placeholder="Riwayat penyakit"
                                    value={editForm.riwayat_penyakit}
                                    onChange={(v) => setEditForm({ ...editForm, riwayat_penyakit: v })}
                                />
                            </div>,
                            <InlineInput
                                label="Tanggal Lahir"
                                type="date"
                                max={new Date().toISOString().slice(0, 10)}
                                value={editForm.tanggal_lahir}
                                onChange={(v) => setEditForm({ ...editForm, tanggal_lahir: v })}
                            />,
                            <InlineSelect
                                label="Status Donor"
                                value={editForm.status_donor}
                                onChange={(v) => setEditForm({ ...editForm, status_donor: v })}
                                options={donorStatusOptions}
                            />,
                            <InlineInput label="No HP" value={editForm.no_hp} onChange={(v) => setEditForm({ ...editForm, no_hp: v })} />,
                            <div className="flex gap-2">
                                <IconActionButton title="Simpan" tone="emerald" onClick={() => saveEdit(donor.id)}>
                                    <Save size={16} />
                                </IconActionButton>
                                <IconActionButton title="Batal" tone="zinc" onClick={() => setEditingId(null)}>
                                    <X size={16} />
                                </IconActionButton>
                            </div>,
                        ];
                    }

                    return [
                        <div>
                            <div className="font-semibold text-zinc-900">{donor.nama ?? donor.user?.name}</div>
                            <div className="text-xs text-zinc-500">{donor.email ?? '-'}</div>
                        </div>,
                        <div className="space-y-1">
                            <Badge className="bg-red-50 text-red-700 ring-red-100">{donor.golongan}</Badge>
                            <div className="text-xs text-zinc-500">
                                {donor.jenis_kelamin} • {donor.berat_badan ? `${donor.berat_badan} kg` : '-'}
                            </div>
                        </div>,
                        <div>
                            <div className="text-xs font-mono text-zinc-600">{donor.nik ?? '-'}</div>
                            <div className="text-xs text-zinc-700">{donor.alamat ?? donor.kota}</div>
                        </div>,
                        donor.tanggal_donor_terakhir ? formatDate(donor.tanggal_donor_terakhir) : '-',
                        <Badge className={donorStatusStyle[donor.status_donor] ?? 'bg-zinc-100 text-zinc-700 ring-zinc-200'}>
                            {formatDonorStatus(donor.status_donor)}
                        </Badge>,
                        donor.no_hp ?? donor.user?.no_hp ?? '-',
                        <IconActionButton title="Edit / Verifikasi" tone="sky" onClick={() => startEdit(donor)}>
                            <Pencil size={16} />
                        </IconActionButton>,
                    ];
                })}
            />
            <PaginationBar
                meta={roleData.pagination?.donors}
                onPageChange={onQueryChange ? (page) => onQueryChange({ donors_page: page }) : null}
            />
        </Panel>
    );
}

const nextActionsByStatus = {
    menunggu: [
        { status: 'diproses', label: 'Proses', tone: 'bg-sky-600 hover:bg-sky-700 text-white' },
        { status: 'diterima', label: 'Terima', tone: 'bg-teal-600 hover:bg-teal-700 text-white' },
        { status: 'selesai', label: 'Selesai', tone: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
        { status: 'ditolak', label: 'Tolak', tone: 'bg-red-600 hover:bg-red-700 text-white' },
    ],
    diproses: [
        { status: 'diterima', label: 'Terima', tone: 'bg-teal-600 hover:bg-teal-700 text-white' },
        { status: 'selesai', label: 'Selesai', tone: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
        { status: 'ditolak', label: 'Tolak', tone: 'bg-red-600 hover:bg-red-700 text-white' },
    ],
    diterima: [
        { status: 'selesai', label: 'Selesai', tone: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
        { status: 'ditolak', label: 'Tolak', tone: 'bg-red-600 hover:bg-red-700 text-white' },
    ],
};

export function RequestManagementPanel({ roleData, refreshRoleData, setMessage, className = '', queryState = {}, onQueryChange = null }) {
    const [notesById, setNotesById] = useState({});

    function processRequest(req, status) {
        const catatan = notesById[req.id] !== undefined ? notesById[req.id] : req.catatan;
        apiRequest(`/api/permintaan-darah/${req.id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status, catatan: catatan || null }),
        })
            .then(() => {
                notifySuccess(setMessage, `Permintaan #${req.id} berhasil diupdate ke status: ${status}.`);
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err));
    }

    return (
        <Panel title="Kelola Permintaan Darah Masuk" icon={ClipboardList} className={className}>
            <SearchToolbar
                value={queryState.requests_search ?? ''}
                placeholder="Cari pasien, RM, diagnosa, atau faskes..."
                onSearch={onQueryChange ? (term) => onQueryChange({ requests_search: term, requests_page: 1 }) : null}
            />
            <SimpleTable
                columns={['Pasien & Klinis', 'Faskes Peminta', 'Golongan', 'Jumlah', 'Urgensi', 'Status', 'Tindakan']}
                rows={(roleData.requests ?? []).map((req) => {
                    const actions = nextActionsByStatus[req.status] ?? [];
                    return [
                        <div>
                            <div className="font-semibold text-zinc-900">{req.nama_pasien}</div>
                            <div className="text-xs text-zinc-500">
                                {req.nomor_rekam_medis ?? '-'} • {req.ruang_perawatan ?? '-'}
                            </div>
                            {req.diagnosa && <div className="text-xs text-zinc-600">{req.diagnosa}</div>}
                        </div>,
                        req.faskes?.nama_faskes ?? req.faskes,
                        <Badge className="bg-red-50 text-red-700 ring-red-100">{req.golongan}</Badge>,
                        `${req.jumlah_kantong} Kantong`,
                        <Badge className={urgencyStyle[req.tingkat_urgensi]}>{req.tingkat_urgensi}</Badge>,
                        <Badge className={statusStyle[req.status]}>{req.status}</Badge>,
                        actions.length ? (
                            <div className="space-y-2 min-w-48">
                                <InlineInput
                                    label="Catatan proses"
                                    placeholder="Catatan (opsional)"
                                    value={notesById[req.id] ?? req.catatan ?? ''}
                                    onChange={(v) => setNotesById((current) => ({ ...current, [req.id]: v }))}
                                />
                                <div className="flex flex-wrap gap-1.5">
                                    {actions.map((action) => (
                                        <button
                                            key={action.status}
                                            type="button"
                                            onClick={() => processRequest(req, action.status)}
                                            className={`px-2 py-1 rounded font-bold text-xs transition-colors ${action.tone}`}
                                        >
                                            {action.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <span className="text-xs text-zinc-500">{req.catatan || '-'}</span>
                        ),
                    ];
                })}
            />
            <PaginationBar
                meta={roleData.pagination?.requests}
                onPageChange={onQueryChange ? (page) => onQueryChange({ requests_page: page }) : null}
            />
        </Panel>
    );
}

export function PmiReportsPanel({ reports = {} }) {
    return (
        <Panel title="Laporan Operasional UDD PMI (Real-Time)" icon={BarChart3}>
            <div className="grid gap-4 md:grid-cols-2">
                <ReportGroupCard
                    title="Stok Darah PMI per Golongan"
                    items={reports.stock_by_blood_type ?? []}
                    labelKey="label"
                    valueKey="total"
                    suffix="ktg"
                    toneClass="from-red-500 to-red-700"
                />
                <ReportGroupCard
                    title="Kantong Darah PMI per Status"
                    items={reports.bag_by_status ?? []}
                    labelKey="status"
                    valueKey="total"
                    suffix="kantong"
                    toneClass="from-emerald-500 to-emerald-700"
                />
                <ReportGroupCard
                    title="Permintaan Masuk per Status"
                    items={reports.requests_by_status ?? []}
                    labelKey="status"
                    valueKey="total"
                    suffix="request"
                    toneClass="from-sky-500 to-sky-700"
                />
                <ReportGroupCard
                    title="Distribusi Selesai per Golongan"
                    items={reports.distribution_by_blood_type ?? []}
                    labelKey="label"
                    valueKey="total"
                    suffix="ktg"
                    toneClass="from-amber-500 to-amber-700"
                />
            </div>
        </Panel>
    );
}

export function FaskesRequestHistoryPanel({ references, roleData, refreshRoleData, setMessage, queryState = {}, onQueryChange = null }) {
    const bloodTypes = references.golongan_darah ?? [];
    const [editingId, setEditingId] = useState(null);
    const [cancelTarget, setCancelTarget] = useState(null);
    const [cancelling, setCancelling] = useState(false);
    const [editForm, setEditForm] = useState({
        fasilitas_kesehatan_id: '',
        nama_pasien: '',
        nomor_rekam_medis: '',
        ruang_perawatan: '',
        diagnosa: '',
        golongan_darah_id: '',
        jumlah_kantong: 1,
        tingkat_urgensi: 'sedang',
        catatan: '',
    });

    function startEdit(req) {
        setEditingId(req.id);
        setEditForm({
            fasilitas_kesehatan_id: req.faskes?.id ?? roleData.user?.fasilitas_kesehatan?.[0]?.id ?? '',
            nama_pasien: req.nama_pasien ?? '',
            nomor_rekam_medis: req.nomor_rekam_medis ?? '',
            ruang_perawatan: req.ruang_perawatan ?? '',
            diagnosa: req.diagnosa ?? '',
            golongan_darah_id: req.golongan_darah_id ?? bloodTypes[0]?.id ?? '',
            jumlah_kantong: req.jumlah_kantong ?? 1,
            tingkat_urgensi: req.tingkat_urgensi ?? 'sedang',
            catatan: req.catatan ?? '',
        });
    }

    function saveEdit(id) {
        apiRequest(`/api/permintaan-darah/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({
                ...editForm,
                fasilitas_kesehatan_id: Number(editForm.fasilitas_kesehatan_id),
                golongan_darah_id: Number(editForm.golongan_darah_id),
                jumlah_kantong: Number(editForm.jumlah_kantong),
                nomor_rekam_medis: editForm.nomor_rekam_medis || null,
                ruang_perawatan: editForm.ruang_perawatan || null,
                diagnosa: editForm.diagnosa || null,
                catatan: editForm.catatan || null,
            }),
        })
            .then(() => {
                notifySuccess(setMessage, 'Permintaan darah berhasil diperbarui.');
                setEditingId(null);
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err));
    }

    function confirmCancelRequest() {
        if (!cancelTarget) return;
        setCancelling(true);
        apiRequest(`/api/permintaan-darah/${cancelTarget.id}/cancel`, {
            method: 'PATCH',
            body: JSON.stringify({ catatan: 'Dibatalkan oleh admin faskes.' }),
        })
            .then(() => {
                notifySuccess(setMessage, 'Permintaan darah berhasil dibatalkan.');
                setCancelTarget(null);
                refreshRoleData();
            })
            .catch((err) => notifyError(setMessage, err))
            .finally(() => setCancelling(false));
    }

    return (
        <Panel title="Riwayat Pengajuan Permintaan Darah" icon={ClipboardList}>
            <SearchToolbar
                value={queryState.requests_search ?? ''}
                placeholder="Cari nama pasien, RM, atau diagnosa..."
                onSearch={onQueryChange ? (term) => onQueryChange({ requests_search: term, requests_page: 1 }) : null}
            />
            <SimpleTable
                columns={['Pasien & Diagnosa', 'RM / Ruangan', 'Darah', 'Urgensi', 'Status & Catatan', 'Tanggal', 'Aksi']}
                rows={(roleData.requests ?? []).map((req) => {
                    if (editingId === req.id) {
                        return [
                            <div className="space-y-1.5 min-w-40">
                                <InlineInput label="Nama Pasien" value={editForm.nama_pasien} onChange={(v) => setEditForm({ ...editForm, nama_pasien: v })} />
                                <InlineInput label="Diagnosa" placeholder="Diagnosa" value={editForm.diagnosa} onChange={(v) => setEditForm({ ...editForm, diagnosa: v })} />
                            </div>,
                            <div className="space-y-1.5 min-w-36">
                                <InlineInput
                                    label="No RM"
                                    placeholder="No RM"
                                    value={editForm.nomor_rekam_medis}
                                    onChange={(v) => setEditForm({ ...editForm, nomor_rekam_medis: v })}
                                />
                                <InlineInput
                                    label="Ruang"
                                    placeholder="Ruang"
                                    value={editForm.ruang_perawatan}
                                    onChange={(v) => setEditForm({ ...editForm, ruang_perawatan: v })}
                                />
                            </div>,
                            <div className="space-y-1.5 min-w-28">
                                <InlineSelect
                                    label="Golongan Darah"
                                    value={editForm.golongan_darah_id}
                                    onChange={(v) => setEditForm({ ...editForm, golongan_darah_id: v })}
                                    options={bloodTypes.map((g) => ({ value: g.id, label: `${g.golongan}${g.rhesus}` }))}
                                />
                                <InlineInput
                                    label="Jumlah"
                                    type="number"
                                    min="1"
                                    value={editForm.jumlah_kantong}
                                    onChange={(v) => setEditForm({ ...editForm, jumlah_kantong: v })}
                                />
                            </div>,
                            <InlineSelect
                                label="Urgensi"
                                value={editForm.tingkat_urgensi}
                                onChange={(v) => setEditForm({ ...editForm, tingkat_urgensi: v })}
                                options={[
                                    { value: 'rendah', label: 'Rendah' },
                                    { value: 'sedang', label: 'Sedang' },
                                    { value: 'darurat', label: 'Darurat' },
                                ]}
                            />,
                            <InlineInput label="Catatan" placeholder="Catatan" value={editForm.catatan} onChange={(v) => setEditForm({ ...editForm, catatan: v })} />,
                            <span className="text-xs text-zinc-500">{formatDateTime(req.tanggal_permintaan)}</span>,
                            <div className="flex gap-2">
                                <IconActionButton title="Simpan" tone="emerald" onClick={() => saveEdit(req.id)}>
                                    <Save size={16} />
                                </IconActionButton>
                                <IconActionButton title="Batal Edit" tone="zinc" onClick={() => setEditingId(null)}>
                                    <X size={16} />
                                </IconActionButton>
                            </div>,
                        ];
                    }

                    return [
                        <div>
                            <div className="font-semibold text-zinc-900">{req.nama_pasien}</div>
                            {req.diagnosa && <div className="text-xs text-zinc-500">{req.diagnosa}</div>}
                        </div>,
                        `${req.nomor_rekam_medis ?? '-'} / ${req.ruang_perawatan ?? '-'}`,
                        `${req.golongan} / ${req.jumlah_kantong} Ktg`,
                        <Badge className={urgencyStyle[req.tingkat_urgensi]}>{req.tingkat_urgensi}</Badge>,
                        <div className="space-y-1">
                            <Badge className={statusStyle[req.status]}>{req.status}</Badge>
                            {req.catatan && <div className="text-xs text-zinc-500">{req.catatan}</div>}
                        </div>,
                        <span className="text-xs text-zinc-500">{formatDateTime(req.tanggal_permintaan)}</span>,
                        req.status === 'menunggu' ? (
                            <div className="flex gap-2">
                                <IconActionButton title="Edit Permintaan" tone="sky" onClick={() => startEdit(req)}>
                                    <Pencil size={16} />
                                </IconActionButton>
                                <button
                                    type="button"
                                    onClick={() => setCancelTarget(req)}
                                    className="px-2.5 py-1 rounded bg-red-100 text-red-700 border border-red-200 font-bold text-xs hover:bg-red-200 transition-colors"
                                >
                                    Batal
                                </button>
                            </div>
                        ) : (
                            '-'
                        ),
                    ];
                })}
            />
            <PaginationBar
                meta={roleData.pagination?.requests}
                onPageChange={onQueryChange ? (page) => onQueryChange({ requests_page: page }) : null}
            />
            <ConfirmModal
                open={Boolean(cancelTarget)}
                title="Batalkan Permintaan Darah"
                message={`Batalkan permintaan darah untuk pasien "${cancelTarget?.nama_pasien}" (${cancelTarget?.golongan} • ${cancelTarget?.jumlah_kantong} kantong)?`}
                confirmLabel="Ya, Batalkan"
                tone="amber"
                busy={cancelling}
                onConfirm={confirmCancelRequest}
                onCancel={() => setCancelTarget(null)}
            />
        </Panel>
    );
}

export function FaskesReportsPanel({ reports = {} }) {
    return (
        <Panel title="Laporan Kinerja Fasilitas Kesehatan (Real-Time)" icon={BarChart3}>
            <div className="grid gap-4 md:grid-cols-2">
                <ReportGroupCard
                    title="Stok Lokal per Golongan"
                    items={reports.local_stock_by_blood_type ?? []}
                    labelKey="label"
                    valueKey="total"
                    suffix="ktg"
                    toneClass="from-red-500 to-red-700"
                />
                <ReportGroupCard
                    title="Permintaan per Status"
                    items={reports.requests_by_status ?? []}
                    labelKey="status"
                    valueKey="total"
                    suffix="request"
                    toneClass="from-emerald-500 to-emerald-700"
                />
                <ReportGroupCard
                    title="Permintaan per Tingkat Urgensi"
                    items={reports.requests_by_urgency ?? []}
                    labelKey="urgensi"
                    valueKey="total"
                    suffix="request"
                    toneClass="from-amber-500 to-amber-700"
                />
                <ReportGroupCard
                    title="Total Kantong Diminta per Golongan"
                    items={reports.requested_bags_by_blood_type ?? []}
                    labelKey="label"
                    valueKey="total"
                    suffix="ktg"
                    toneClass="from-sky-500 to-sky-700"
                />
            </div>
        </Panel>
    );
}

export function DonorSearchPanel() {
    const [query, setQuery] = useState({ golongan: '', rhesus: '', lokasi: '' });
    const [results, setResults] = useState([]);
    const [searched, setSearched] = useState(false);
    const [searching, setSearching] = useState(false);
    const [error, setError] = useState('');

    function submit(event) {
        event.preventDefault();
        setSearching(true);
        setError('');
        const params = new URLSearchParams();
        if (query.golongan) params.set('golongan', query.golongan);
        if (query.rhesus) params.set('rhesus', query.rhesus);
        if (query.lokasi.trim()) params.set('lokasi', query.lokasi.trim());

        apiRequest(`/api/pendonor/search?${params.toString()}`)
            .then((payload) => {
                setResults(payload.data ?? []);
                setSearched(true);
            })
            .catch((err) => setError(err.message))
            .finally(() => setSearching(false));
    }

    return (
        <Panel
            title="Cari Pendonor Cocok"
            subtitle="Temukan pendonor aktif sesuai golongan darah dan wilayah tanpa menampilkan kontak pribadi."
            icon={Users}
        >
            <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_1fr_1.4fr_auto] text-left">
                <Select
                    label="Golongan"
                    value={query.golongan}
                    onChange={(value) => setQuery({ ...query, golongan: value })}
                    options={[{ value: '', label: 'Semua' }, ...['A', 'B', 'AB', 'O'].map((value) => ({ value, label: value }))]}
                />
                <Select
                    label="Rhesus"
                    value={query.rhesus}
                    onChange={(value) => setQuery({ ...query, rhesus: value })}
                    options={[
                        { value: '', label: 'Semua' },
                        { value: '+', label: 'Positif (+)' },
                        { value: '-', label: 'Negatif (-)' },
                    ]}
                />
                <Field label="Lokasi / Kota" placeholder="Contoh: Semarang" value={query.lokasi} onChange={(value) => setQuery({ ...query, lokasi: value })} />
                <button
                    type="submit"
                    disabled={searching}
                    className="inline-flex h-10 self-end items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 text-sm font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all disabled:opacity-70"
                >
                    <Search size={15} />
                    {searching ? 'Mencari...' : 'Cari'}
                </button>
            </form>
            {error && <div className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700 border border-red-200">{error}</div>}
            <div className="mt-5 space-y-2.5 text-left">
                {results.length ? (
                    results.map((donor) => (
                        <div
                            key={donor.id}
                            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200/80 bg-zinc-50/40 p-3.5 hover:border-red-200 hover:bg-rose-50/20 transition-all"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-rose-50 to-red-100/80 text-sm font-black text-red-700 ring-1 ring-red-200/70 shrink-0">
                                    {donor.golongan}
                                </div>
                                <div className="min-w-0">
                                    <div className="font-bold text-zinc-950 truncate">{donor.nama}</div>
                                    <div className="mt-0.5 text-xs text-zinc-500">
                                        {donor.kota ?? '-'} • {donor.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                                        {donor.tanggal_donor_terakhir ? ` • Donor terakhir ${formatDate(donor.tanggal_donor_terakhir)}` : ''}
                                    </div>
                                </div>
                            </div>
                            <Badge className={donorStatusStyle[donor.status_donor] ?? 'bg-zinc-100 text-zinc-700 ring-zinc-200'}>
                                {formatDonorStatus(donor.status_donor)}
                            </Badge>
                        </div>
                    ))
                ) : (
                    <EmptyState
                        message={
                            searched
                                ? 'Tidak ditemukan pendonor yang cocok dengan kriteria tersebut.'
                                : 'Klik tombol Cari untuk menampilkan daftar pendonor aktif.'
                        }
                    />
                )}
            </div>
        </Panel>
    );
}

export function StockSearchPanel() {
    const [query, setQuery] = useState({ golongan: '', rhesus: '', jumlah_kantong: 1, latitude: '', longitude: '' });
    const [results, setResults] = useState([]);
    const [searched, setSearched] = useState(false);
    const [searching, setSearching] = useState(false);
    const [error, setError] = useState('');

    function runSearch(nextQuery = query) {
        setSearching(true);
        setError('');
        const params = new URLSearchParams();
        if (nextQuery.golongan) params.set('golongan', nextQuery.golongan);
        if (nextQuery.rhesus) params.set('rhesus', nextQuery.rhesus);
        if (nextQuery.jumlah_kantong) params.set('jumlah_kantong', nextQuery.jumlah_kantong);
        if (nextQuery.latitude !== '' && nextQuery.longitude !== '') {
            params.set('latitude', nextQuery.latitude);
            params.set('longitude', nextQuery.longitude);
        }

        apiRequest(`/api/stok-darah/search?${params.toString()}`)
            .then((payload) => {
                setResults(payload.data ?? []);
                setSearched(true);
            })
            .catch((err) => setError(err.message))
            .finally(() => setSearching(false));
    }

    function submit(event) {
        event.preventDefault();
        runSearch(query);
    }

    function useCurrentLocation() {
        if (!navigator.geolocation) {
            setError('Browser tidak mendukung geolokasi.');
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const updated = {
                    ...query,
                    latitude: pos.coords.latitude.toFixed(6),
                    longitude: pos.coords.longitude.toFixed(6),
                };
                setQuery(updated);
                runSearch(updated);
            },
            () => setError('Akses lokasi ditolak atau tidak tersedia.'),
        );
    }

    return (
        <Panel
            title="Cari Stok Darah Faskes Terdekat"
            subtitle="Filter ketersediaan stok menurut golongan darah, jumlah kantong, dan jarak lokasi."
            icon={Warehouse}
        >
            <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] text-left">
                <Select
                    label="Golongan"
                    value={query.golongan}
                    onChange={(value) => setQuery({ ...query, golongan: value })}
                    options={[{ value: '', label: 'Semua' }, ...['A', 'B', 'AB', 'O'].map((value) => ({ value, label: value }))]}
                />
                <Select
                    label="Rhesus"
                    value={query.rhesus}
                    onChange={(value) => setQuery({ ...query, rhesus: value })}
                    options={[
                        { value: '', label: 'Semua' },
                        { value: '+', label: 'Positif (+)' },
                        { value: '-', label: 'Negatif (-)' },
                    ]}
                />
                <Field
                    label="Kebutuhan Kantong"
                    type="number"
                    min="1"
                    value={query.jumlah_kantong}
                    onChange={(value) => setQuery({ ...query, jumlah_kantong: value })}
                />
                <button
                    type="submit"
                    disabled={searching}
                    className="inline-flex h-10 self-end items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 text-sm font-bold text-white shadow-sm shadow-red-600/20 hover:from-red-700 hover:to-rose-700 transition-all disabled:opacity-70"
                >
                    <Search size={15} />
                    {searching ? 'Mencari...' : 'Cari'}
                </button>
            </form>
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
                <button
                    type="button"
                    onClick={useCurrentLocation}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 font-bold text-zinc-700 hover:border-red-200 hover:bg-rose-50/40 hover:text-red-700 transition-all"
                >
                    <MapPin size={14} className="text-red-500" />
                    Urutkan dari lokasi saya
                </button>
                {query.latitude && query.longitude && (
                    <span className="rounded-full bg-teal-50 px-3 py-1 font-bold text-teal-700 ring-1 ring-teal-200/70 tabular-nums">
                        GPS aktif: {query.latitude}, {query.longitude}
                    </span>
                )}
            </div>
            {error && <div className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700 border border-red-200">{error}</div>}
            <div className="mt-5 space-y-2.5">
                {results.length ? (
                    results.map((stock) => (
                        <div
                            key={`${stock.id}-${stock.golongan}`}
                            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200/80 bg-zinc-50/40 p-4 hover:border-red-200 hover:bg-rose-50/20 transition-all text-left"
                        >
                            <div className="flex items-start gap-3 min-w-0">
                                <div className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-rose-50 to-red-100/80 text-sm font-black text-red-700 ring-1 ring-red-200/70 shrink-0">
                                    {stock.golongan}
                                </div>
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2 font-bold text-zinc-950">
                                        <span className="truncate">{stock.faskes?.nama_faskes ?? stock.faskes}</span>
                                        {stock.jarak_km !== null && stock.jarak_km !== undefined && (
                                            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-extrabold text-teal-700 ring-1 ring-teal-200/70 tabular-nums">
                                                {stock.jarak_km} km
                                            </span>
                                        )}
                                    </div>
                                    <div className="mt-0.5 text-xs text-zinc-500">
                                        {stock.faskes?.alamat ?? ''} {stock.lokasi_penyimpanan ? `• ${stock.lokasi_penyimpanan}` : ''}
                                    </div>
                                    {stock.faskes?.no_telepon && (
                                        <a
                                            href={`tel:${stock.faskes.no_telepon.replace(/[^0-9+]/g, '')}`}
                                            className="inline-flex items-center gap-1 text-xs text-zinc-700 hover:text-red-600 font-bold mt-1"
                                        >
                                            <Phone size={11} /> {stock.faskes.no_telepon}
                                        </a>
                                    )}
                                </div>
                            </div>
                            <div className="text-right shrink-0">
                                <div className="text-xl font-black text-zinc-950 tabular-nums">{stock.jumlah_kantong}</div>
                                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">kantong</div>
                            </div>
                        </div>
                    ))
                ) : (
                    <EmptyState
                        message={
                            searched
                                ? 'Tidak ada fasilitas dengan stok memenuhi kriteria tersebut.'
                                : 'Gunakan pencarian di atas untuk melihat stok darah tersedia.'
                        }
                    />
                )}
            </div>
        </Panel>
    );
}
