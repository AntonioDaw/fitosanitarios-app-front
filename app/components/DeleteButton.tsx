

import { useState } from 'react';
import { FaTrash } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { deleteCultivo, deleteParcela, deleteProducto, deleteSector, deleteUsuario } from '../lib/api';
import ConfirmModal from './ConfirmarModal';

type DeleteButtonProps = {
  id: number;
  onDeleted?: () => void;
  className?: string;
  tipo: 'Cultivo' | 'Producto' | 'Parcela' | 'Sector' | 'Usuario';
};

export default function DeleteButton({ id, onDeleted, className, tipo }: DeleteButtonProps) {
  const [showModal, setShowModal] = useState(false);
  const [pending, setPending] = useState(false);

  const handleSubmit = async () => {
    if (pending) return;
    setPending(true);
    const actions = {
      Cultivo: deleteCultivo, Producto: deleteProducto, Parcela: deleteParcela,
      Sector: deleteSector, Usuario: deleteUsuario,
    };
    let deleted = false;
    try {
      const result = await actions[tipo](id);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      deleted = true;
    } catch {
      toast.error('No se pudo confirmar la baja. Comprueba la conexión e inténtalo de nuevo.');
    } finally {
      setPending(false);
      setShowModal(false);
    }
    if (deleted) onDeleted?.();
  };

  const closeModal = () => {
    setShowModal(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className={className ?? 'bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-5 rounded transition'}
      >
        <FaTrash className="w-5 h-5" />
      </button>

      <ConfirmModal
        visible={showModal}
        title="Confirmar cambio"
        message={`¿Estás seguro de que deseas eliminar el registro`}
        onConfirm={handleSubmit}
        onCancel={closeModal}
        pending={pending}
      />
    </>
  );
}

