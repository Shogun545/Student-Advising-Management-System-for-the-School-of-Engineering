/**
 * FormSkeleton Component
 * Skeleton loading สำหรับ edit form
 */

export function FormSkeleton() {
    return (
        <div className="space-y-6 animate-pulse">
            {/* Status Badge */}
            <div className="h-16 bg-gray-200 rounded-2xl" />

            {/* Form Card */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-10 space-y-8">
                {/* Title */}
                <div className="space-y-2">
                    <div className="h-4 w-20 bg-gray-200 rounded" />
                    <div className="h-12 bg-gray-100 rounded-xl" />
                </div>

                {/* Body */}
                <div className="space-y-2">
                    <div className="flex justify-between">
                        <div className="h-4 w-32 bg-gray-200 rounded" />
                        <div className="h-4 w-16 bg-gray-100 rounded" />
                    </div>
                    <div className="h-40 bg-gray-100 rounded-xl" />
                </div>

                {/* Files */}
                <div className="space-y-3">
                    <div className="h-4 w-24 bg-gray-200 rounded" />
                    <div className="grid grid-cols-2 gap-4">
                        <div className="h-32 bg-gray-100 rounded-xl" />
                        <div className="h-32 bg-gray-100 rounded-xl" />
                    </div>
                </div>

                {/* Report Toggle */}
                <div className="h-24 bg-gray-100 rounded-2xl" />

                {/* Actions */}
                <div className="flex justify-end gap-4 pt-6 border-t border-gray-100">
                    <div className="h-12 w-40 bg-gray-200 rounded-xl" />
                    <div className="h-12 w-40 bg-gray-300 rounded-xl" />
                </div>
            </div>
        </div>
    );
}
