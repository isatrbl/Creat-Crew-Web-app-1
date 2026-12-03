import { Star } from 'lucide-react';

export function formatStarsText(rating: number): string {
  if (!rating || rating <= 0) return '';
  const full = Math.floor(rating);
  const half = rating - full >= 0.5 ? '½' : '';
  return `${'★'.repeat(full)}${half}`;
}

interface StarRatingInputProps {
  value: number;
  onChange: (val: number) => void;
}

export function StarRatingInput({ value, onChange }: StarRatingInputProps) {
  const options = [0, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = value >= star;
        const half = !filled && value >= star - 0.5;
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(value === star ? star - 0.5 : star)}
            aria-label={`Dar nota ${star} de 5`}
            className="p-1 rounded hover:bg-[#EDE4D3]/70 dark:hover:bg-white/10 transition-colors"
          >
            <Star
              className={`w-5 h-5 ${
                filled
                  ? 'fill-[#D62822] text-[#D62822] dark:fill-[#FF6B63] dark:text-[#FF6B63]'
                  : half
                    ? 'fill-[#D62822]/45 text-[#D62822] dark:fill-[#FF6B63]/45 dark:text-[#FF6B63]'
                    : 'text-[#1E3A8A]/40 dark:text-[#7AA2FF]/45'
              }`}
            />
          </button>
        );
      })}
      <select
        aria-label="Selecionar nota exata"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="ml-2 px-2 py-1 text-xs font-mono border border-[#2A2018]/15 dark:border-[#F4EFE6]/15 rounded-lg bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6]"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt === 0 ? 'Sem nota' : `${opt.toFixed(1)} ★`}
          </option>
        ))}
      </select>
    </div>
  );
}
