/**
 * DetailSkeleton Component
 * Skeleton loading สำหรับหน้า Detail
 */

export function DetailSkeleton() {
    return (
        <div className="space-y-6 animate-pulse">
            {/* Header Card */}
            <div className="bg-white rounded-2xl border border-gray-200 border-l-4 border-l-orange-300 p-6 sm:p-8">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="space-y-4 flex-1">
                        <div className="flex items-center gap-3">
                            <div className="h-6 w-20 bg-gray-200 rounded-full" />
                            <div className="h-4 w-12 bg-gray-100 rounded" />
                        </div>
                        <div className="space-y-2">
                            <div className="h-8 w-3/4 bg-gray-200 rounded" />
                            <div className="h-4 w-32 bg-gray-100 rounded" />
                        </div>
                    </div>
                    <div className="h-16 w-48 bg-gray-100 rounded-xl" />
                </div>
            </div>

            {/* Content Card */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 space-y-8">
                {/* Body */}
                <div className="space-y-4">
                    <div className="h-4 w-24 bg-gray-200 rounded" />
                    <div className="space-y-2">
                        <div className="h-4 w-full bg-gray-100 rounded" />
                        <div className="h-4 w-5/6 bg-gray-100 rounded" />
                        <div className="h-4 w-4/6 bg-gray-100 rounded" />
                    </div>
                </div>

                {/* Files */}
                <div className="space-y-4">
                    <div className="h-4 w-20 bg-gray-200 rounded" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="h-14 bg-gray-100 rounded-xl" />
                        <div className="h-14 bg-gray-100 rounded-xl" />
                    </div>
                </div>
            </div>
        </div>
    );
}
