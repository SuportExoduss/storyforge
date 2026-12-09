// Objeto próprio desta série: a torrada com recado.
// A letra encolhe até a maior palavra caber na torrada.
const fit = (text: string) => Math.min(0.11, 0.66 / (0.68 * Math.max(...text.split(' ').map((w) => w.length))));

export const Toast = ({size, text}: {size: number; text?: string}) => (
  <div style={{position: 'relative', width: size, height: size, fontFamily: '"Segoe UI", sans-serif'}}>
    <svg width={size} height={size} viewBox="0 0 100 100" style={{filter: 'drop-shadow(0 18px 30px rgba(0,0,0,0.5))'}}>
      <path d="M14 36C2 32 2 6 28 6C40 2 60 2 72 6C98 6 98 32 86 36L86 90Q86 96 80 96L20 96Q14 96 14 90Z" fill="#E9B96E" stroke="#9A5F2A" strokeWidth="4" />
    </svg>
    {text ? (
      <div style={{position: 'absolute', left: size * 0.18, right: size * 0.18, top: size * 0.3, textAlign: 'center', fontSize: size * fit(text), fontWeight: 900, lineHeight: 1.1, color: '#5A3416'}}>{text}</div>
    ) : null}
  </div>
);
