export const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ?? '';
export const appEnv = document.querySelector('meta[name="app-env"]')?.getAttribute('content') ?? 'production';
export const isLocalDemoEnv = ['local', 'testing'].includes(appEnv);

export function apiRequest(url, options = {}) {
    const method = (options.method ?? 'GET').toUpperCase();
    const headers = {
        Accept: 'application/json',
        ...options.headers,
    };

    if (method !== 'GET') {
        headers['Content-Type'] = headers['Content-Type'] ?? 'application/json';
        headers['X-CSRF-TOKEN'] = csrfToken;
    }

    return fetch(url, {
        ...options,
        method,
        headers,
    }).then(async (response) => {
        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
            const firstFieldError = payload.errors ? Object.values(payload.errors)?.[0]?.[0] : null;
            throw new Error(firstFieldError ?? payload.message ?? 'Terjadi kesalahan pada server.');
        }

        return payload;
    });
}

export function notifySuccess(setMessage, text) {
    setMessage?.({ type: 'success', text });
}

export function notifyError(setMessage, error) {
    setMessage?.({ type: 'error', text: error?.message ?? String(error ?? 'Terjadi kesalahan.') });
}

export function formatDateTime(value) {
    if (!value) return '-';

    return new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(new Date(value));
}

export function formatDate(value) {
    if (!value) return '-';

    return new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
    }).format(new Date(value));
}

export const urgencyStyle = {
    rendah: 'bg-sky-50 text-sky-700 ring-sky-200',
    sedang: 'bg-amber-50 text-amber-800 ring-amber-200',
    darurat: 'bg-red-50 text-red-700 ring-red-200',
};

export const statusStyle = {
    menunggu: 'bg-zinc-100 text-zinc-700 ring-zinc-200',
    diproses: 'bg-sky-50 text-sky-700 ring-sky-200',
    diterima: 'bg-teal-50 text-teal-700 ring-teal-200',
    ditolak: 'bg-red-50 text-red-700 ring-red-200',
    selesai: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

export const bagStatusStyle = {
    tersedia: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    digunakan: 'bg-sky-50 text-sky-700 ring-sky-200',
    expired: 'bg-red-50 text-red-700 ring-red-200',
};

export const donorStatusStyle = {
    tersedia: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    tidak_tersedia: 'bg-zinc-100 text-zinc-700 ring-zinc-200',
    menunggu_verifikasi: 'bg-amber-50 text-amber-800 ring-amber-200',
    sedang_donor: 'bg-sky-50 text-sky-700 ring-sky-200',
    tidak_layak_sementara: 'bg-red-50 text-red-700 ring-red-200',
};

export const donorStatusOptions = [
    { value: 'tersedia', label: 'Tersedia' },
    { value: 'tidak_tersedia', label: 'Tidak tersedia' },
    { value: 'menunggu_verifikasi', label: 'Menunggu verifikasi' },
    { value: 'sedang_donor', label: 'Sedang donor' },
    { value: 'tidak_layak_sementara', label: 'Tidak layak sementara' },
];

export const facilityTypeOptions = [
    { value: 'pmi', label: 'PMI' },
    { value: 'rumah_sakit', label: 'Rumah Sakit' },
    { value: 'puskesmas', label: 'Puskesmas' },
    { value: 'klinik', label: 'Klinik' },
];

export const facilityTypeLabel = {
    pmi: 'PMI',
    rumah_sakit: 'Rumah sakit',
    puskesmas: 'Puskesmas',
    klinik: 'Klinik',
};

export function formatFacilityType(type) {
    return facilityTypeLabel[type] ?? String(type ?? '-').replace('_', ' ');
}

export function formatDonorStatus(status) {
    return donorStatusOptions.find((option) => option.value === status)?.label ?? String(status ?? '-').replaceAll('_', ' ');
}

export function filterFacilitiesForRole(roleName, facilities = []) {
    if (roleName === 'admin_pmi') {
        return facilities.filter((facility) => facility.jenis_faskes === 'pmi');
    }

    if (roleName === 'admin_faskes') {
        return facilities.filter((facility) => ['rumah_sakit', 'puskesmas', 'klinik'].includes(facility.jenis_faskes));
    }

    return [];
}

export function addDaysToDateString(dateStr, days) {
    if (!dateStr) return '';
    const date = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(date.getTime())) return '';
    date.setDate(date.getDate() + days);
    return date.toISOString().slice(0, 10);
}
