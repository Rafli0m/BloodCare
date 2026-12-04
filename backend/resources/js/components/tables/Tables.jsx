import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ClipboardList, Search, Warehouse, X } from 'lucide-react';
import { Badge, EmptyState, Panel } from '../ui/Base';
import { formatDateTime, statusStyle, urgencyStyle } from '../../lib/api';

export function SearchToolbar({ value = '', placeholder = 'Cari data...', onSearch }) {
    const [term, setTerm] = useState(value);

    useEffect(() => {
        setTerm(value);
    }, [value]);

    if (!onSearch) return null;

    function submit(event) {
        event.preventDefault();
        onSearch(term.trim());
    }

    function clearSearch() {
        setTerm('');
        onSearch('');
    }

    return (
        <form onSubmit={submit} className="mb-4 flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-48">
                <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                    type="search"
                    value={term}
                    placeholder={placeholder}
                    onChange={(e) => {
                        setTerm(e.target.value);
                        if (e.target.value === '') onSearch('');
                    }}
                    className="h-10 w-full rounded-xl border border-zinc-200/90 bg-zinc-50/60 pl-9 pr-9 text-sm text-zinc-950 placeholder:text-zinc-400 outline-none focus:bg-white focus:border-red-500 focus:ring-4 focus:ring-red-500/10 transition-all"
                />
                {term && (
                    <button
                        type="button"
                        aria-label="Bersihkan pencarian"
                        onClick={clearSearch}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                    >
                        <X size={14} />
                    </button>
                )}
            </div>
            <button
                type="submit"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-zinc-900 px-4 text-xs font-bold text-white shadow-xs hover:bg-zinc-800 transition-colors"
            >
                <Search size={14} /> Cari
            </button>
        </form>
    );
}

export function PaginationBar({ meta, onPageChange }) {
    if (!meta || meta.last_page <= 1 || !onPageChange) return null;

    return (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 text-xs text-zinc-500">
            <span className="tabular-nums">
                Halaman <strong className="text-zinc-900">{meta.current_page}</strong> dari <strong className="text-zinc-900">{meta.last_page}</strong> •{' '}
                <strong className="text-zinc-900">{meta.total}</strong> data
            </span>
            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    disabled={meta.current_page <= 1}
                    onClick={() => onPageChange(meta.current_page - 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 font-bold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 transition-colors"
                >
                    <ChevronLeft size={14} /> Sebelumnya
                </button>
                <button
                    type="button"
                    disabled={meta.current_page >= meta.last_page}
                    onClick={() => onPageChange(meta.current_page + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 font-bold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 transition-colors"
                >
                    Berikutnya <ChevronRight size={14} />
                </button>
            </div>
        </div>
    );
}

export function SimpleTable({ columns, rows = [] }) {
    if (!rows.length) {
        return <EmptyState />;
    }

    return (
        <div className="overflow-x-auto rounded-xl border border-zinc-200/80 text-left">
            <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-zinc-200/80 bg-zinc-50/90 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                    <tr>
                        {columns.map((column) => (
                            <th key={column} className="px-4 py-3 font-bold">
                                {column}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 bg-white">
                    {rows.map((row, index) => (
                        <tr key={index} className="hover:bg-rose-50/30 transition-colors">
                            {row.map((cell, cellIndex) => (
                                <td key={cellIndex} className="px-4 py-3.5 text-zinc-700 font-medium align-top">
                                    {cell}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export function StockTable({ title = 'Data stok darah', stocks = [], className = '', pagination = null, onPageChange = null, searchValue = '', onSearch = null }) {
    return (
        <Panel title={title} icon={Warehouse} className={className}>
            <SearchToolbar value={searchValue} placeholder="Cari faskes, golongan, atau lokasi..." onSearch={onSearch} />
            <SimpleTable
                columns={['Faskes', 'Golongan', 'Kantong', 'Lokasi', 'Diperbarui']}
                rows={(stocks ?? []).map((stock) => [
                    <span className="font-semibold text-zinc-900">{stock.faskes?.nama_faskes ?? stock.faskes}</span>,
                    <Badge className="bg-red-50 text-red-700 ring-red-200/70">{stock.golongan}</Badge>,
                    <span className="font-bold text-zinc-900 tabular-nums">{stock.jumlah_kantong} ktg</span>,
                    stock.lokasi_penyimpanan ?? '-',
                    <span className="text-xs text-zinc-500">{formatDateTime(stock.tanggal_update)}</span>,
                ])}
            />
            <PaginationBar meta={pagination} onPageChange={onPageChange} />
        </Panel>
    );
}

export function RequestTable({ title, requests = [], className = '', pagination = null, onPageChange = null, searchValue = '', onSearch = null }) {
    return (
        <Panel title={title} icon={ClipboardList} className={className}>
            <SearchToolbar value={searchValue} placeholder="Cari pasien, nomor RM, diagnosa, atau faskes..." onSearch={onSearch} />
            <SimpleTable
                columns={['Pasien', 'RM / Ruang', 'Faskes', 'Darah', 'Urgensi', 'Status', 'Tanggal']}
                rows={(requests ?? []).map((request) => [
                    <div>
                        <div className="font-bold text-zinc-900">{request.nama_pasien}</div>
                        {request.diagnosa && <div className="text-xs text-zinc-500 mt-0.5">{request.diagnosa}</div>}
                    </div>,
                    <span className="text-xs font-mono text-zinc-600">{`${request.nomor_rekam_medis ?? '-'} / ${request.ruang_perawatan ?? '-'}`}</span>,
                    request.faskes?.nama_faskes ?? request.faskes,
                    <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums">
                        <Badge className="bg-red-50 text-red-700 ring-red-200/70">{request.golongan}</Badge>
                        <span>{request.jumlah_kantong} ktg</span>
                    </span>,
                    <Badge className={urgencyStyle[request.tingkat_urgensi]}>{request.tingkat_urgensi}</Badge>,
                    <Badge className={statusStyle[request.status]}>{request.status}</Badge>,
                    <span className="text-xs text-zinc-500">{formatDateTime(request.tanggal_permintaan)}</span>,
                ])}
            />
            <PaginationBar meta={pagination} onPageChange={onPageChange} />
        </Panel>
    );
}
