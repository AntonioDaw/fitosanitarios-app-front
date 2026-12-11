'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { parcelaUpdateSchema } from './parcelaUpdateSchema'
import { auth } from '@/auth'
import { requestLaravelWithAuth, laravelErrorMessage } from '../laravel-auth';





export type UpdateParcelaResponse =
    | {
        success: boolean
        errors: Record<string, string[]>
        message?: string
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        values?: any
    }

export const updateParcela = async (
    formData: FormData,
    id: number
): Promise<UpdateParcelaResponse> => {

    const raw = {
        nombre: formData.get('nombre'),
        numero_parcela: formData.get('numero_parcela'),
        area: Number(formData.get('area')),
    }


    const result = parcelaUpdateSchema.safeParse(raw)



    if (!result.success) {
        console.error('Errores de validación:', result.error.flatten().fieldErrors);
        return {
            success: false,
            errors: result.error.flatten().fieldErrors,
            values: raw,
            message: 'Hay errores en el formulario para editar la parcela.',
        }
    }


    try {
        const session = await auth();

        if (!session) {
            return {
                success: false,
                errors: { error: ["Unauthorized"] },
                message: "No autorizado para editar la parcela.",
            };
        }

        const res = await requestLaravelWithAuth(`/api/parcelas/${id}`, {
            method: 'PUT',
            body: JSON.stringify(result.data),
        })


        if (!res.ok) {
            const errorMessage = await laravelErrorMessage(res);
            console.error('Error al editar la parcela en la API:', res.status);
            return {
                success: false,
                errors: { error: [errorMessage] },
                values: raw,
                message: `Error al editar la parcela: ${errorMessage}`,
            };
        }

    } catch (err) {
        console.error('Error de red o desconocido al guardar la parcela:', err);
        return {
            success: false,
            errors: {},
            message: 'Error al conectar con el servidor o un error inesperado al guardar la parcela.',
        }
    }

    revalidatePath(`/dashboard/parcelas/${id}/mostrar`)
    redirect(`/dashboard/parcelas/${id}/mostrar`)
}