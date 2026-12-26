'use client';

import Link from 'next/link';
import { FaEdit, FaEye, FaSeedling, FaBan } from 'react-icons/fa';
import { LandPlot } from 'lucide-react'; // Importamos LandPlot de Lucide React
import { Parcela } from '@/app/types';
import AccionTerritorio from './AccionTerritorio';


interface ParcelaShowProps {
    parcela: Parcela;
    onDelete: () => void;
}

// Función auxiliar para obtener el texto y estilo del badge de "plantado"
const getPlantadoLabel = (plantado: boolean) => {
    switch (plantado) {
        case false:
            return { text: 'Vacío', badge: 'bg-red-600' };
        case true:
            return { text: 'Plantado', badge: 'bg-green-600' };
        default:
            // Caso por defecto para evitar errores si 'plantado' no es boolean
            return { text: 'Desconocido', badge: 'bg-gray-500' };
    }
};

export default function ParcelaShow({ parcela, onDelete }: ParcelaShowProps) {
    return (
        <div className="w-full px-4 sm:px-6 lg:px-8 py-6">
            <div className="border-4 border-slate-200 rounded-xl shadow-2xl max-w-5xl mx-auto overflow-hidden bg-white">
                {/* Cabecera */}
                <div className="flex flex-col sm:flex-row items-center justify-between bg-gradient-to-r from-slate-700 to-slate-900 px-6 py-4 text-white gap-4 sm:gap-0">
                    <div className="flex items-center gap-4">
                        <LandPlot className="w-8 h-8 text-yellow-400" /> {/* Icono de Lucide para Parcela */}
                        <h2 className="text-3xl font-extrabold tracking-tight">{parcela.nombre}</h2>
                    </div>

                    <div className="flex gap-3">
                        {/* Botón Actualizar */}
                        <Link
                            className="flex items-center gap-2 bg-yellow-500 hover:bg-yellow-600 text-white font-medium py-2 px-4 rounded-lg shadow-md transition transform hover:scale-105"
                            href={`/dashboard/parcelas/${parcela.id}/edit`}
                        >
                            <FaEdit className="w-5 h-5" />
                        </Link>

                        <AccionTerritorio tipo="parcelas" id={parcela.id} accion={parcela.activo ? 'desactivar' : 'reactivar'} onConfirmed={onDelete} />
                    </div>
                </div>
            </div>

            {/* Cuerpo */}
            <div className="p-6 sm:p-8 space-y-6">
                {/* Número de Parcela (si existe y es relevante) */}
                <p className="text-lg">
                    <span className="font-semibold text-gray-700">Número de Parcela:</span> {parcela.numero_parcela}
                </p>
                <p>Estado: <strong>{parcela.activo ? 'Activa' : 'Inactiva'}</strong></p>
                {parcela.ultimo_cambio_estado && <p>Último cambio: {parcela.ultimo_cambio_estado.accion} · {parcela.ultimo_cambio_estado.motivo ?? 'Sin motivo'} · {parcela.ultimo_cambio_estado.actor.nombre} · {new Date(parcela.ultimo_cambio_estado.ocurrido_en).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}</p>}

                {/* Contenedor de Sectores */}
                <div className="bg-gray-50 p-4 rounded-lg shadow-inner">
                    <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                        <FaEye className="w-6 h-6 text-blue-500" /> {/* Icono de "Ver" para Sectores */}
                        Sectores ({parcela.sectors.length} {parcela.sectors.length === 1 ? 'Sector' : 'Sectores'})
                    </h3>
                    {parcela.sectors && parcela.sectors.length > 0 ? (
                        <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {parcela.sectors.map((sector) => {
                                const { text, badge } = getPlantadoLabel(sector.esta_plantado);
                                return (
                                    <li
                                        key={sector.id}
                                        className="flex items-center justify-between p-3 bg-white rounded-md shadow-sm border border-gray-200 hover:shadow-md transition"
                                    >
                                        <div className="space-y-2"><span className="text-lg font-medium text-gray-700 flex items-center gap-2">
                                            Sector {sector.numero_sector}
                                        </span>
                                        <p className="text-sm">{sector.disponible ? 'Disponible' : sector.activo ? 'No disponible: parcela inactiva' : 'Sector inactivo'}</p>
                                        <p className="text-sm">Variedad actual: {sector.cultivo_ambiguo ? 'Datos ambiguos' : sector.cultivo_actual?.nombre ?? 'Sin plantar'}</p>
                                        {sector.ultimo_cambio_estado && <p className="text-xs">Último cambio: {sector.ultimo_cambio_estado.accion} · {sector.ultimo_cambio_estado.motivo ?? 'Sin motivo'} · {sector.ultimo_cambio_estado.actor.nombre} · {new Date(sector.ultimo_cambio_estado.ocurrido_en).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}</p>}
                                        <div className="flex flex-wrap gap-2">
                                          <AccionTerritorio tipo="sectores" id={sector.id} accion={sector.activo ? 'desactivar' : 'reactivar'} onConfirmed={onDelete} />
                                          {sector.disponible && sector.esta_plantado && !sector.cultivo_ambiguo && <AccionTerritorio tipo="sectores" id={sector.id} accion="desplantar" onConfirmed={onDelete} />}
                                        </div></div>
                                        <span className={`px-3 py-1 rounded-full text-sm font-semibold text-white ${badge}`}>
                                            {sector.esta_plantado ? (
                                                <FaSeedling className="inline-block mr-1" />
                                            ) : (
                                                <FaBan className="inline-block mr-1" />
                                            )}
                                            {text}
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <p className="text-gray-600 text-center py-4">No hay sectores asociados a esta parcela.</p>
                    )}
                </div>
            </div>
        </div>
    );
}
