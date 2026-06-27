/**
 * TextArea Component
 * Auto-grow textarea with character count
 */

"use client";

import { useRef, useEffect } from "react";

interface TextAreaProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
    maxLength?: number;
    minRows?: number;
}

export function TextArea({
    label,
    value,
    onChange,
    placeholder,
    disabled = false,
    maxLength = 2000,
    minRows = 6,
}: TextAreaProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // Auto-grow effect
    useEffect(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        textarea.style.height = "auto";
        textarea.style.height = `${Math.max(textarea.scrollHeight, minRows * 24)}px`;
    }, [value, minRows]);

    const charCount = value.length;
    const isNearLimit = charCount > maxLength * 0.9;

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <label className="block text-sm font-bold text-gray-700 uppercase tracking-wide">
                    {label}
                </label>
                <span className={`text-xs font-medium ${isNearLimit ? "text-orange-500" : "text-gray-400"}`}>
                    {charCount.toLocaleString()} / {maxLength.toLocaleString()}
                </span>
            </div>
            <textarea
                ref={textareaRef}
                value={value}
                onChange={(e) => onChange(e.target.value.slice(0, maxLength))}
                placeholder={placeholder}
                disabled={disabled}
                rows={minRows}
                className="
          w-full border border-gray-300 bg-gray-50 rounded-xl px-4 py-3 
          text-gray-900 focus:bg-white focus:outline-none 
          focus:border-blue-500 focus:ring-2 focus:ring-blue-50 
          transition resize-none overflow-hidden
          disabled:opacity-50 disabled:cursor-not-allowed
        "
                style={{ whiteSpace: "pre-wrap" }}
            />
        </div>
    );
}
