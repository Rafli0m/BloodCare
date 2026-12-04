import React from 'react';

export function Badge({ className = "", children }) {
    return (
        <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-semibold capitalize ring-1 ${className}`}>
            {children}
        </span>
    );
}

export function Metric({ icon: Icon, label, value, suffix, tone }) {
    const tones = {
        red: 'bg-red-50 text-red-700 ring-red-100',
        amber: 'bg-amber-50 text-amber-700 ring-amber-100',
        sky: 'bg-sky-50 text-sky-700 ring-sky-100',
        emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    };

    return (
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
                <div className="text-left">
                    <div className="text-sm font-medium text-zinc-500">{label}</div>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-3xl font-semibold text-zinc-950">{value}</span>
                        <span className="text-sm text-zinc-500">{suffix}</span>
                    </div>
                </div>
                <div className={`grid size-11 place-items-center rounded-md ring-1 ${tones[tone]}`}>
                    <Icon size={22} />
                </div>
            </div>
        </div>
    );
}

export function Panel({ title, icon: Icon, className = '', children }) {
    return (
        <div className={`rounded-lg border border-zinc-200 bg-white p-5 shadow-sm ${className}`}>
            <div className="flex items-center justify-between gap-3 border-b border-zinc-100 pb-3">
                <h2 className="text-lg font-semibold text-zinc-950">{title}</h2>
                {Icon && <Icon className="text-zinc-500" size={22} />}
            </div>
            <div className="mt-4">{children}</div>
        </div>
    );
}

export function RoleStat({ label, value, icon: Icon, tone = 'zinc' }) {
    const tones = {
        zinc: 'bg-zinc-50 text-zinc-700 ring-zinc-200/50',
        red: 'bg-red-50 text-red-700 ring-red-200/60',
        amber: 'bg-amber-50 text-amber-700 ring-amber-200/60',
        sky: 'bg-sky-50 text-sky-700 ring-sky-200/60',
        emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200/60',
    };

    return (
        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm hover:shadow-md transition-all duration-300 flex items-center justify-between gap-4">
            <div className="space-y-1 text-left">
                <div className="text-xs font-bold text-zinc-500 uppercase tracking-wider">{label}</div>
                <div className="text-3xl font-extrabold text-zinc-950 tracking-tight">{value}</div>
            </div>
            {Icon && (
                <div className={`grid size-11 place-items-center rounded-lg ring-1 shrink-0 ${tones[tone] ?? tones.zinc}`}>
                    <Icon size={22} />
                </div>
            )}
        </div>
    );
}

export function InfoRow({ label, value }) {
    return (
        <div className="flex justify-between gap-4 border-b border-zinc-100 pb-2 text-sm">
            <span className="text-zinc-500">{label}</span>
            <span className="font-medium text-zinc-950">{value}</span>
        </div>
    );
}

export function SubmitButton({ label }) {
    return <button type="submit" className="h-10 rounded-md bg-red-600 px-4 font-semibold text-white shadow-sm hover:bg-red-700 transition-colors">{label}</button>;
}

export function EmptyState() {
    return <div className="rounded-md bg-zinc-50 px-3 py-2 text-sm text-zinc-500 ring-1 ring-zinc-200">Belum ada data.</div>;
}

export function ListItems({ items }) {
    if (!items.length) {
        return <EmptyState />;
    }

    return (
        <div className="divide-y divide-zinc-100 text-left">
            {items.map((item, index) => (
                <div key={index} className="flex items-start justify-between gap-4 py-3">
                    <div className="min-w-0">
                        <div className="font-medium text-zinc-950">{item.title}</div>
                        <div className="mt-1 text-sm text-zinc-500">{item.subtitle}</div>
                    </div>
                    <div className="shrink-0 rounded-md bg-zinc-100 px-2 py-1 text-xs font-semibold text-zinc-600">{item.meta}</div>
                </div>
            ))}
        </div>
    );
}

export function Field({ label, value, onChange, type = 'text', ...props }) {
    return (
        <label className="block text-sm font-medium text-zinc-700 text-left">
            {label}
            <input
                type={type}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="mt-1 h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-zinc-950 outline-none ring-red-200 focus:border-red-500 focus:ring-2"
                {...props}
            />
        </label>
    );
}

export function Select({ label, value, onChange, options = [] }) {
    return (
        <label className="block text-sm font-medium text-zinc-700 text-left">
            {label}
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="mt-1 h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-zinc-950 outline-none ring-red-200 focus:border-red-500 focus:ring-2"
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </label>
    );
}

export function TextArea({ label, value, onChange, ...props }) {
    return (
        <label className="block text-sm font-medium text-zinc-700 text-left">
            {label}
            <textarea
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="mt-1 min-h-20 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-zinc-950 outline-none ring-red-200 focus:border-red-500 focus:ring-2"
                {...props}
            />
        </label>
    );
}

export function InlineInput({ label, value, onChange, type = 'text', placeholder = '', ...props }) {
    return (
        <input
            aria-label={label}
            type={type}
            value={value}
            placeholder={placeholder}
            onChange={(event) => onChange(event.target.value)}
            className="h-9 w-full min-w-0 rounded-md border border-zinc-300 bg-white px-2 text-sm text-zinc-950 outline-none ring-red-200 focus:border-red-500 focus:ring-2"
            {...props}
        />
    );
}

export function InlineSelect({ label, value, onChange, options = [] }) {
    return (
        <select
            aria-label={label}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="h-9 w-full min-w-0 rounded-md border border-zinc-300 bg-white px-2 text-sm text-zinc-950 outline-none ring-red-200 focus:border-red-500 focus:ring-2"
        >
            {options.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </select>
    );
}

export function InlineTextArea({ label, value, onChange }) {
    return (
        <textarea
            aria-label={label}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="min-h-20 w-full min-w-0 rounded-md border border-zinc-300 bg-white px-2 py-2 text-sm text-zinc-950 outline-none ring-red-200 focus:border-red-500 focus:ring-2"
        />
    );
}

export function IconActionButton({ title, tone = 'zinc', onClick, children }) {
    const tones = {
        zinc: 'bg-zinc-100 text-zinc-700 ring-zinc-200 hover:bg-zinc-200',
        sky: 'bg-sky-50 text-sky-700 ring-sky-200 hover:bg-sky-100',
        emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100',
        red: 'bg-red-50 text-red-700 ring-red-200 hover:bg-red-100',
    };

    return (
        <button
            type="button"
            title={title}
            aria-label={title}
            onClick={onClick}
            className={`inline-grid size-9 place-items-center rounded-md ring-1 ${tones[tone] ?? tones.zinc} transition-colors`}
        >
            {children}
        </button>
    );
}
