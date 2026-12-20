import { useRef, useState } from 'react';
import { Check, Gift, X } from 'lucide-react';
import { CHRISTMAS_GOMA_SKINS, type StudentCharacterPrizeId } from '../../lib/studentEconomy';
import { useModalFocus } from '../../lib/useModalFocus';
import './StudentChristmasGift.css';

interface GiftProps {
  isSaving: boolean;
  onClaim: (id: StudentCharacterPrizeId) => Promise<boolean>;
  onClose: () => void;
}

export default function StudentChristmasGift({ isSaving, onClaim, onClose }: GiftProps) {
  const dialogRef = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState<StudentCharacterPrizeId | null>(null);
  const [pending, setPending] = useState(false);
  const busy = pending || isSaving;
  const close = () => { if (!busy) onClose(); };
  useModalFocus({ dialogRef, isOpen: true, onDismiss: close, isDismissible: !busy });

  const receive = async () => {
    if (!selected || busy) return;
    setPending(true);
    try {
      if (await onClaim(selected)) onClose();
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="student-pet-dialog-backdrop student-gift-backdrop" onClick={close}>
      <section ref={dialogRef} className="student-gift" role="dialog" aria-modal="true"
        aria-labelledby="student-gift-title" aria-busy={busy} onClick={event => event.stopPropagation()}>
        <button type="button" className="student-pet-dialog-close" aria-label="선물 창 닫기" disabled={busy} onClick={close}>
          <X aria-hidden="true" />
        </button>
        <h2 id="student-gift-title"><Gift aria-hidden="true" />크리스마스 선물을 하나 골라요</h2>
        <div className="student-gift-options">
          {CHRISTMAS_GOMA_SKINS.map(skin => (
            <button key={skin.id} type="button" aria-pressed={selected === skin.id} disabled={busy}
              onClick={() => setSelected(skin.id)}>
              <img src={skin.imageSrc} alt="" draggable={false} />
              <strong>{skin.name}</strong>
              {selected === skin.id && <Check size={24} aria-hidden="true" />}
            </button>
          ))}
        </div>
        <button className="student-gift-receive" type="button" disabled={!selected || busy} onClick={receive}>
          {pending ? '받는 중…' : '이 스킨 받기'}
        </button>
      </section>
    </div>
  );
}
