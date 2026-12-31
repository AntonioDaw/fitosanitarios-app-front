

import { useEffect, useId, useRef, useState } from 'react';
import { FaTrash } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { deleteCultivo, deleteProducto, deleteUsuario } from '../lib/api';
import ConfirmModal from './ConfirmarModal';

type DeleteButtonProps = {
  id: number;
  onDeleted?: () => void;
  className?: string;
  tipo: 'Cultivo' | 'Producto' | 'Usuario';
};

export default function DeleteButton({ id, onDeleted, className, tipo }: DeleteButtonProps) {
  const [showModal, setShowModal] = useState(false);
  const [pending, setPending] = useState(false);
  const [conflicto, setConflicto] = useState<string>();
  const dialogo = useRef<HTMLDialogElement>(null);
  const disparador = useRef<HTMLButtonElement>(null);
  const titulo = useId();

  useEffect(() => {
    if (conflicto) dialogo.current?.showModal();
  }, [conflicto]);

  const handleSubmit = async () => {
    if (pending) return;
    setPending(true);
    const actions = {
      Cultivo: deleteCultivo, Producto: deleteProducto, Usuario: deleteUsuario,
    };
    let deleted = false;
    try {
      const result = await actions[tipo](id);
      if (!result.ok) {
        if (tipo === 'Cultivo' && result.status === 409) {
          setConflicto(result.message);
          return;
        }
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
        ref={disparador}
        type="button"
        aria-label={`Eliminar ${tipo.toLowerCase()}`}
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
      {conflicto && <dialog ref={dialogo} aria-labelledby={titulo}
        className="visual-system m-auto w-[min(90vw,28rem)] space-y-4 rounded-xl border border-outline-soft bg-white p-5 shadow-xl backdrop:bg-black/50"
        onClose={() => {
          setConflicto(undefined);
          disparador.current?.focus();
        }}>
        <h2 id={titulo} className="visual-heading text-xl">Variedad conservada</h2>
        <p role="alert" className="text-danger-700">{conflicto}</p>
        <button type="button" className="visual-focus min-h-11 rounded-lg bg-brand-900 px-4 font-bold text-white"
          onClick={() => dialogo.current?.close()}>Cerrar</button>
      </dialog>}
    </>
  );
}

