/**
 * TextField Component
 * Reusable text input with label
 */

interface TextFieldProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
    error?: boolean;
}

export function TextField({
    label,
    value,
    onChange,
    placeholder,
    disabled = false,
    error = false,
}: TextFieldProps) {
    return (
        <div className="space-y-2">
            <label className="block text-sm font-bold text-gray-700 uppercase tracking-wide">
                {label}
            </label>
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                disabled={disabled}
                className={`
          w-full border bg-gray-50 rounded-xl px-4 py-3 text-gray-900 
          focus:bg-white focus:outline-none focus:ring-2 transition
          ${error
                        ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                        : "border-gray-300 focus:border-[#F26522] focus:ring-orange-100"
                    }
          disabled:opacity-50 disabled:cursor-not-allowed
        `}
            />
        </div>
    );
}
