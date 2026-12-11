'use server'
import { auth } from "@/auth";
import { Tipo, Sector, Cultivo, Tratamiento, Producto, Parcela, Aplicacion, User} from "../types";
import { fetchWithAuth, laravelErrorMessage, requestLaravelWithAuth } from './laravel-auth';

// ─── TIPOS ──────────────────────────────────────────────

export const fetchTipos = async (): Promise<Tipo[]> => {
  try {
    const response = await fetchWithAuth(`/api/tipos`);
    const result = await response.json();
    return result.data as Tipo[];
  } catch (error) {
    console.error('Error al obtener los tipos:', error);
    return [];
  }
};

export const fetchTableData = async (tipoId: number): Promise<Sector[]> => {
  try {
    const response = await fetchWithAuth(`/api/sectores/cultivos/${tipoId}`);
    const result = await response.json();
    return result.data as Sector[];
  } catch (error) {
    console.error('Error al obtener sectores:', error);
    return [];
  }
};


export const fetchTableCultivo = async (query?: string, currentPage?: number) => {
  try {
    let url = `/api/cultivos`;
    const params = new URLSearchParams();
    if (query) params.append('search', query);
    if (currentPage) params.append('page', currentPage.toString());
    if (params.toString()) url += `?${params.toString()}`;

    const response = await fetchWithAuth(url);
    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Error al obtener los cultivos:', error);
    return [];
  }
};

export const fetchCultivo = async (id: number): Promise<Cultivo | null> => {
  const response = await requestLaravelWithAuth(`/api/cultivos/${id}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(await laravelErrorMessage(response));

  const result = await response.json();
  return result.data as Cultivo;
};

export const deleteCultivo = async (id: number) => {
  try {
    await fetchWithAuth(`/api/cultivos/${id}`, { method: 'DELETE' });
  } catch (error) {
    console.error('Error al borrar el cultivo:', error);
  }
};

export const deleteTratamiento = async (id: number) => {
  try {
    await fetchWithAuth(`/api/tratamientos/${id}`, { method: 'DELETE' });
  } catch (error) {
    console.error('Error al borrar el tratamiento:', error);
  }
};

export const deleteProducto = async (id: number) => {
  try {
    await fetchWithAuth(`/api/productos/${id}`, { method: 'DELETE' });
  } catch (error) {
    console.error('Error al borrar el producto:', error);
  }
};

export const deleteParcela = async (id: number) => {
  try {
    await fetchWithAuth(`/api/parcelas/${id}`, { method: 'DELETE' });
  } catch (error) {
    console.error('Error al borrar la parcela:', error);
  }
};

export const deleteSector = async (id: number): Promise<string | null> => {
  try {
    await fetchWithAuth(`/api/sectores/${id}`, { method: 'DELETE' });
    return null;
  } catch (error) {
    console.error('Error al borrar el sector:', error);
    return 'No se pudo eliminar el sector.';
  }
};

export const deleteAplicacion = async (id: number): Promise<string | null> => {
  try {
    await fetchWithAuth(`/api/aplicaciones/${id}`, { method: 'DELETE' });
    return null;
  } catch (error) {
    console.error('Error al borrar la aplicación:', error);
    return 'No se pudo eliminar la aplicación.';
  }
};

/** Devuelve un mensaje de error para la interfaz o `null` si la API confirma la baja. */
export const deleteUsuario = async (id: number): Promise<string | null> => {
  try {
    const session = await auth();
    if (session?.user?.role !== 'admin') {
      return 'No tienes permiso para eliminar usuarios.';
    }
    if (Number(session.user.id) === id) {
      return 'No puedes eliminar tu propio usuario.';
    }

    await fetchWithAuth(`/api/usuarios/${id}`, { method: 'DELETE' });
    return null;
  } catch (error) {
    console.error('Error al borrar usuario:', error);
    return 'No se pudo eliminar el usuario.';
  }
};


export const plantarCultivo = async (cultivoId: number, sectorId: number) => {
  try {
    const response = await fetchWithAuth(`/api/cultivos/plantar/${cultivoId}`, {
      method: 'POST',
      body: JSON.stringify({ sector_id: sectorId }),
    });
    return await response.json();
  } catch (error) {
    console.error('Error al plantar cultivo:', error);
    throw error;
  }

}

export const fetchCultivosTipos = async (tipoId: number) => {
  try {
    const response = await fetchWithAuth(`/api/tipos/${tipoId}/cultivos`);
    const result = await response.json();
    return result.data as Cultivo[];
  } catch (error) {
    console.error('Error al obtener los cultivos por tipo:', error);
    return [];
  }
};

export const fetchSectoresVacios = async () => {
  try {
    const response = await fetchWithAuth(`/api/sectores/vacios`);
    const result = await response.json();
    return result.data as Sector[];
  } catch (error) {
    console.error('Error al obtener sectores vacíos:', error);
    return [];
  }
};

export const fetchTratamientosTipo = async (tipoId: number): Promise<Tratamiento[]> => {
  try {
    const response = await fetchWithAuth(`/api/tratamientos/tipo/${tipoId}`);
    const result = await response.json();
    return result.data as Tratamiento[];
  } catch (error) {
    console.error('Error al obtener los tratamientos por tipo:', error);
    return [];
  }
};

export const cambiarEstado = async (Id: number) => {
  try {
    await fetchWithAuth(`/api/tratamientos/${Id}/avanzar`, {
      method: 'POST',
    });
  } catch (error) {
    console.error('Error al avanzar estado del tratamiento:', error);
  }
};

export const fetchTratamiento = async (Id: number): Promise<Tratamiento> => {
  try {
    const response = await fetchWithAuth(`/api/tratamientos/${Id}`);
    const result = await response.json();
    return result as Tratamiento;
  } catch (error) {
    console.error('Error al obtener tratamiento:', error);
    return {} as Tratamiento;
  }
};

export const fetchTratamientos = async (): Promise<Tratamiento[]> => {
  try {
    const url = '/api/tratamientos?per_page=50';
    const response = await fetchWithAuth(url);
    const first = await response.json() as { data: Tratamiento[]; pagination: { last_page: number } };
    const remaining = await Promise.all(
      Array.from({ length: first.pagination.last_page - 1 }, async (_, index) => {
        const response = await fetchWithAuth(`${url}&page=${index + 2}`);
        const result = await response.json() as { data: Tratamiento[] };
        return result.data;
      }),
    );
    return first.data.concat(...remaining);
  } catch (error) {
    console.error('Error al obtener tratamientos:', error);
    return [];
  }
};

export const fetchCultivos = async () => {
  try {
    const response = await fetchWithAuth(`/api/listacultivos`);
    const result = await response.json();
    return result.data as Cultivo[];
  } catch (error) {
    console.error('Error al obtener cultivos:', error);
    return [];
  }
};

export const fetchProductos = async () => {
  try {
    const response = await fetchWithAuth(`/api/listaproductos`);
    const result = await response.json();
    return result.data as Producto[];
  } catch (error) {
    console.error('Error al obtener productos:', error);
    return [];
  }
};

export const fetchProducto = async (Id: number): Promise<Producto> => {
  try {
    const response = await fetchWithAuth(`/api/productos/${Id}`);
    const result = await response.json();
    return result as Producto;
  } catch (error) {
    console.error('Error al obtener producto:', error);
    return {} as Producto;
  }
};

export const fetchParcela = async (Id: number): Promise<Parcela> => {
  try {
    const response = await fetchWithAuth(`/api/parcelas/${Id}`);
    const result = await response.json();
    return result.data as Parcela;
  } catch (error) {
    console.error('Error al obtener parcela:', error);
    return {} as Parcela;
  }
};

export const fetchParcelas = async () => {
  try {
    const response = await fetchWithAuth(`/api/parcelas`);
    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('Error al obtener parcelas:', error);
    return [];
  }
};

export const fetchAplicacion = async (Id: number): Promise<Aplicacion> => {
  try {
    const response = await fetchWithAuth(`/api/aplicaciones/${Id}`);
    const result = await response.json();
    return result as Aplicacion;
  } catch (error) {
    console.error('Error al obtener aplicación:', error);
    return {} as Aplicacion;
  }
};

export const fetchTratamientosForm = async (): Promise<Tratamiento[]> => {
  try {
    const response = await fetchWithAuth(`/api/tratamientos/form`);
    const result = await response.json();
    return result.data as Tratamiento[];
  } catch (error) {
    console.error('Error al obtener tratamientos para formulario:', error);
    return [];
  }
};

export const fetchSectoresPorTipo = async (tipo_id: number) => {
  const res = await fetchWithAuth(`/api/sectores/cultivos/${tipo_id}`);
  const data = await res.json();
  return data.data;
};

export async function accionAplicacion(id: number, accion: 'aprobar' | 'rechazar') {
  const url = `/api/aplicaciones/${accion}/${id}`;

  const res = await fetchWithAuth(url, { method: 'POST' });
  return await res.json();
}

export const fetchTableUsers = async (query?: string, currentPage?: number) => {
  try {
    let url = `/api/usuarios`;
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
    console.error('Error al obtener usuarios:', error);
    return [];
  }
};

export const fetchUsuario = async (Id: number): Promise<User> => {
  try {
    const response = await fetchWithAuth(`/api/usuarios/${Id}`);
    const result = await response.json();
    return result.data as User;
  } catch (error) {
    console.error('Error al obtener parcela:', error);
    return {} as User;
  }
};
