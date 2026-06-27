/**
 * Alert Component
 * Reusable alert for error, success, info, warning
 */

import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from "lucide-react";

type AlertType = "error" | "success" | "info" | "warning";

interface AlertProps {
    type: AlertType;
    message: string;
    onClose?: () => void;
}

const alertConfig: Record<AlertType, { icon: React.ReactNode; className: string }> = {
    error: {
        icon: <AlertCircle className="w-5 h-5" />,
        className: "bg-red-50 border-red-200 text-red-700",
    },
    success: {
        icon: <CheckCircle2 className="w-5 h-5" />,
        className: "bg-green-50 border-green-200 text-green-700",
    },
    info: {
        icon: <Info className="w-5 h-5" />,
        className: "bg-blue-50 border-blue-200 text-blue-700",
    },
    warning: {
        icon: <AlertTriangle className="w-5 h-5" />,
        className: "bg-amber-50 border-amber-200 text-amber-700",
    },
};

export function Alert({ type, message, onClose }: AlertProps) {
    const config = alertConfig[type];

    return (
        <div
            className={`
        flex items-start gap-3 p-4 rounded-xl border animate-fade-in
        ${config.className}
      `}
        >
            <span className="shrink-0 mt-0.5">{config.icon}</span>
            <p className="text-sm flex-1">{message}</p>
            {onClose && (
                <button
                    onClick={onClose}
                    className="shrink-0 p-1 rounded hover:bg-black/5 transition"
                >
                    <X className="w-4 h-4" />
                </button>
            )}
        </div>
    );
}
