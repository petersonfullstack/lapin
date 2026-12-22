/** In Clean, a row of controls shows the ones used most; its … shows or hides the others (theme.css, .chrome-clean). */

import { useState } from 'react';
import { Ellipsis } from 'lucide-react';
import { useClean } from '../app/interface';

/** Whether the row shows every control (`all` on its class), and the button that switches it; both nothing outside Clean. */
export function useMoreControls(): { all: string; more: React.ReactNode } {
  const clean = useClean();
  const [on, setOn] = useState(false);
  if (!clean) return { all: '', more: null };
  return {
    all: on ? ' all' : '',
    more: <button type="button" className={`icon mini more-controls${on ? ' on' : ''}`} data-testid="more-controls" aria-pressed={on} title="More controls" aria-label="More controls" onClick={() => setOn(!on)}><Ellipsis size={14} /></button>,
  };
}
