/**
 * ProgressReportSkeleton Component
 * Skeleton loading สำหรับหน้า Progress Reports
 */

export function ProgressReportSkeleton() {
    return (
        <div className="space-y-8 animate-pulse">
            {/* Stats Skeleton */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                    <div
                        key={i}
                        className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between"
                    >
                        <div className="space-y-2">
                            <div className="h-3 w-20 bg-gray-200 rounded" />
                            <div className="h-8 w-12 bg-gray-200 rounded" />
                        </div>
                        <div className="h-12 w-12 bg-gray-100 rounded-xl" />
                    </div>
                ))}
            </div>

            {/* Cards Skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div
                        key={i}
                        className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm"
                    >
                        <div className="flex justify-between mb-4">
                            <div className="h-6 w-24 bg-gray-200 rounded" />
                            <div className="h-5 w-20 bg-gray-100 rounded-full" />
                        </div>
                        <div className="space-y-3">
                            <div className="h-4 w-16 bg-gray-100 rounded" />
                            <div className="h-6 w-3/4 bg-gray-200 rounded" />
                        </div>
                        <div className="mt-4 bg-gray-50 p-3 rounded-xl space-y-2">
                            <div className="h-3 w-20 bg-gray-100 rounded" />
                            <div className="h-4 w-full bg-gray-200 rounded" />
                        </div>
                        <div className="mt-6 h-10 bg-gray-100 rounded-xl" />
                    </div>
                ))}
            </div>
        </div>
    );
}
