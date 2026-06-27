/**
 * Card Component
 * Reusable card wrapper
 */

interface CardProps {
    children: React.ReactNode;
    className?: string;
}

export function Card({ children, className = "" }: CardProps) {
    return (
        <div
            className={`
        bg-white rounded-2xl shadow-sm border border-gray-200 
        p-6 sm:p-8
        ${className}
      `}
        >
            {children}
        </div>
    );
}

interface CardHeaderProps {
    title: string;
    description?: string;
}

export function CardHeader({ title, description }: CardHeaderProps) {
    return (
        <div className="mb-6 pb-4 border-b border-gray-100">
            <h2 className="text-lg font-bold text-gray-900">{title}</h2>
            {description && (
                <p className="text-sm text-gray-500 mt-1">{description}</p>
            )}
        </div>
    );
}
