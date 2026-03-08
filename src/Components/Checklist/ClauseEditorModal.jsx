import { memo } from 'react';
import { Modal } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import MyButton from '../Button/MyButton';
import MyInput from '../Input/MyInput';

const ClauseEditorModal = memo(({
  open, onClose, editingIndex, editForm, onSetEditForm, onSave, onDelete,
}) => (
  <Modal
    open={open}
    onCancel={onClose}
    title={editingIndex !== null ? 'Edit Clause' : 'Add Manual Clause'}
    footer={null}
    width={500}
  >
    <div className="mb-3">
      <label className="block font-bold text-sm mb-1">SWIFT Field (46A, 47A, etc.)</label>
      <MyInput value={editForm.type} onChange={(e) => onSetEditForm((f) => ({ ...f, type: e.target.value }))} placeholder="47A" />
    </div>
    <div className="mb-3">
      <label className="block font-bold text-sm mb-1">Clause Number</label>
      <MyInput value={editForm.clauseNumber} onChange={(e) => onSetEditForm((f) => ({ ...f, clauseNumber: e.target.value }))} placeholder="5" />
    </div>
    <div className="mb-3">
      <label className="block font-bold text-sm mb-1">Clause Text</label>
      <MyInput.TextArea value={editForm.text} onChange={(e) => onSetEditForm((f) => ({ ...f, text: e.target.value }))} rows={5} />
    </div>
    <div className="flex gap-2 mt-4">
      <MyButton onClick={onSave} className="!bg-green-600">Save</MyButton>
      {editingIndex !== null && (
        <button onClick={onDelete}
          className="px-4 py-2 rounded-md bg-red-600 text-white font-semibold text-sm hover:bg-red-700 cursor-pointer transition-colors">
          <DeleteOutlined className="mr-1" /> Delete
        </button>
      )}
      <button onClick={onClose}
        className="px-4 py-2 rounded-md bg-gray-400 text-white font-semibold text-sm hover:bg-gray-500 cursor-pointer transition-colors">Cancel</button>
    </div>
  </Modal>
));

ClauseEditorModal.displayName = 'ClauseEditorModal';

export default ClauseEditorModal;
