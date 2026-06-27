/**
 * StudentLogSkeleton Component
 * Skeleton loading สำหรับหน้า Student Logs
 */

export function StudentLogSkeleton() {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                    key={i}
                    className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm"
                >
                    <div className="flex justify-between mb-4">
                        <div className="h-5 w-24 bg-gray-200 rounded-full" />
                        <div className="h-4 w-16 bg-gray-100 rounded" />
                    </div>
                    <div className="flex items-center gap-2 mb-4">
                        <div className="w-8 h-8 bg-gray-200 rounded-full" />
                        <div className="space-y-1 flex-1">
                            <div className="h-3 w-20 bg-gray-100 rounded" />
                            <div className="h-4 w-32 bg-gray-200 rounded" />
                        </div>
                    </div>
                    <div className="h-6 w-3/4 bg-gray-200 rounded mb-4" />
                    <div className="bg-gray-50 rounded-xl p-4 space-y-2 mb-6">
                        <div className="h-3 w-24 bg-gray-100 rounded" />
                        <div className="h-4 w-full bg-gray-200 rounded" />
                        <div className="h-4 w-2/3 bg-gray-200 rounded" />
                    </div>
                    <div className="h-12 bg-gray-100 rounded-xl" />
                </div>
            ))}
        </div>
    );
}
