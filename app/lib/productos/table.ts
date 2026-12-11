'use server'

import { fetchWithAuth } from "../laravel-auth";

export const fetchTableProducto = async (query?: string, currentPage?: number) => {
  try {
    // Construir la URL dinámicamente
    let url = `/api/productos`;
    const params = new URLSearchParams();

    if (query) params.append('search', query);
    if (currentPage) params.append('page', currentPage.toString());

    if (params.toString()) {
      url += `?${params.toString()}`;
    }
    const response = await fetchWithAuth(url);
    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Error al obtener los cultivos:', error);
    return [];
  }
};