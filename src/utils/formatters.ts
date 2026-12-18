export function formatCurrency(amount: number, symbol = 'R$'): string {
  const safeSymbol = symbol === 'R$' || !symbol ? 'R$' : 'R$';
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  if (abs >= 1_000_000_000) {
    return `${sign}${safeSymbol} ${(abs / 1_000_000_000).toFixed(2).replace('.', ',')}B`;
  }
  if (abs >= 1_000_000) {
    const m = abs / 1_000_000;
    const formatted = m >= 100 ? Math.round(m).toString() : m.toFixed(1).replace('.', ',');
    return `${sign}${safeSymbol} ${formatted}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${safeSymbol} ${Math.round(abs / 1_000)} mil`;
  }
  return `${sign}${safeSymbol} ${Math.round(abs).toLocaleString('pt-BR')}`;
}

export function formatDateBR(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('T')[0].split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function calculateAgeFromBirth(birthDate: string, refDate = '2027-07-01'): number {
  const b = new Date(birthDate);
  const r = new Date(refDate);
  if (Number.isNaN(b.getTime())) return 35;
  let age = r.getFullYear() - b.getFullYear();
  const m = r.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && r.getDate() < b.getDate())) {
    age--;
  }
  return Math.max(18, Math.min(85, age));
}

export function addDaysISO(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split('T')[0];
}

export function compressImageFile(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1);
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas indisponível'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Falha ao processar imagem'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
    reader.readAsDataURL(file);
  });
}
