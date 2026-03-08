import { memo } from 'react';
import MyButton from '../Button/MyButton';

const EditBar = memo(({ hasEdits, editCount, onApply, onDiscard }) => {
  if (!hasEdits) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-r from-tertiary to-primary text-white px-6 py-2.5 flex items-center justify-center gap-4 z-[6000] shadow-[0_-4px_20px_rgba(0,0,0,0.2)]">
      <span className="font-semibold text-sm">{editCount} edit(s) pending</span>
      <MyButton onClick={onApply} className="!bg-green-600 !text-xs !px-5 !py-1.5">Apply Changes</MyButton>
      <button onClick={onDiscard}
        className="px-5 py-1.5 border-none rounded-md font-bold text-xs cursor-pointer bg-white/20 text-white hover:bg-white/30 transition-colors">
        Discard
      </button>
    </div>
  );
});

EditBar.displayName = 'EditBar';

export default EditBar;
