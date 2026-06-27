/**
 * SavingIndicator Component
 * แสดง Progress ขณะ Upload
 */

import { Loader2 } from "lucide-react";

interface SavingIndicatorProps {
    message: string;
    progress?: number;
    showProgress?: boolean;
}

export function SavingIndicator({
    message,
    progress = 0,
    showProgress = false,
}: SavingIndicatorProps) {
    return (
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 animate-pulse">
            <div className="flex items-center gap-3 text-orange-700">
                <Loader2 className="w-5 h-5 animate-spin text-orange-600" />
                <span className="font-medium">
                    {message} {showProgress && `(${progress}%)`}
                </span>
            </div>
            {showProgress && (
                <div className="mt-3 bg-orange-100 rounded-full h-2 overflow-hidden">
                    <div
                        className="bg-gradient-to-r from-orange-400 to-red-500 h-full transition-all duration-300"
                        style={{ width: `${progress}%` }}
                    />
                </div>
            )}
        </div>
    );
}
