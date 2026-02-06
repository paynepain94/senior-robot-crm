
import React, { useState } from 'react';
import { actions } from 'astro:actions';
import { RefreshCcw, ExternalLink, Filter } from 'lucide-react';

// Types
type Lead = {
    id: string;
    nombre: string;
    telefono: string;
    plataforma: 'WA' | 'IG';
    status: 'Nuevo' | 'Cotizado' | 'Cita Agendada' | 'Finalizado';
    foto_referencia_url: string | null;
    notas: string | null;
    created_at: string;
};

const STATUS_OPTIONS = ['Nuevo', 'Cotizado', 'Cita Agendada', 'Finalizado'] as const;

export default function DashboardTable({ initialLeads }: { initialLeads: Lead[] }) {
    // We use local state to manage UI updates immediately
    const [leads, setLeads] = useState<Lead[]>(initialLeads);
    const [filter, setFilter] = useState<'ALL' | 'WA' | 'IG'>('ALL');
    const [loading, setLoading] = useState<string | null>(null); // lead id being updated

    const filteredLeads = leads.filter(l => filter === 'ALL' || l.plataforma === filter);

    const handleStatusChange = async (id: string, newStatus: typeof STATUS_OPTIONS[number]) => {
        setLoading(id);
        // Optimistic update
        setLeads(prev => prev.map(l => l.id === id ? { ...l, status: newStatus } : l));

        try {
            const { data, error } = await actions.updateStatus({ id, status: newStatus });
            if (error) {
                throw error;
            }
            // Assuming success, no need to rollback
        } catch (err) {
            console.error(err);
            alert('Error actualizando el estado');
            // Rollback on error could be implemented here
        } finally {
            setLoading(null);
        }
    };

    return (
        <div className="p-6 max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-white">Gestión de Leads</h2>
                <div className="flex gap-2 bg-gray-900 p-1 rounded-lg border border-gray-800">
                    {(['ALL', 'WA', 'IG'] as const).map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${filter === f ? 'bg-emerald-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
                        >
                            {f === 'ALL' ? 'Todos' : f === 'WA' ? 'WhatsApp' : 'Instagram'}
                        </button>
                    ))}
                </div>
            </div>

            <div className="border border-gray-800 rounded-lg overflow-hidden bg-gray-900/50 backdrop-blur-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-400">
                        <thead className="bg-gray-900 text-gray-200 uppercase font-medium">
                            <tr>
                                <th className="px-6 py-4">Fecha</th>
                                <th className="px-6 py-4">Cliente</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Plataforma</th>
                                <th className="px-6 py-4">Ref.</th>
                                <th className="px-6 py-4">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800">
                            {filteredLeads.map((lead) => (
                                <tr key={lead.id} className="hover:bg-gray-800/50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {new Date(lead.created_at).toLocaleDateString()}
                                        <div className="text-xs text-gray-500">{new Date(lead.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                    </td>
                                    <td className="px-6 py-4 font-medium text-white">
                                        <div>{lead.nombre}</div>
                                        <div className="text-xs text-gray-500 font-mono mt-0.5">{lead.telefono}</div>
                                        {lead.notas && <div className="text-xs text-gray-500 italic mt-1 max-w-[150px] truncate">{lead.notas}</div>}
                                    </td>
                                    <td className="px-6 py-4">
                                        <select
                                            value={lead.status}
                                            disabled={loading === lead.id}
                                            onChange={(e) => handleStatusChange(lead.id, e.target.value as any)}
                                            className={`
                        bg-transparent border border-gray-700 text-xs font-semibold px-2 py-1 rounded-full cursor-pointer outline-none focus:border-emerald-500 transition-colors
                        ${lead.status === 'Nuevo' ? 'text-emerald-400 border-emerald-900 bg-emerald-950/30' :
                                                    lead.status === 'Cotizado' ? 'text-blue-400 border-blue-900 bg-blue-950/30' :
                                                        lead.status === 'Cita Agendada' ? 'text-purple-400 border-purple-900 bg-purple-950/30' :
                                                            'text-gray-400 border-gray-700'}
                          ${loading === lead.id ? 'opacity-50' : ''}
                      `}
                                        >
                                            {STATUS_OPTIONS.map(opt => (
                                                <option key={opt} value={opt} className="bg-gray-900 text-gray-300">{opt}</option>
                                            ))}
                                        </select>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium
                       ${lead.plataforma === 'WA' ? 'bg-green-100 text-green-800' : 'bg-pink-100 text-pink-800'}
                     `}>
                                            {lead.plataforma}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        {lead.foto_referencia_url ? (
                                            <a href={lead.foto_referencia_url} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1 text-xs underline">
                                                <ExternalLink size={12} /> Ver Foto
                                            </a>
                                        ) : (
                                            <span className="text-gray-600 text-xs">-</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        <a
                                            href={lead.plataforma === 'WA' ? `https://wa.me/${lead.telefono.replace(/\+/g, '')}` : '#'}
                                            target="_blank"
                                            className="text-gray-400 hover:text-white transition-colors"
                                            title="Contactar"
                                        >
                                            <ExternalLink size={16} />
                                        </a>
                                    </td>
                                </tr>
                            ))}
                            {filteredLeads.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                                        No hay leads en esta categoría.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
