import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, ClipboardList, Search, Warehouse } from 'lucide-react';
import { Badge, Panel } from '../ui/Base';
import { formatDateTime, statusStyle, urgencyStyle } from '../../lib/api';

export function SearchToolbar({ value = '', placeholder = 'Cari data...', onSearch }) {
    const [term, setTerm] = useState(value);

    if (!onSearch) return null;

    function submit(event) {
        event.preventDefault();
        onSearch(term);
    }

    return (
        <form onSubmit={submit} className="mb-4 flex flex-wrap items-center gap-2">
            <input
                type="search"
                value={term}
                placeholder={placeholder}
                onChange={(e) => {
                    setTerm(e.target.value);
                    if (e.target.value === '') onSearch('');
                }}
                className="h-9 flex-1 min-w-48 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 outline-none ring-red-200 focus:border-red-500 focus:ring-2"
            />
            <button
                type="submit"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 text-xs font-bold text-white hover:bg-zinc-800 transition-colors"
            >
                <Search size={14} /> Cari
            </button>
        </form>
    );
}

export function PaginationBar({ meta, onPageChange }) {
    if (!meta || meta.last_page <= 1 || !onPageChange) return null;

    return (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3 text-xs text-zinc-600">
            <span>
                Halaman <strong>{meta.current_page}</strong> dari <strong>{meta.last_page}</strong> ({meta.total} total data)
            </span>
            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    disabled={meta.current_page <= 1}
                    onClick={() => onPageChange(meta.current_page - 1)}
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
                >
                    <ChevronLeft size={14} /> Sebelumnya
                </button>
                <button
                    type="button"
                    disabled={meta.current_page >= meta.last_page}
                    onClick={() => onPageChange(meta.current_page + 1)}
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
                >
                    Berikutnya <ChevronRight size={14} />
                </button>
            </div>
        </div>
    );
}

export function SimpleTable({ columns, rows = [] }) {
    if (!rows.length) {
        return <div className="rounded-md bg-zinc-50 px-3 py-2 text-sm text-zinc-500 ring-1 ring-zinc-200">Belum ada data.</div>;
    }

    return (
        <div className="overflow-x-auto text-left">
            <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-zinc-200 text-zinc-500">
                    <tr>
                        {columns.map((column) => (
                            <th key={column} className="py-3 pr-4 font-semibold">
                                {column}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                    {rows.map((row, index) => (
                        <tr key={index} className="hover:bg-zinc-50/50 transition-colors">
                            {row.map((cell, cellIndex) => (
                                <td key={cellIndex} className="py-3 pr-4 text-zinc-700 font-medium align-top">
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
                    stock.faskes?.nama_faskes ?? stock.faskes,
                    <Badge className="bg-red-50 text-red-700 ring-red-100">{stock.golongan}</Badge>,
                    `${stock.jumlah_kantong} ktg`,
                    stock.lokasi_penyimpanan ?? '-',
                    formatDateTime(stock.tanggal_update),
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
                        <div className="font-semibold text-zinc-900">{request.nama_pasien}</div>
                        {request.diagnosa && <div className="text-xs text-zinc-500">{request.diagnosa}</div>}
                    </div>,
                    `${request.nomor_rekam_medis ?? '-'} / ${request.ruang_perawatan ?? '-'}`,
                    request.faskes?.nama_faskes ?? request.faskes,
                    `${request.golongan} / ${request.jumlah_kantong} ktg`,
                    <Badge className={urgencyStyle[request.tingkat_urgensi]}>{request.tingkat_urgensi}</Badge>,
                    <Badge className={statusStyle[request.status]}>{request.status}</Badge>,
                    <span className="text-xs text-zinc-500">{formatDateTime(request.tanggal_permintaan)}</span>,
                ])}
            />
            <PaginationBar meta={pagination} onPageChange={onPageChange} />
        </Panel>
    );
}
