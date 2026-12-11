

import { useState } from 'react';
import { FaTrash } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { deleteAplicacion, deleteCultivo, deleteParcela, deleteProducto, deleteSector, deleteUsuario } from '../lib/api';
import ConfirmModal from './ConfirmarModal';

type DeleteButtonProps = {
  id: number;
  onDeleted?: () => void;
  className?: string;
  tipo?: string;
};

export default function DeleteButton({ id, onDeleted, className, tipo }: DeleteButtonProps) {
  const [showModal, setShowModal] = useState(false);

  const handleSubmit = async () => {
    let error: string | null = null;

    if (tipo === 'Cultivo') {
      await deleteCultivo(id);
    }
    if (tipo === 'Producto') {
      await deleteProducto(id);
    }
    if (tipo === 'Parcela') {
      await deleteParcela(id);
    }
    if (tipo === 'Sector') {
      error = await deleteSector(id);
    }
    if (tipo === 'Aplicacion') {
      error = await deleteAplicacion(id);
    }
    if (tipo === 'Usuario') {
      error = await deleteUsuario(id);
    }

    setShowModal(false);
    if (error) {
      toast.error(error);
      return;
    }

    onDeleted?.();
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
      />
    </>
  );
}

